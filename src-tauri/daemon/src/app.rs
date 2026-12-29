//! Merangkai semua bagian daemon dan melayani setiap method RPC.
use crate::aria2::Aria2;
use crate::db::TaskStore;
use crate::engine::Engine;
use crate::http::Http;
use crate::manager::Manager;
use crate::model::*;
use crate::paths::AppPaths;
use crate::proc;
use crate::scheduler::{power_command, Action, FinishAction, Scheduler};
use crate::settings::SettingsStore;
use crate::ytdlp::YtDlp;
use serde::de::DeserializeOwned;
use serde::Deserialize;
use serde_json::{json, Map, Value};
use std::future::IntoFuture;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tokio::sync::mpsc;

const LOG: &str = "daemon";
const REPO: &str = "Nuril09/DownNux-Manager";
pub const VERSION: &str = env!("CARGO_PKG_VERSION");
pub const DEFAULT_PORT: u16 = 44990;

pub struct App {
    pub manager: Arc<Manager>,
    settings: Arc<SettingsStore>,
    scheduler: Scheduler,
    http: Arc<Http>,
    engine_error: Mutex<Option<String>>,
    /// Permintaan berhenti; nilainya = jeda semua dulu.
    stop: mpsc::UnboundedSender<bool>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct IdParams {
    id: String,
    #[serde(default)]
    keep_partial: bool,
    #[serde(default)]
    delete_file: bool,
}

#[derive(Deserialize)]
struct ProbeParams {
    url: String,
    headers: Option<Map<String, Value>>,
}

fn parse<T: DeserializeOwned>(params: Value) -> RpcResult<T> {
    Ok(serde_json::from_value(params)?)
}

pub fn port_from_env() -> Option<u16> {
    std::env::var("DOWNNUX_PORT").ok()?.trim().parse().ok()
}

/// Jalankan daemon sampai diminta berhenti.
pub async fn run() -> Result<(), String> {
    let paths = AppPaths::detect();
    paths.create().map_err(|e| format!("Tidak bisa membuat folder data: {e}"))?;

    // Port diambil sebelum database dibuka: hanya satu daemon yang boleh memegang keduanya.
    let isolated = std::env::var_os("UNDUH_HOME").is_some();
    let port = port_from_env().unwrap_or(if isolated { 0 } else { DEFAULT_PORT });
    let listener = tokio::net::TcpListener::bind(("127.0.0.1", port))
        .await
        .map_err(|e| format!("Daemon lain sudah berjalan di port {port}, atau port dipakai program lain ({e})"))?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    std::fs::write(paths.runtime.join("port"), port.to_string()).map_err(|e| e.to_string())?;

    let settings = Arc::new(SettingsStore::open(&paths.config));
    let http = Arc::new(Http::new(settings.clone()));
    let store = TaskStore::open(&paths.db()).map_err(|e| format!("Database tidak bisa dibuka: {e}"))?;
    let (restarted_tx, restarted_rx) = mpsc::unbounded_channel();
    let engine = Engine {
        aria2: Arc::new(Aria2::new(settings.clone(), &paths.logs(), &paths.runtime, restarted_tx)),
        ytdlp: Arc::new(YtDlp::new(settings.clone(), http.clone(), &paths.runtime, paths.bin())),
    };
    let (stop, mut stop_rx) = mpsc::unbounded_channel();
    let app = Arc::new(App {
        manager: Manager::new(store, engine, settings.clone())?,
        settings,
        scheduler: Scheduler::open(&paths.config),
        http,
        engine_error: Mutex::new(None),
        stop,
    });

    match app.manager.engine().aria2.start().await {
        Ok(()) => {
            app.manager.run(restarted_rx);
            tokio::spawn(app.clone().run_scheduler());
        }
        // API tetap dibuka supaya GUI bisa menampilkan penyebabnya.
        Err(e) => {
            crate::error!(LOG, "Engine gagal start: {e}");
            *app.engine_error.lock().unwrap() = Some(e);
        }
    }

    let server = tokio::spawn(axum::serve(listener, crate::server::router(app.clone())).into_future());
    crate::info!(LOG, "Daemon {VERSION} siap di 127.0.0.1:{port} (pid {})", std::process::id());

    let pause_all = tokio::select! {
        Some(pause_all) = stop_rx.recv() => {
            tokio::time::sleep(Duration::from_millis(50)).await; // beri waktu balasan terkirim
            pause_all
        }
        () = terminated() => false,
    };
    crate::info!(LOG, "Berhenti...");
    if pause_all {
        app.manager.pause_all().await;
    }
    server.abort();
    app.manager.persist();
    app.manager.engine().stop().await;
    Ok(())
}

async fn terminated() {
    #[cfg(unix)]
    {
        use tokio::signal::unix::{signal, SignalKind};
        if let Ok(mut term) = signal(SignalKind::terminate()) {
            tokio::select! { _ = term.recv() => {}, _ = tokio::signal::ctrl_c() => {} }
            return;
        }
    }
    let _ = tokio::signal::ctrl_c().await;
}

impl App {
    pub fn engine_error(&self) -> Option<String> {
        self.engine_error.lock().unwrap().clone()
    }

    /// Ruang kosong di disk folder unduhan.
    pub async fn free_bytes(&self) -> Option<u64> {
        let dir = self.settings.download_dir();
        // Drive jaringan bisa lambat menjawab.
        tokio::task::spawn_blocking(move || crate::fsutil::free_bytes(&dir)).await.ok().flatten()
    }

    pub async fn dispatch(&self, method: &str, params: Value) -> RpcResult {
        if matches!(method, "task.add" | "task.resume" | "task.resumeAll" | "task.repair") {
            if let Some(e) = self.engine_error() {
                return Err(RpcError::new("ENGINE_ERROR", e));
            }
        }
        let m = &self.manager;
        match method {
            "ping" => Ok(json!({
                "version": VERSION, "protocol": PROTOCOL_VERSION, "pid": std::process::id(),
                "engine": {"name": "hybrid(aria2+yt-dlp)", "version": m.engine().version()},
            })),
            "task.add" => m.add(parse(params)?),
            "task.list" => m.list(),
            "task.get" => m.get(&parse::<IdParams>(params)?.id),
            "task.pause" => {
                let p: IdParams = parse(params)?;
                self.scheduler.on_user_pause(std::slice::from_ref(&p.id));
                m.pause(&p.id).await
            }
            "task.resume" => {
                let p: IdParams = parse(params)?;
                self.scheduler.on_user_resume(std::slice::from_ref(&p.id));
                m.resume(&p.id)
            }
            "task.cancel" => {
                let p: IdParams = parse(params)?;
                m.cancel(&p.id, p.keep_partial).await
            }
            "task.remove" => {
                let p: IdParams = parse(params)?;
                m.remove(&p.id, p.delete_file).await
            }
            "task.pauseAll" => {
                self.scheduler.on_user_pause(&self.all_ids());
                Ok(json!({"count": m.pause_all().await}))
            }
            "task.resumeAll" => {
                self.scheduler.on_user_resume(&self.all_ids());
                Ok(json!({"count": m.resume_all()}))
            }
            "task.openFolder" => m.open(&parse::<IdParams>(params)?.id, true),
            "task.openFile" => m.open(&parse::<IdParams>(params)?.id, false),
            "task.repair" => m.repair(&parse::<IdParams>(params)?.id).await,
            "task.probe" => {
                let p: ProbeParams = parse(params)?;
                crate::probe::probe(&p.url, p.headers, &self.http, &m.engine().ytdlp, &self.settings).await
            }
            "dialog.selectFolder" => Ok(select_folder().await),
            "subscribe" => Ok(json!({"ok": true})),
            "settings.get" => Ok(serde_json::to_value(self.settings.get())?),
            "settings.update" => {
                let next = self.settings.update(params)?;
                m.on_settings_changed().await;
                Ok(serde_json::to_value(next)?)
            }
            "scheduler.get" => Ok(serde_json::to_value(self.scheduler.config())?),
            "scheduler.update" => Ok(serde_json::to_value(self.scheduler.update(params)?)?),
            "scheduler.runNow" => {
                self.apply(self.scheduler.run_now(&m.statuses())).await;
                Ok(json!({"ok": true}))
            }
            "daemon.shutdown" => {
                let _ = self.stop.send(params["pauseAll"] == json!(true));
                Ok(json!({"ok": true}))
            }
            "ytdlp.version" => Ok(json!({"version": m.engine().ytdlp.version().await})),
            "ytdlp.update" => {
                let (before, after) = m.engine().ytdlp.update().await.map_err(|e| RpcError::new("UPDATE_FAILED", e))?;
                Ok(json!({"before": before, "version": after}))
            }
            "app.checkUpdate" => Ok(self.check_update().await),
            "app.rebuildDev" => Ok(rebuild_dev()),
            _ => Err(RpcError::new("UNKNOWN_METHOD", format!("Method tidak dikenal: {method}"))),
        }
    }

    fn all_ids(&self) -> Vec<String> {
        self.manager.statuses().into_iter().map(|(id, _)| id).collect()
    }

    async fn run_scheduler(self: Arc<Self>) {
        let mut timer = tokio::time::interval(Duration::from_secs(5));
        loop {
            timer.tick().await;
            self.apply(self.scheduler.tick(&self.manager.statuses())).await;
        }
    }

    async fn apply(&self, actions: Vec<Action>) {
        for action in actions {
            match action {
                Action::Resume(id) => {
                    let _ = self.manager.resume(&id);
                }
                Action::Pause(id) => {
                    let _ = self.manager.pause(&id).await;
                }
                Action::Finish(FinishAction::Quit) => {
                    let _ = self.stop.send(false);
                }
                Action::Finish(a) => {
                    if let Some((bin, args)) = power_command(a) {
                        crate::info!(LOG, "Jadwal selesai, menjalankan {bin}");
                        self.manager.persist();
                        proc::detach(proc::command(bin).args(args));
                    }
                }
            }
        }
    }

    async fn check_update(&self) -> Value {
        let mut out = json!({
            "currentVersion": VERSION, "latestVersion": VERSION, "hasUpdate": false,
            "releaseName": format!("DownNux Manager v{VERSION}"),
            "releaseUrl": format!("https://github.com/{REPO}/releases"),
            "releaseNotes": "Unable to connect to GitHub releases.",
            "publishedAt": chrono::Utc::now().to_rfc3339(),
            "isDev": dev_script().is_some(),
        });
        let url = format!("https://api.github.com/repos/{REPO}/releases/latest");
        let Ok(res) = self.http.get(&url, Duration::from_secs(10)).await else { return out };
        let Ok(rel) = res.json::<Value>().await else { return out };
        let Some(tag) = rel["tag_name"].as_str().map(|t| t.trim_start_matches('v')) else { return out };
        out["latestVersion"] = json!(tag);
        out["hasUpdate"] = json!(version_key(tag) > version_key(VERSION));
        for (key, from) in [("releaseName", "name"), ("releaseUrl", "html_url"), ("releaseNotes", "body"), ("publishedAt", "published_at")] {
            if rel[from].is_string() {
                out[key] = rel[from].clone();
            }
        }
        let assets = rel["assets"].as_array().into_iter().flatten();
        out["assets"] =
            assets.map(|a| json!({"name": a["name"], "size": a["size"], "downloadUrl": a["browser_download_url"]})).collect();
        out
    }
}

/// "0.10.2-beta" menjadi [0, 10, 2], supaya 0.10 dianggap lebih baru dari 0.9.
fn version_key(v: &str) -> Vec<u32> {
    v.split(['.', '-', '+']).map_while(|p| p.parse().ok()).collect()
}

fn dev_script() -> Option<PathBuf> {
    Some(std::env::current_dir().ok()?.join("scripts/install-dev.sh")).filter(|p| p.is_file())
}

fn rebuild_dev() -> Value {
    match dev_script() {
        Some(p) if proc::detach(proc::command("bash").arg(&p)) => {
            json!({"ok": true, "message": "Rebuilding and refreshing in background..."})
        }
        Some(_) => json!({"ok": false, "error": "bash tidak bisa dijalankan"}),
        None => json!({"ok": false, "error": "Not in dev workspace"}),
    }
}

async fn select_folder() -> Value {
    let mut cmd = if cfg!(windows) {
        let script = "[Console]::OutputEncoding = [Text.Encoding]::UTF8; Add-Type -AssemblyName System.Windows.Forms; \
                      $f = New-Object System.Windows.Forms.FolderBrowserDialog; \
                      if ($f.ShowDialog() -eq 'OK') { $f.SelectedPath }";
        let mut c = proc::command("powershell");
        c.args(["-NoProfile", "-STA", "-Command", script]);
        c
    } else if cfg!(target_os = "macos") {
        let mut c = proc::command("osascript");
        c.args(["-e", "POSIX path of (choose folder with prompt \"Pilih Folder Unduhan DownNux\")"]);
        c
    } else {
        let mut c = proc::command("zenity");
        c.args(["--file-selection", "--directory", "--title=Pilih Folder Unduhan DownNux"]);
        c
    };
    match proc::output(&mut cmd, Duration::from_secs(600)).await {
        Ok(o) if !o.stdout.trim().is_empty() => json!({"ok": true, "path": o.stdout.trim()}),
        Ok(_) => json!({"ok": false}),
        Err(e) => {
            crate::warning!(LOG, "Pemilih folder gagal: {e}");
            json!({"ok": false})
        }
    }
}

#[cfg(test)]
mod tests {
    use super::version_key;

    #[test]
    fn compares_versions_by_number() {
        assert!(version_key("0.10.0") > version_key("0.9.9"));
        assert!(version_key("0.0.8") <= version_key("0.0.8"));
    }
}

//! Engine aria2, dikendalikan lewat JSON-RPC di 127.0.0.1 dengan token acak.
use crate::model::*;
use crate::paths::{find_binary, write_private};
use crate::proc::{self, Group};
use crate::settings::SettingsStore;
use base64::Engine as _;
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Child;
use tokio::sync::{mpsc, watch};
use tokio::time::sleep;

const LOG: &str = "aria2";

/// Klasifikasi exit code aria2 (bagian EXIT STATUS di `man aria2c`).
fn classify(code: &str) -> ErrorKind {
    match code {
        // timeout, lambat, jaringan, shutdown, DNS, FTP, server penuh
        "2" | "5" | "6" | "7" | "19" | "21" | "29" => ErrorKind::Transient,
        // server tidak mendukung resume, atau ukuran piece berubah
        "8" | "10" => ErrorKind::Restart,
        // 404, disk penuh, izin, redirect berlebih, autentikasi, checksum
        "3" | "4" | "9" | "13" | "14" | "15" | "16" | "17" | "18" | "23" | "24" | "32" => ErrorKind::Fatal,
        _ => ErrorKind::Limited,
    }
}

#[derive(Default)]
struct State {
    port: u16,
    version: String,
    stopping: bool,
    group: Option<Arc<Group>>,
}

pub struct Aria2 {
    settings: Arc<SettingsStore>,
    log_file: PathBuf,
    conf_file: PathBuf,
    pid_file: PathBuf,
    secret: String,
    rpc: reqwest::Client,
    state: Mutex<State>,
    running: watch::Sender<bool>,
    /// Dikirimi pesan setiap aria2 mati lalu hidup lagi; semua job lamanya hilang.
    restarted: mpsc::UnboundedSender<()>,
}

impl Aria2 {
    pub fn new(settings: Arc<SettingsStore>, logs: &Path, runtime: &Path, restarted: mpsc::UnboundedSender<()>) -> Self {
        Self {
            settings,
            log_file: logs.join("aria2.log"),
            conf_file: runtime.join("aria2.conf"),
            pid_file: runtime.join("aria2.pid"),
            secret: format!("{}{}", uuid::Uuid::new_v4().simple(), uuid::Uuid::new_v4().simple()),
            rpc: reqwest::Client::builder().no_proxy().timeout(Duration::from_secs(10)).build().expect("klien HTTP"),
            state: Mutex::default(),
            running: watch::channel(false).0,
            restarted,
        }
    }

    pub fn version(&self) -> String {
        self.state.lock().unwrap().version.clone()
    }

    pub async fn start(self: &Arc<Self>) -> Result<(), String> {
        kill_stale(&self.pid_file).await;
        let child = self.launch().await?;
        let this = self.clone();
        tokio::spawn(async move { this.supervise(child).await });
        Ok(())
    }

    async fn supervise(self: Arc<Self>, mut child: Child) {
        loop {
            let status = child.wait().await;
            self.running.send_replace(false);
            let mut attempt = 0;
            loop {
                if self.state.lock().unwrap().stopping {
                    return;
                }
                attempt += 1;
                crate::error!(LOG, "aria2 berhenti tak terduga ({status:?}). Menyalakan ulang...");
                sleep(Duration::from_millis((500 << attempt.min(6)).min(30_000))).await;
                if self.state.lock().unwrap().stopping {
                    return;
                }
                match self.launch().await {
                    Ok(c) => {
                        child = c;
                        let _ = self.restarted.send(());
                        break;
                    }
                    Err(e) => crate::error!(LOG, "Gagal menyalakan ulang aria2: {e}"),
                }
            }
        }
    }

    async fn launch(&self) -> Result<Child, String> {
        let settings = self.settings.get();
        let preferred = Some(PathBuf::from(&settings.aria2_path)).filter(|p| p.is_file());
        let bin = preferred
            .or_else(|| find_binary("aria2c"))
            .ok_or("aria2c tidak ditemukan. Pasang dengan `sudo apt install aria2` atau isi aria2Path di pengaturan.")?;
        let port = std::net::TcpListener::bind("127.0.0.1:0")
            .and_then(|l| l.local_addr())
            .map_err(|e| e.to_string())?
            .port();
        // Token lewat file privat, karena argumen proses terlihat oleh pengguna lain di komputer ini.
        write_private(&self.conf_file, format!("rpc-secret={}\n", self.secret).as_bytes()).map_err(|e| e.to_string())?;

        let mut cmd = proc::command(&bin);
        cmd.arg(format!("--conf-path={}", self.conf_file.display()))
            .arg(format!("--rpc-listen-port={port}"))
            .arg(format!("--log={}", self.log_file.display()))
            .arg(format!("--max-overall-download-limit={}", settings.speed_limit()))
            .args([
                "--enable-rpc=true",
                "--rpc-listen-all=false",
                "--rpc-max-request-size=48M",
                // Konkurensi diatur oleh manager, bukan aria2.
                "--max-concurrent-downloads=64",
                "--continue=true",
                "--always-resume=true",
                "--auto-file-renaming=true",
                "--allow-overwrite=false",
                "--content-disposition-default-utf8=true",
                // aria2 menangani putus sesaat; putus lama ditangani manager (status "retrying").
                "--max-tries=5",
                "--retry-wait=3",
                "--connect-timeout=15",
                "--timeout=30",
                "--min-split-size=1M",
                // Simpan file kontrol sering agar mati listrik hanya menghilangkan sedikit progres.
                "--auto-save-interval=5",
                "--disk-cache=4M",
                "--file-allocation=none",
                "--summary-interval=0",
                "--console-log-level=warn",
                "--log-level=warn",
                "--check-certificate=true",
                "--http-accept-gzip=false",
                "--enable-dht=true",
                "--enable-peer-exchange=true",
                "--bt-enable-lpd=true",
                "--bt-max-peers=128",
                "--follow-torrent=mem",
                "--seed-time=0",
                "--peer-id-prefix=-DN0040-",
                "--bt-tracker-connect-timeout=10",
                "--bt-tracker-timeout=10",
                "--bt-tracker=udp://tracker.opentrackr.org:1337/announce,udp://open.tracker.cl:1337/announce,udp://tracker.torrent.eu.org:451/announce,udp://open.stealth.si:80/announce,udp://tracker.moeking.me:6969/announce,http://tracker.openbittorrent.com:80/announce",
            ]);
        if cfg!(unix) {
            cmd.arg(format!("--stop-with-process={}", std::process::id()));
        }
        cmd.stdout(Stdio::null()).stderr(Stdio::piped());
        let (mut child, group) = Group::spawn(&mut cmd).map_err(|e| format!("aria2 gagal start: {e}"))?;
        let pid = child.id().unwrap_or(0);
        let _ = write_private(&self.pid_file, pid.to_string().as_bytes());
        if let Some(err) = child.stderr.take() {
            tokio::spawn(async move {
                let mut lines = BufReader::new(err).lines();
                while let Ok(Some(l)) = lines.next_line().await {
                    if !l.trim().is_empty() {
                        crate::warning!(LOG, "{}", l.trim());
                    }
                }
            });
        }
        {
            let mut s = self.state.lock().unwrap();
            s.port = port;
            s.group = Some(Arc::new(group));
        }

        let deadline = Instant::now() + Duration::from_secs(10);
        let version = loop {
            match self.call("aria2.getVersion", vec![]).await {
                Ok(v) => break v["version"].as_str().unwrap_or("?").to_owned(),
                Err(e) if Instant::now() > deadline => return Err(format!("aria2 gagal start: {e}")),
                Err(_) => {}
            }
            if let Ok(Some(status)) = child.try_wait() {
                return Err(format!("aria2 gagal start: {status}"));
            }
            sleep(Duration::from_millis(50)).await;
        };
        crate::info!(LOG, "aria2 {version} siap (pid {pid}, port {port})");
        self.state.lock().unwrap().version = version;
        self.running.send_replace(true);
        Ok(child)
    }

    pub async fn stop(&self) {
        let group = {
            let mut s = self.state.lock().unwrap();
            s.stopping = true;
            s.group.take()
        };
        if !*self.running.borrow() {
            return;
        }
        // shutdown biasa: aria2 menyimpan file kontrol untuk semua download aktif.
        let _ = self.call("aria2.shutdown", vec![]).await;
        let mut running = self.running.subscribe();
        if tokio::time::timeout(Duration::from_secs(5), running.wait_for(|r| !r)).await.is_err() {
            if let Some(g) = group {
                g.kill();
            }
        }
    }

    pub async fn add(&self, spec: &JobSpec) -> Result<String, JobError> {
        let mut opt = json!({
            "dir": spec.dir,
            "split": spec.connections.to_string(),
            "max-connection-per-server": spec.connections.min(MAX_CONNECTIONS).to_string(),
        });
        let mut set = |k: &str, v: Value| opt[k] = v;
        if !spec.filename.is_empty() {
            set("out", json!(spec.filename));
        }
        if let Some(c) = &spec.headers.cookie {
            set("header", json!([format!("Cookie: {c}")]));
        }
        if let Some(r) = &spec.headers.referer {
            set("referer", json!(r));
        }
        if let Some(ua) = &spec.headers.user_agent {
            set("user-agent", json!(ua));
        }
        let proxy = self.settings.proxy();
        // aria2 hanya mengenal proxy HTTP.
        if proxy.starts_with("http://") {
            set("all-proxy", json!(proxy));
        }

        let torrent = match &spec.torrent_base64 {
            Some(b64) => Some(b64.clone()),
            None => read_local_torrent(&spec.url),
        };
        let gid = match torrent {
            Some(b64) => self.call("aria2.addTorrent", vec![json!(b64), json!([]), opt]).await,
            None => self.call("aria2.addUri", vec![json!([spec.url]), opt]).await,
        };
        gid.map_err(JobError::transient)?.as_str().map(str::to_owned).ok_or_else(|| JobError::transient("Jawaban aria2 tidak dikenal"))
    }

    pub async fn stop_job(&self, gid: &str) {
        let _ = self.call("aria2.forceRemove", vec![json!(gid)]).await;
        // Tunggu sampai aria2 benar-benar melepas file sebelum job yang sama dimulai lagi.
        let deadline = Instant::now() + Duration::from_secs(3);
        while Instant::now() < deadline {
            match self.call("aria2.tellStatus", vec![json!(gid), json!(["status"])]).await {
                Ok(s) if matches!(s["status"].as_str(), Some("active" | "waiting" | "paused")) => {}
                _ => break,
            }
            sleep(Duration::from_millis(50)).await;
        }
        let _ = self.call("aria2.removeDownloadResult", vec![json!(gid)]).await;
    }

    /// None untuk job yang tidak dikenal aria2. Err jika aria2 tidak menjawab.
    pub async fn status_many(&self, gids: &[String]) -> Result<Vec<Option<JobStatus>>, String> {
        let calls: Vec<Value> = gids
            .iter()
            .map(|gid| json!({"methodName": "aria2.tellStatus", "params": [format!("token:{}", self.secret), gid]}))
            .collect();
        let res = self.raw("system.multicall", json!([calls])).await?;
        let list = res.as_array().ok_or("Jawaban aria2 tidak dikenal")?;
        // multicall: sukses = [hasil], gagal = {code, message}
        Ok(list.iter().map(|r| r.get(0).map(parse_status)).collect())
    }

    pub async fn apply_speed_limit(&self) {
        let limit = self.settings.get().speed_limit();
        let opt = json!({"max-overall-download-limit": limit.to_string()});
        if let Err(e) = self.call("aria2.changeGlobalOption", vec![opt]).await {
            crate::warning!(LOG, "Gagal mengatur batas kecepatan: {e}");
        }
    }

    async fn call(&self, method: &str, mut params: Vec<Value>) -> Result<Value, String> {
        params.insert(0, json!(format!("token:{}", self.secret)));
        self.raw(method, Value::Array(params)).await
    }

    async fn raw(&self, method: &str, params: Value) -> Result<Value, String> {
        let port = self.state.lock().unwrap().port;
        let body = json!({"jsonrpc": "2.0", "id": "1", "method": method, "params": params});
        let res = self.rpc.post(format!("http://127.0.0.1:{port}/jsonrpc")).json(&body).send().await;
        let mut v: Value = match res {
            Ok(r) => r.json().await.map_err(|e| e.to_string())?,
            Err(e) => return Err(format!("aria2 tidak menjawab: {e}")),
        };
        match v["error"]["message"].as_str() {
            Some(msg) => Err(format!("{method}: {msg}")),
            None => Ok(v["result"].take()),
        }
    }
}

fn parse_status(s: &Value) -> JobStatus {
    fn num<T: std::str::FromStr + Default>(v: &Value) -> T {
        v.as_str().and_then(|s| s.parse().ok()).unwrap_or_default()
    }
    let state = match s["status"].as_str() {
        Some("active" | "waiting") => JobState::Active,
        Some("complete") => JobState::Complete,
        Some("error") => JobState::Error,
        _ => JobState::Gone,
    };
    let code = s["errorCode"].as_str().unwrap_or("?");
    let path = s["files"][0]["path"].as_str().filter(|p| !p.is_empty());
    JobStatus {
        state,
        total: num(&s["totalLength"]),
        completed: num(&s["completedLength"]),
        speed: num(&s["downloadSpeed"]),
        connections: num(&s["connections"]),
        fragments: (0, 0),
        path: path.or(s["bittorrent"]["info"]["name"].as_str()).unwrap_or("").to_owned(),
        final_path: None,
        error: (state == JobState::Error).then(|| {
            let msg = s["errorMessage"].as_str().filter(|m| !m.is_empty());
            JobError::new(format!("aria2:{code}"), msg.map_or(format!("aria2 error {code}"), str::to_owned), classify(code))
        }),
        torrent: Some(TorrentStatus {
            is_torrent: !s["bittorrent"].is_null() || !s["infoHash"].is_null(),
            upload_speed: num(&s["uploadSpeed"]),
            upload_bytes: num(&s["uploadLength"]),
            num_seeders: num(&s["numSeeders"]),
            piece_length: num(&s["pieceLength"]),
            num_pieces: num(&s["numPieces"]),
            bitfield: s["bitfield"].as_str().unwrap_or("").to_owned(),
        }),
        followed_by: s["followedBy"][0].as_str().map(str::to_owned),
    }
}

/// Isi file .torrent lokal dalam base64, jika `url` menunjuk ke sana.
fn read_local_torrent(url: &str) -> Option<String> {
    let path = match url::Url::parse(url) {
        Ok(u) if u.scheme() == "file" => u.to_file_path().ok()?,
        _ => PathBuf::from(url),
    };
    if !path.is_absolute() || !path.extension()?.eq_ignore_ascii_case("torrent") {
        return None;
    }
    std::fs::read(path).ok().map(|b| base64::engine::general_purpose::STANDARD.encode(b))
}

/// Dua aria2 yang menulis file yang sama akan merusaknya. Setelah daemon mati paksa, aria2 lama baru
/// berhenti sekitar satu detik kemudian, jadi pastikan sudah mati. Di Windows job object mengurusnya.
#[cfg(target_os = "linux")]
async fn kill_stale(pid_file: &Path) {
    let Some(pid) = std::fs::read_to_string(pid_file).ok().and_then(|s| s.trim().parse::<i32>().ok()).filter(|p| *p > 1) else {
        return;
    };
    let is_ours = || {
        std::fs::read(format!("/proc/{pid}/cmdline")).is_ok_and(|c| {
            let c = String::from_utf8_lossy(&c).into_owned();
            c.contains("aria2c") && c.contains("--stop-with-process=")
        })
    };
    for sig in [libc::SIGTERM, libc::SIGKILL] {
        if !is_ours() {
            return;
        }
        crate::warning!(LOG, "Menghentikan aria2 lama (pid {pid})");
        // SAFETY: pid baru saja dipastikan milik aria2 kita.
        unsafe { libc::kill(pid, sig) };
        let deadline = Instant::now() + Duration::from_secs(5);
        while is_ours() && Instant::now() < deadline {
            sleep(Duration::from_millis(100)).await;
        }
    }
}
#[cfg(not(target_os = "linux"))]
async fn kill_stale(_pid_file: &Path) {}

// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs::{self, OpenOptions};
use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::time::Duration;
use tauri::Manager;

fn is_daemon_running() -> bool {
    if let Ok(addr) = "127.0.0.1:44990".parse::<SocketAddr>() {
        TcpStream::connect_timeout(&addr, Duration::from_millis(300)).is_ok()
    } else {
        false
    }
}

/// One small HTTP request to the local daemon; returns the raw response.
fn daemon_rpc(method: &str) -> Option<String> {
    let addr = "127.0.0.1:44990".parse::<SocketAddr>().ok()?;
    let mut stream = TcpStream::connect_timeout(&addr, Duration::from_millis(300)).ok()?;
    stream.set_read_timeout(Some(Duration::from_secs(3))).ok()?;
    let body = format!(r#"{{"id":1,"method":"{method}","params":{{}}}}"#);
    write!(
        stream,
        "POST /api/rpc HTTP/1.1\r\nHost: 127.0.0.1:44990\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    )
    .ok()?;
    let mut out = Vec::new();
    let _ = stream.read_to_end(&mut out);
    Some(String::from_utf8_lossy(&out).into_owned())
}

/// After an update the previous version's daemon may still be running. Ask it to stop so ours can start.
fn stop_outdated_daemon(log_path: &Path) {
    let Some(reply) = daemon_rpc("ping") else { return };
    let ours = format!(r#""version":"{}""#, env!("CARGO_PKG_VERSION"));
    // Only act on a reply that is clearly from a DownNux daemon.
    if !reply.contains(r#""protocol":"#) || reply.contains(&ours) {
        return;
    }
    write_boot_log(log_path, "[DownNux] Another version of the daemon is running, asking it to stop");
    let _ = daemon_rpc("daemon.shutdown");
    for _ in 0..40 {
        if !is_daemon_running() {
            return;
        }
        std::thread::sleep(Duration::from_millis(250));
    }
}

#[cfg(windows)]
fn strip_unc(p: PathBuf) -> PathBuf {
    let converted = p.to_string_lossy();
    if let Some(stripped) = converted.strip_prefix(r"\\?\UNC\") {
        PathBuf::from(format!(r"\\{}", stripped))
    } else if let Some(stripped) = converted.strip_prefix(r"\\?\") {
        PathBuf::from(stripped)
    } else {
        drop(converted);
        p
    }
}

#[cfg(not(windows))]
fn strip_unc(p: PathBuf) -> PathBuf {
    p
}

fn get_boot_log_path() -> PathBuf {
    #[cfg(windows)]
    {
        if let Ok(local_app_data) = std::env::var("LOCALAPPDATA") {
            return PathBuf::from(local_app_data)
                .join("downnux")
                .join("state")
                .join("logs")
                .join("daemon-boot.log");
        }
    }
    #[cfg(target_os = "macos")]
    {
        if let Ok(home) = std::env::var("HOME") {
            return PathBuf::from(home)
                .join("Library")
                .join("Logs")
                .join("DownNux")
                .join("daemon-boot.log");
        }
    }
    std::env::temp_dir().join("downnux-daemon-boot.log")
}

fn write_boot_log(log_path: &Path, msg: &str) {
    eprintln!("{}", msg);
    if let Some(parent) = log_path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(mut file) = OpenOptions::new().create(true).append(true).open(log_path) {
        let _ = writeln!(file, "{}", msg);
    }
}

fn start_daemon_if_needed(app: &tauri::AppHandle) {
    let log_path = get_boot_log_path();
    if let Some(parent) = log_path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    // Start fresh boot log for this launch
    let _ = fs::write(&log_path, "");

    stop_outdated_daemon(&log_path);
    if is_daemon_running() {
        write_boot_log(&log_path, "[DownNux] Daemon is already running on 127.0.0.1:44990");
        return;
    }

    let mut candidate_dirs: Vec<PathBuf> = Vec::new();

    if let Ok(exe_path) = std::env::current_exe() {
        let clean_exe = strip_unc(exe_path);
        if let Some(parent) = clean_exe.parent() {
            candidate_dirs.push(parent.to_path_buf());
            candidate_dirs.push(parent.join("resources"));
        }
    }
    if let Ok(res_dir) = app.path().resource_dir() {
        let clean_res = strip_unc(res_dir);
        candidate_dirs.push(clean_res.clone());
        candidate_dirs.push(clean_res.join("resources"));
    }
    candidate_dirs.push(PathBuf::from("."));

    let name = format!("downnuxd{}", std::env::consts::EXE_SUFFIX);
    let daemon = candidate_dirs.iter().map(|d| d.join("bin").join(&name)).find(|p| p.is_file());
    let Some(daemon) = daemon.map(strip_unc) else {
        write_boot_log(&log_path, &format!("[DownNux] {} not found in: {:?}", name, candidate_dirs));
        return;
    };

    // aria2c, yt-dlp, and ffmpeg sit next to downnuxd, which looks there first.
    let mut cmd = std::process::Command::new(&daemon);
    cmd.stdin(Stdio::null());
    if let Ok(log) = OpenOptions::new().create(true).append(true).open(&log_path) {
        if let Ok(copy) = log.try_clone() {
            cmd.stdout(Stdio::from(log)).stderr(Stdio::from(copy));
        }
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    match cmd.spawn() {
        Ok(child) => write_boot_log(&log_path, &format!("[DownNux] Started {:?} with PID {}", daemon, child.id())),
        Err(e) => write_boot_log(&log_path, &format!("[DownNux] ERROR starting {:?}: {}", daemon, e)),
    }
}

#[tauri::command]
async fn open_inspector_window(app: tauri::AppHandle, task_id: String) -> Result<(), String> {
    let sanitized_id: String = task_id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();
    if sanitized_id.is_empty() {
        return Err("Invalid task id".to_string());
    }
    let label = format!("inspect-{}", sanitized_id);
    if let Some(existing) = app.get_webview_window(&label) {
        let _ = existing.show();
        let _ = existing.unminimize();
        let _ = existing.set_focus();
        return Ok(());
    }
    let url = format!("index.html?inspect={}&standalone=true", sanitized_id);
    let init_script = format!(
        "window.__DOWNNUX_INSPECT_ID__ = {};",
        serde_json::to_string(&sanitized_id).map_err(|e| e.to_string())?
    );
    tauri::async_runtime::spawn_blocking(move || {
        tauri::WebviewWindowBuilder::new(&app, &label, tauri::WebviewUrl::App(PathBuf::from(url)))
            .title("DownNux Download Progress")
            .inner_size(720.0, 620.0)
            .min_inner_size(540.0, 460.0)
            .resizable(true)
            .decorations(cfg!(target_os = "macos"))
            .transparent(false)
            .center()
            .focused(true)
            .initialization_script(&init_script)
            .build()
            .map(|_| ())
            .map_err(|e| format!("Failed to create inspector window: {}", e))
    })
    .await
    .map_err(|e| format!("Inspector task join error: {}", e))?
}

#[tauri::command]
async fn close_current_window(window: tauri::WebviewWindow) -> Result<(), String> {
    window.close().map_err(|e| e.to_string())
}

/// Tombol dan bilah judul digambar sendiri oleh GUI.
#[tauri::command]
async fn window_control(window: tauri::WebviewWindow, action: String) -> Result<(), String> {
    match action.as_str() {
        "minimize" => window.minimize(),
        "maximize" if window.is_maximized().unwrap_or(false) => window.unmaximize(),
        "maximize" => window.maximize(),
        "drag" => window.start_dragging(),
        "close" => window.close(),
        _ => return Err(format!("Unknown window action: {action}")),
    }
    .map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            open_inspector_window,
            close_current_window,
            window_control
        ])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            if let Some(main) = app.get_webview_window("main") {
                main.set_decorations(true)?;
            }
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                start_daemon_if_needed(&handle);
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running DownNux application");
}

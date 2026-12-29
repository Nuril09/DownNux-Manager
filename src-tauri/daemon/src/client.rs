//! Klien daemon: perintah CLI dan native messaging host untuk browser.
use crate::access::{deny_reason, Access};
use crate::model::CHROME_EXTENSION_ID;
use crate::app::{port_from_env, DEFAULT_PORT};
use crate::paths::AppPaths;
use crate::proc;
use serde_json::{json, Value};
use std::io::{Read, Write};
use std::time::{Duration, Instant};

const MAX_MESSAGE: usize = 4 * 1024 * 1024;

const USAGE: &str = "Perintah: ping | add <url> [--dir D] [--name F] [-c N] [--paused] | ls | watch |
          pause <id> | resume <id> | cancel <id> [--keep] | rm <id> [--delete-file] |
          pause-all | resume-all | settings | shutdown [--pause-all]
Tanpa perintah: jalankan daemon.";

pub struct Client {
    http: reqwest::Client,
    /// Dikirim native host supaya daemon tahu panggilan ini dari browser.
    origin: Option<String>,
}

pub enum CallError {
    Unreachable(String),
    Rpc(Value),
}

impl CallError {
    fn message(&self) -> String {
        match self {
            Self::Unreachable(_) => "Daemon tidak berjalan. Buka aplikasi DownNux, atau jalankan `downnuxd`.".into(),
            Self::Rpc(e) => e["message"].as_str().unwrap_or("Error tidak dikenal").into(),
        }
    }
}

impl Client {
    pub fn new() -> Self {
        Self { http: reqwest::Client::builder().no_proxy().build().expect("klien HTTP"), origin: None }
    }

    fn port() -> u16 {
        let saved = || std::fs::read_to_string(AppPaths::detect().runtime.join("port")).ok()?.trim().parse().ok();
        port_from_env().or_else(saved).unwrap_or(DEFAULT_PORT)
    }

    pub async fn call(&self, method: &str, params: Value) -> Result<Value, CallError> {
        let url = format!("http://127.0.0.1:{}/api/rpc", Self::port());
        let unreachable = |e: reqwest::Error| CallError::Unreachable(e.to_string());
        let mut req = self.http.post(url).json(&json!({"method": method, "params": params}));
        if let Some(origin) = &self.origin {
            req = req.header("Origin", origin);
        }
        let res = req.send().await.map_err(unreachable)?;
        let mut body: Value = res.json().await.map_err(unreachable)?;
        if body["error"].is_object() { Err(CallError::Rpc(body["error"].take())) } else { Ok(body["result"].take()) }
    }

    async fn resolve_id(&self, prefix: Option<&String>) -> Result<Value, String> {
        let prefix = prefix.ok_or("ID download diperlukan")?;
        let list = self.call("task.list", json!({})).await.map_err(|e| e.message())?;
        let mut found = list.as_array().into_iter().flatten().filter_map(|t| t["id"].as_str()).filter(|id| id.starts_with(prefix.as_str()));
        match (found.next(), found.next()) {
            (Some(id), None) => Ok(json!(id)),
            (Some(_), Some(_)) => Err(format!("ID ambigu: {prefix}")),
            _ => Err(format!("Tidak ditemukan: {prefix}")),
        }
    }
}

impl Default for Client {
    fn default() -> Self {
        Self::new()
    }
}

fn size(n: &Value) -> String {
    match n.as_u64().unwrap_or(0) {
        0 => "0 B".into(),
        n => crate::probe::format_bytes(n),
    }
}

fn describe(t: &Value) -> String {
    let s = |k: &str| t[k].as_str().unwrap_or("");
    let (done, total) = (t["completedBytes"].as_f64().unwrap_or(0.0), t["totalBytes"].as_f64().unwrap_or(0.0));
    let percent = if total > 0.0 { format!("{:.1}%", done / total * 100.0) } else { "?".into() };
    let active = s("status") == "downloading";
    let speed = if active { format!("{}/s [{}c]", size(&t["speed"]), t["activeConnections"]) } else { String::new() };
    let error = t["error"]["message"].as_str().filter(|_| s("status") != "completed");
    format!(
        "{}  {:<11} {percent:>6} {:>21} {speed:>17}  {}{}",
        s("id").get(..8).unwrap_or(""),
        s("status"),
        format!("{}/{}", size(&t["completedBytes"]), size(&t["totalBytes"])),
        if s("filename").is_empty() { s("url") } else { s("filename") },
        error.map(|e| format!("  ({e})")).unwrap_or_default(),
    )
}

/// Ambil `--opsi nilai` dari daftar argumen.
fn option(args: &mut Vec<String>, names: &[&str]) -> Result<Option<String>, String> {
    let Some(i) = args.iter().position(|a| names.contains(&a.as_str())) else { return Ok(None) };
    args.remove(i);
    if i < args.len() { Ok(Some(args.remove(i))) } else { Err(format!("{} butuh nilai", names[0])) }
}

fn flag(args: &mut Vec<String>, name: &str) -> bool {
    let before = args.len();
    args.retain(|a| a != name);
    args.len() != before
}

pub async fn cli(command: &str, mut args: Vec<String>) -> Result<(), String> {
    let c = Client::new();
    let call = async |method: &str, params: Value| c.call(method, params).await.map_err(|e| e.message());
    let show = |v: Value| println!("{}", serde_json::to_string_pretty(&v).unwrap_or_default());
    match command {
        "ping" => show(call("ping", json!({})).await?),
        "settings" => show(call("settings.get", json!({})).await?),
        "pause-all" => show(call("task.pauseAll", json!({})).await?),
        "resume-all" => show(call("task.resumeAll", json!({})).await?),
        "shutdown" => show(call("daemon.shutdown", json!({"pauseAll": flag(&mut args, "--pause-all")})).await?),
        "add" => {
            let mut p = json!({"source": "cli", "start": !flag(&mut args, "--paused")});
            if let Some(d) = option(&mut args, &["--dir", "-d"])? {
                p["dir"] = json!(std::path::absolute(d).map_err(|e| e.to_string())?);
            }
            if let Some(n) = option(&mut args, &["--name", "-o"])? {
                p["filename"] = json!(n);
            }
            if let Some(n) = option(&mut args, &["-c", "--connections"])? {
                p["connections"] = json!(n.parse::<u32>().map_err(|_| "Jumlah koneksi harus angka")?);
            }
            p["url"] = json!(args.first().ok_or("URL diperlukan")?);
            println!("{}", describe(&call("task.add", p).await?));
        }
        "ls" | "list" | "watch" => loop {
            let list = call("task.list", json!({})).await?;
            if command == "watch" {
                print!("\x1b[2J\x1b[H");
            }
            for t in list.as_array().into_iter().flatten() {
                println!("{}", describe(t));
            }
            if command != "watch" {
                break;
            }
            tokio::time::sleep(Duration::from_secs(1)).await;
        },
        "pause" | "resume" => {
            let id = c.resolve_id(args.first()).await?;
            println!("{}", describe(&call(&format!("task.{command}"), json!({"id": id})).await?));
        }
        "cancel" => {
            let keep = flag(&mut args, "--keep");
            let id = c.resolve_id(args.first()).await?;
            println!("{}", describe(&call("task.cancel", json!({"id": id, "keepPartial": keep})).await?));
        }
        "rm" => {
            let delete = flag(&mut args, "--delete-file");
            let id = c.resolve_id(args.first()).await?;
            call("task.remove", json!({"id": id, "deleteFile": delete})).await?;
            println!("Dihapus dari daftar.");
        }
        "--version" | "-V" => println!("{}", crate::app::VERSION),
        "help" | "--help" | "-h" => println!("{USAGE}"),
        _ => return Err(format!("Perintah tidak dikenal: {command}\n{USAGE}")),
    }
    Ok(())
}

/// Native messaging: tiap pesan diawali panjang 4 byte (little-endian), lalu JSON.
/// Pesan dari ekstensi memakai batasan yang sama dengan koneksi langsungnya.
pub async fn native_host() -> Result<(), String> {
    let c = Client { origin: Some(format!("chrome-extension://{CHROME_EXTENSION_ID}")), ..Client::new() };
    loop {
        let msg = tokio::task::spawn_blocking(read_message).await.map_err(|e| e.to_string())?.map_err(|e| e.to_string())?;
        let Some(raw) = msg else { return Ok(()) };
        let reply = match serde_json::from_slice::<Value>(&raw) {
            Err(_) => json!({"id": null, "error": {"code": "BAD_REQUEST", "message": "JSON tidak valid"}}),
            Ok(mut msg) => {
                let params = Some(msg["params"].take()).filter(|p| !p.is_null()).unwrap_or_else(|| json!({}));
                match forward(&c, msg["method"].as_str().unwrap_or(""), params).await {
                    Ok(result) => json!({"id": msg["id"], "result": result}),
                    Err(error) => json!({"id": msg["id"], "error": error}),
                }
            }
        };
        let body = reply.to_string();
        let mut out = std::io::stdout().lock();
        let header = (body.len() as u32).to_le_bytes();
        out.write_all(&header).and_then(|()| out.write_all(body.as_bytes())).and_then(|()| out.flush()).map_err(|e| e.to_string())?;
    }
}

/// None = browser menutup koneksi.
fn read_message() -> std::io::Result<Option<Vec<u8>>> {
    let mut input = std::io::stdin().lock();
    let mut header = [0; 4];
    if input.read_exact(&mut header).is_err() {
        return Ok(None);
    }
    let len = u32::from_le_bytes(header) as usize;
    if len > MAX_MESSAGE {
        return Err(std::io::Error::other("Pesan terlalu besar"));
    }
    let mut body = vec![0; len];
    input.read_exact(&mut body)?;
    Ok(Some(body))
}

async fn forward(c: &Client, method: &str, params: Value) -> Result<Value, Value> {
    if let Some(reason) = deny_reason(Access::Extension, method, &params) {
        return Err(json!({"code": "FORBIDDEN", "message": reason}));
    }
    let deadline = Instant::now() + Duration::from_secs(8);
    let mut started = false;
    loop {
        match c.call(method, params.clone()).await {
            Ok(v) => return Ok(v),
            Err(CallError::Rpc(e)) => return Err(e),
            Err(CallError::Unreachable(e)) if Instant::now() > deadline => {
                return Err(json!({"code": "UNAVAILABLE", "message": format!("Aplikasi DownNux tidak berjalan ({e})")}));
            }
            Err(CallError::Unreachable(_)) => {
                if !std::mem::replace(&mut started, true) {
                    start_daemon().await;
                }
                tokio::time::sleep(Duration::from_millis(250)).await;
            }
        }
    }
}

/// Nyalakan daemon lewat systemd jika ada, kalau tidak langsung dari program ini.
async fn start_daemon() {
    let mut systemd = proc::command("systemctl");
    systemd.args(["--user", "start", "downnux-daemon.service"]);
    let by_systemd = cfg!(target_os = "linux") && proc::output(&mut systemd, Duration::from_secs(5)).await.is_ok_and(|o| o.ok);
    if by_systemd {
        return;
    }
    if let Ok(exe) = std::env::current_exe() {
        let mut cmd = proc::command(exe);
        #[cfg(windows)]
        cmd.creation_flags(0x0800_0000 | 0x0100_0000); // tanpa jendela, lepas dari job browser
        #[cfg(unix)]
        cmd.process_group(0);
        proc::detach(&mut cmd);
    }
}

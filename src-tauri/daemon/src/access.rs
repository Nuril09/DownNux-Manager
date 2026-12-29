//! Siapa yang boleh memanggil API lokal.
//!
//! Browser selalu mengirim header Origin pada POST lintas situs dan pada WebSocket, jadi situs web
//! asing selalu bisa dikenali. Klien tanpa Origin (CLI, skrip) adalah program lokal milik pengguna.
use crate::model::CHROME_EXTENSION_ID;
use serde_json::Value;
use std::sync::atomic::{AtomicI64, Ordering};

/// Waktu (ms) ekstensi browser terakhir menghubungi daemon ini. 0 = belum pernah sejak daemon hidup.
static BROWSER_SEEN: AtomicI64 = AtomicI64::new(0);

pub fn mark_browser_seen() {
    BROWSER_SEEN.store(crate::manager::now(), Ordering::Relaxed);
}

pub fn browser_seen_at() -> Option<i64> {
    Some(BROWSER_SEEN.load(Ordering::Relaxed)).filter(|t| *t > 0)
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Access {
    Full,
    Extension,
    Denied,
}

const GUI_ORIGINS: &[&str] = &[
    "tauri://localhost",
    "http://tauri.localhost",
    "https://tauri.localhost",
    "http://localhost:1420",
    "http://127.0.0.1:1420",
];

const EXTENSION_METHODS: &[&str] = &["ping", "task.add", "task.list", "task.get", "task.pause", "task.resume"];

pub fn classify_origin(origin: Option<&str>) -> Access {
    let Some(o) = origin else { return Access::Full };
    if GUI_ORIGINS.contains(&o) {
        return Access::Full;
    }
    if o.strip_prefix("chrome-extension://") == Some(CHROME_EXTENSION_ID) {
        return Access::Extension;
    }
    // Firefox memberi UUID acak per instalasi, jadi ID-nya tidak bisa dikunci.
    match o.strip_prefix("moz-extension://") {
        Some(id) if !id.is_empty() && id.chars().all(|c| c.is_ascii_hexdigit() || c == '-') => Access::Extension,
        _ => Access::Denied,
    }
}

/// Tolak nama host selain loopback (mencegah DNS rebinding).
pub fn is_loopback_host(host: Option<&str>) -> bool {
    let host = host.unwrap_or("").to_ascii_lowercase();
    ["127.0.0.1", "localhost", "[::1]"].iter().any(|h| match host.strip_prefix(h) {
        Some("") => true,
        Some(rest) => rest.strip_prefix(':').is_some_and(|p| !p.is_empty() && p.bytes().all(|b| b.is_ascii_digit())),
        None => false,
    })
}

/// Alasan penolakan, atau None jika panggilan diizinkan.
pub fn deny_reason(access: Access, method: &str, params: &Value) -> Option<String> {
    if access == Access::Full {
        return None;
    }
    if access == Access::Denied || !EXTENSION_METHODS.contains(&method) {
        return Some(format!("Method tidak diizinkan: {method}"));
    }
    if method == "task.add" && params.get("dir").is_some() {
        return Some("Ekstensi tidak boleh menentukan folder tujuan".into());
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn origins_and_hosts() {
        assert_eq!(classify_origin(None), Access::Full);
        assert_eq!(classify_origin(Some("tauri://localhost")), Access::Full);
        assert_eq!(classify_origin(Some(&format!("chrome-extension://{CHROME_EXTENSION_ID}"))), Access::Extension);
        assert_eq!(classify_origin(Some("moz-extension://0a-1f")), Access::Extension);
        for o in ["null", "https://evil.example", "http://localhost:3000", "chrome-extension://aaaa", "moz-extension://"] {
            assert_eq!(classify_origin(Some(o)), Access::Denied, "{o}");
        }
        for h in ["127.0.0.1:44990", "localhost", "[::1]:1"] {
            assert!(is_loopback_host(Some(h)), "{h}");
        }
        for h in ["evil.example", "localhost.evil.example", "127.0.0.1:x", "127.0.0.1:"] {
            assert!(!is_loopback_host(Some(h)), "{h}");
        }
        assert!(!is_loopback_host(None));
    }
}

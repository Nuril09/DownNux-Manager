//! Tipe data yang dipakai bersama GUI dan ekstensi. Bentuk JSON-nya sama dengan packages/shared.
use serde::{Deserialize, Serialize};
use serde_json::Value;

pub const PROTOCOL_VERSION: u32 = 1;
/// Batas max-connection-per-server milik aria2.
pub const MAX_CONNECTIONS: u32 = 16;
pub const CHROME_EXTENSION_ID: &str = "jdhhdpoliajghadogfdhbcjmnjhflcje";
pub const USER_AGENT: &str =
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

#[derive(Debug, Clone, Serialize)]
pub struct RpcError {
    pub code: &'static str,
    pub message: String,
}

impl RpcError {
    pub fn new(code: &'static str, message: impl Into<String>) -> Self {
        Self { code, message: message.into() }
    }
    pub fn bad(message: impl Into<String>) -> Self {
        Self::new("BAD_REQUEST", message)
    }
    pub fn state(message: impl Into<String>) -> Self {
        Self::new("INVALID_STATE", message)
    }
}

impl From<serde_json::Error> for RpcError {
    fn from(e: serde_json::Error) -> Self {
        Self::bad(e.to_string())
    }
}

impl From<std::io::Error> for RpcError {
    fn from(e: std::io::Error) -> Self {
        Self::new("INTERNAL", e.to_string())
    }
}

pub type RpcResult<T = Value> = Result<T, RpcError>;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Status {
    Queued,
    Downloading,
    Paused,
    Retrying,
    Merging,
    Completed,
    Failed,
    Canceled,
}

impl Status {
    pub fn is_final(self) -> bool {
        matches!(self, Self::Completed | Self::Failed | Self::Canceled)
    }
    pub fn is_running(self) -> bool {
        matches!(self, Self::Queued | Self::Downloading | Self::Retrying | Self::Merging)
    }
}

#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Source {
    #[default]
    Manual,
    Browser,
    Clipboard,
    Cli,
}

/// Header dari browser supaya link bersesi tetap bisa diunduh, plus pilihan format media.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct RequestHeaders {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cookie: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub referer: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub user_agent: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub format: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub video_quality: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub audio_quality: Option<String>,
    /// true = paksa lewat yt-dlp.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub media: Option<bool>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AddTask {
    pub url: String,
    pub torrent_base64: Option<String>,
    pub dir: Option<String>,
    pub filename: Option<String>,
    pub connections: Option<u32>,
    pub headers: Option<RequestHeaders>,
    #[serde(default)]
    pub source: Source,
    #[serde(default = "yes")]
    pub start: bool,
}

fn yes() -> bool {
    true
}

impl AddTask {
    pub fn validate(&self) -> RpcResult<()> {
        let u = self.url.to_ascii_lowercase();
        let torrent_file = u.ends_with(".torrent") && (u.starts_with("file://") || !u.contains("://"));
        let ok = ["http://", "https://", "magnet:?", "data:application/x-bittorrent"].iter().any(|p| u.starts_with(p));
        if !ok && !torrent_file {
            return Err(RpcError::bad("url: URL harus berupa http/https, magnet link (magnet:?), atau file .torrent"));
        }
        if self.filename.as_ref().is_some_and(|f| f.encode_utf16().count() > 255) {
            return Err(RpcError::bad("filename: maksimal 255 karakter"));
        }
        if self.connections.is_some_and(|c| !(1..=MAX_CONNECTIONS).contains(&c)) {
            return Err(RpcError::bad(format!("connections: harus 1 sampai {MAX_CONNECTIONS}")));
        }
        if let Some(h) = &self.headers {
            let long = |v: &Option<String>, max: usize| v.as_ref().is_some_and(|s| s.len() > max);
            if long(&h.cookie, 64 * 1024) || long(&h.referer, 8 * 1024) || long(&h.user_agent, 1024) {
                return Err(RpcError::bad("headers: terlalu panjang"));
            }
        }
        Ok(())
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TaskError {
    pub code: String,
    pub message: String,
}

/// Data task yang disimpan di database.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredTask {
    pub id: String,
    pub url: String,
    pub dir: String,
    pub filename: String,
    pub status: Status,
    pub total_bytes: u64,
    pub completed_bytes: u64,
    pub connections: u32,
    pub source: Source,
    /// Berisi cookie, jadi tidak pernah dikirim ke klien.
    #[serde(skip)]
    pub headers: Option<RequestHeaders>,
    pub retry_count: u32,
    pub error: Option<TaskError>,
    pub created_at: i64,
    pub updated_at: i64,
    pub completed_at: Option<i64>,
}

/// Keadaan sesaat yang tidak disimpan.
#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Live {
    pub speed: u64,
    pub active_connections: u32,
    pub fragments_done: u32,
    pub fragment_count: u32,
    pub next_retry_at: Option<i64>,
    pub is_torrent: bool,
    pub upload_speed: u64,
    pub upload_bytes: u64,
    pub num_seeders: u32,
    pub piece_length: u64,
    pub num_pieces: u64,
    pub bitfield: String,
    pub speed_history: Vec<u64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicTask<'a> {
    #[serde(flatten)]
    pub task: &'a StoredTask,
    #[serde(flatten)]
    pub live: &'a Live,
    /// Diunduh yt-dlp, jadi tidak dibagi per rentang byte seperti file biasa.
    pub is_media: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ErrorKind {
    /// Gangguan jaringan: coba lagi tanpa batas.
    Transient,
    /// Mungkin sementara (403, 5xx): coba lagi beberapa kali.
    Limited,
    /// Server tidak mendukung resume: mulai dari nol.
    Restart,
    /// Gagal permanen.
    Fatal,
}

#[derive(Debug, Clone)]
pub struct JobError {
    pub code: String,
    pub message: String,
    pub kind: ErrorKind,
}

impl JobError {
    pub fn new(code: impl Into<String>, message: impl Into<String>, kind: ErrorKind) -> Self {
        Self { code: code.into(), message: message.into(), kind }
    }
    pub fn fatal(message: impl Into<String>) -> Self {
        Self::new("engine", message, ErrorKind::Fatal)
    }
    pub fn transient(message: impl Into<String>) -> Self {
        Self::new("engine", message, ErrorKind::Transient)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum JobState {
    #[default]
    Active,
    Complete,
    Error,
    /// Dijeda atau dihapus di luar kendali manager.
    Gone,
}

#[derive(Debug, Clone, Default)]
pub struct JobStatus {
    pub state: JobState,
    pub total: u64,
    pub completed: u64,
    pub speed: u64,
    pub connections: u32,
    /// Segmen stream: (selesai, jumlah). (0, 0) jika bukan stream bersegmen.
    pub fragments: (u32, u32),
    pub path: String,
    /// Path hasil akhir; mengalahkan nama file yang tercatat.
    pub final_path: Option<String>,
    pub error: Option<JobError>,
    pub torrent: Option<TorrentStatus>,
    pub followed_by: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub struct TorrentStatus {
    pub is_torrent: bool,
    pub upload_speed: u64,
    pub upload_bytes: u64,
    pub num_seeders: u32,
    pub piece_length: u64,
    pub num_pieces: u64,
    pub bitfield: String,
}

pub struct JobSpec {
    pub url: String,
    pub dir: String,
    pub filename: String,
    pub connections: u32,
    pub headers: RequestHeaders,
    pub torrent_base64: Option<String>,
}

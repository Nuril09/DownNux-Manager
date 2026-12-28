use crate::model::{RpcError, RpcResult, MAX_CONNECTIONS};
use crate::paths;
use serde::{de::DeserializeOwned, Deserialize, Serialize};
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::sync::RwLock;

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct CategoryDirs {
    pub video: String,
    pub music: String,
    pub documents: String,
    pub compressed: String,
    pub programs: String,
    pub other: String,
}

impl CategoryDirs {
    pub fn get(&self, category: &str) -> Option<&str> {
        let dir = match category {
            "video" => &self.video,
            "music" => &self.music,
            "documents" => &self.documents,
            "compressed" => &self.compressed,
            "programs" => &self.programs,
            _ => return None,
        };
        Some(dir.as_str()).filter(|d| !d.trim().is_empty())
    }
}

/// Isi settings.json. Nilai teks bebas divalidasi di `validate`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub theme: String,
    pub accent_color: String,
    pub blur_level: String,
    pub language: String,
    pub download_dir: String,
    pub category_dirs: CategoryDirs,
    pub remember_last_dir: bool,
    pub speed_limiter_enabled: bool,
    pub speed_limit_bytes_per_sec: u64,
    pub default_connections: u32,
    pub max_concurrent: u32,
    pub auto_resume_on_start: bool,
    pub retry_count: u32,
    pub global_speed_limit: u64,
    pub aria2_path: String,
    /// Proxy untuk situs yang diblokir ISP. Kosong = koneksi langsung.
    pub network_proxy: String,
    pub default_video_quality: String,
    pub default_audio_quality: String,
    pub show_pre_download_dialog: bool,
    pub notify_on_start: bool,
    pub notify_on_complete: bool,
    pub sound_on_complete: bool,
    pub on_complete_action: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            theme: "system".into(),
            accent_color: "#6554c0".into(),
            blur_level: "high".into(),
            language: "en".into(),
            download_dir: String::new(),
            category_dirs: CategoryDirs::default(),
            remember_last_dir: true,
            speed_limiter_enabled: false,
            speed_limit_bytes_per_sec: 0,
            default_connections: 8,
            max_concurrent: 3,
            auto_resume_on_start: true,
            retry_count: 5,
            global_speed_limit: 0,
            aria2_path: String::new(),
            network_proxy: String::new(),
            default_video_quality: "best".into(),
            default_audio_quality: "320".into(),
            show_pre_download_dialog: true,
            notify_on_start: true,
            notify_on_complete: true,
            sound_on_complete: false,
            on_complete_action: "none".into(),
        }
    }
}

impl Settings {
    fn validate(mut self) -> RpcResult<Self> {
        let one_of = |name: &str, v: &str, allowed: &[&str]| {
            if allowed.contains(&v) { Ok(()) } else { Err(RpcError::bad(format!("{name}: harus salah satu dari {}", allowed.join(", ")))) }
        };
        one_of("theme", &self.theme, &["system", "light", "dark"])?;
        one_of("blurLevel", &self.blur_level, &["high", "low"])?;
        one_of("language", &self.language, &["en", "id"])?;
        one_of("defaultVideoQuality", &self.default_video_quality, &["best", "1080", "720", "480"])?;
        one_of("defaultAudioQuality", &self.default_audio_quality, &["320", "192", "128"])?;
        one_of("onCompleteAction", &self.on_complete_action, &["none", "openFile", "openFolder"])?;
        let range = |name: &str, v: u32, min: u32, max: u32| {
            if (min..=max).contains(&v) { Ok(()) } else { Err(RpcError::bad(format!("{name}: harus {min} sampai {max}"))) }
        };
        range("defaultConnections", self.default_connections, 1, MAX_CONNECTIONS)?;
        range("maxConcurrent", self.max_concurrent, 1, 32)?;
        range("retryCount", self.retry_count, 0, 20)?;
        if !self.download_dir.is_empty() && !Path::new(&self.download_dir).is_absolute() {
            return Err(RpcError::bad("downloadDir harus path absolut"));
        }
        self.network_proxy = normalize_proxy(&self.network_proxy).ok_or_else(|| {
            RpcError::bad("networkProxy: pakai format http://host:port atau socks5://host:port")
        })?;
        Ok(self)
    }

    /// Batas kecepatan efektif dalam byte/detik, 0 = tanpa batas.
    pub fn speed_limit(&self) -> u64 {
        match (self.speed_limiter_enabled, self.speed_limit_bytes_per_sec) {
            (false, _) => 0,
            (true, 0) => self.global_speed_limit,
            (true, n) => n,
        }
    }
}

/// Rapikan URL proxy; None jika tidak bisa dipakai.
pub fn normalize_proxy(raw: &str) -> Option<String> {
    let raw = raw.trim();
    if raw.is_empty() {
        return Some(String::new());
    }
    if raw.len() > 512 || raw.chars().any(char::is_whitespace) {
        return None;
    }
    let u = url::Url::parse(raw).ok()?;
    u.host_str().filter(|h| !h.is_empty())?;
    match u.scheme() {
        "http" | "https" | "socks4" | "socks4a" | "socks5h" => Some(raw.into()),
        // socks5:// mencari DNS secara lokal, yang gagal jika ISP memblokir lewat DNS.
        "socks5" => Some(format!("socks5h{}", &raw["socks5".len()..])),
        _ => None,
    }
}

/// Baca JSON; file yang belum ada atau rusak menghasilkan nilai default.
pub fn load_json<T: DeserializeOwned + Default>(file: &Path) -> T {
    match std::fs::read(file) {
        Ok(raw) => serde_json::from_slice(&raw).unwrap_or_else(|e| {
            crate::warning!("settings", "{} tidak valid, memakai default: {e}", file.display());
            T::default()
        }),
        Err(_) => T::default(),
    }
}

/// Simpan JSON secara atomik.
pub fn save_json<T: Serialize>(file: &Path, value: &T) -> RpcResult<()> {
    let tmp = file.with_extension("json.tmp");
    paths::write_private(&tmp, &serde_json::to_vec_pretty(value)?)?;
    std::fs::rename(&tmp, file)?;
    Ok(())
}

/// Timpa sebagian field, lalu baca ulang sebagai tipe lengkap.
pub fn merge<T: Serialize + DeserializeOwned>(current: &T, patch: Value) -> RpcResult<T> {
    let mut full = serde_json::to_value(current)?;
    let (Some(full_map), Value::Object(patch)) = (full.as_object_mut(), patch) else {
        return Err(RpcError::bad("Parameter harus berupa objek"));
    };
    full_map.extend(patch);
    Ok(serde_json::from_value(full)?)
}

pub struct SettingsStore {
    file: PathBuf,
    current: RwLock<Settings>,
}

impl SettingsStore {
    pub fn open(config_dir: &Path) -> Self {
        let file = config_dir.join("settings.json");
        let current = load_json::<Settings>(&file).validate().unwrap_or_else(|e| {
            crate::warning!("settings", "settings.json tidak valid, memakai default: {}", e.message);
            Settings::default()
        });
        Self { file, current: RwLock::new(current) }
    }

    pub fn get(&self) -> Settings {
        self.current.read().unwrap().clone()
    }

    pub fn proxy(&self) -> String {
        self.current.read().unwrap().network_proxy.clone()
    }

    pub fn download_dir(&self) -> PathBuf {
        let dir = self.current.read().unwrap().download_dir.clone();
        if dir.is_empty() { paths::user_download_dir() } else { dir.into() }
    }

    pub fn update(&self, patch: Value) -> RpcResult<Settings> {
        let mut current = self.current.write().unwrap();
        let next = merge(&*current, patch)?.validate()?;
        save_json(&self.file, &next)?;
        *current = next.clone();
        Ok(next)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn proxy_urls() {
        assert_eq!(normalize_proxy(" http://me:pw@127.0.0.1:8080 ").as_deref(), Some("http://me:pw@127.0.0.1:8080"));
        assert_eq!(normalize_proxy("SOCKS5://127.0.0.1:1080").as_deref(), Some("socks5h://127.0.0.1:1080"));
        assert_eq!(normalize_proxy("").as_deref(), Some(""));
        for bad in ["ftp://x", "not a proxy", "127.0.0.1:8080", "http://", "http://h:99999", "http://a\nb"] {
            assert_eq!(normalize_proxy(bad), None, "{bad}");
        }
    }

    #[test]
    fn patches_are_validated() {
        let s = Settings::default();
        let next = merge(&s, json!({"maxConcurrent": 5, "bukanField": 1})).unwrap().validate().unwrap();
        assert_eq!((next.max_concurrent, next.default_connections), (5, 8));
        for bad in [json!({"defaultConnections": 32}), json!({"theme": "x"}), json!({"downloadDir": "rel"}), json!({"maxConcurrent": "3"}), json!([])] {
            assert!(merge(&s, bad.clone()).and_then(Settings::validate).is_err(), "{bad}");
        }
    }

    #[test]
    fn limiter_switch_wins() {
        let mut s = Settings { speed_limit_bytes_per_sec: 100, global_speed_limit: 7, ..Default::default() };
        assert_eq!(s.speed_limit(), 0);
        s.speed_limiter_enabled = true;
        assert_eq!(s.speed_limit(), 100);
    }
}

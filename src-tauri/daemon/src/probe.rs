//! Info sebuah URL sebelum diunduh: nama, ukuran, kategori, dan folder tujuannya.
use crate::fsutil::clean_title;
use crate::http::Http;
use crate::media;
use crate::model::{RpcResult, USER_AGENT};
use crate::proc;
use crate::settings::{CategoryDirs, SettingsStore};
use crate::spotify::{self, Resolved};
use crate::ytdlp::{describe, YtDlp};
use percent_encoding::percent_decode_str;
use regex::Regex;
use reqwest::header::{HeaderMap, HeaderName, HeaderValue};
use serde_json::{json, Map, Value};
use std::path::Path;
use std::sync::LazyLock;
use std::time::Duration;

const LOG: &str = "probe";

struct Dirs {
    base: std::path::PathBuf,
    custom: CategoryDirs,
}

impl Dirs {
    fn of(&self, category: &str) -> String {
        if let Some(d) = self.custom.get(category) {
            return d.into();
        }
        let sub = match category {
            "video" => "Video",
            "music" => "Music",
            "documents" => "Documents",
            "compressed" => "Compressed",
            "programs" => "Programs",
            _ => return self.base.to_string_lossy().into_owned(),
        };
        self.base.join(sub).to_string_lossy().into_owned()
    }
}

pub async fn probe(url: &str, headers: Option<Map<String, Value>>, http: &Http, ytdlp: &YtDlp, settings: &SettingsStore) -> RpcResult {
    let dirs = Dirs { base: settings.download_dir(), custom: settings.get().category_dirs };
    let mut out = if url.starts_with("magnet:?") {
        magnet(url, &dirs)
    } else if media::is_spotify(url) {
        spotify_info(url, http, &dirs).await
    } else if media::is_media_url(url) {
        media_info(url, ytdlp, &dirs).await
    } else {
        file_info(url, headers.unwrap_or_default(), http, &dirs).await
    };
    out["url"] = json!(url);
    Ok(out)
}

fn magnet(url: &str, dirs: &Dirs) -> Value {
    let query = |key: &str| {
        let pairs = url["magnet:?".len()..].split('&').filter_map(|p| p.split_once('='));
        pairs.into_iter().find(|(k, _)| k.eq_ignore_ascii_case(key)).map(|(_, v)| v)
    };
    let name = match (query("dn"), query("xt").and_then(|x| x.strip_prefix("urn:btih:"))) {
        (Some(dn), _) => decode(&dn.replace('+', " ")),
        (None, Some(hash)) => format!("torrent-{}", hash.chars().take(8).collect::<String>()),
        _ => "torrent-download".into(),
    };
    json!({
        "filename": name, "size": 0, "formattedSize": "P2P Swarm", "resumeSupported": true, "category": "compressed",
        "contentType": "application/x-bittorrent", "isMedia": false, "defaultDir": dirs.of("all"),
    })
}

fn mp3_size(kbps: u64, seconds: f64) -> u64 {
    (kbps as f64 * 125.0 * seconds).round() as u64
}

async fn spotify_info(url: &str, http: &Http, dirs: &Dirs) -> Value {
    let dir = dirs.of("music");
    let mut out = json!({
        "filename": "spotify-audio.mp3", "size": 0, "formattedSize": "Spotify Audio", "resumeSupported": true,
        "category": "music", "contentType": "audio/mpeg", "isMedia": true, "audioOnly": true,
        "defaultDir": dir, "audioDefaultDir": dir,
    });
    match spotify::resolve(http, url).await {
        Err(e) => out["warning"] = json!(e.message),
        Ok(Resolved::Collection { name, reason }) => {
            if let Some(n) = name {
                out["filename"] = json!(format!("{}.mp3", clean_title(&n)));
            }
            out["formattedSize"] = json!("Playlist / Album");
            out["resumeSupported"] = json!(false);
            out["sourceHint"] = json!("Spotify Collection");
            out["warning"] = json!(reason);
        }
        Ok(Resolved::Track(t)) => {
            out["filename"] = json!(t.file_name());
            out["sourceHint"] = json!("Spotify Metadata -> YouTube Audio (MP3)");
            let seconds = (t.duration_ms as f64 / 1000.0).round();
            if seconds > 0.0 {
                let size = mp3_size(320, seconds);
                out["size"] = json!(size);
                out["formattedSize"] = json!(format!("{} (~{})", spotify::format_duration(t.duration_ms), format_bytes(size)));
                out["duration"] = json!(seconds);
                out["mediaSizes"] = json!({"audio": audio_sizes(seconds, 0)});
            }
        }
    }
    out
}

async fn media_info(url: &str, ytdlp: &YtDlp, dirs: &Dirs) -> Value {
    let audio = media::is_audio_only_site(url);
    let kind = if audio { "audio" } else { "video" };
    let ext = if audio { "mp3" } else { "mp4" };
    let category = if audio { "music" } else { "video" };
    let mut out = json!({
        "filename": format!("{kind}.{ext}"), "size": 0, "formattedSize": "Unknown size (stream)", "resumeSupported": true,
        "category": category, "contentType": if audio { "audio/mpeg" } else { "video/mp4" }, "isMedia": true,
        "audioOnly": audio, "defaultDir": dirs.of(category), "audioDefaultDir": dirs.of("music"),
    });
    let mut cmd = ytdlp.command();
    cmd.args(["-J", "--no-playlist", "--no-warnings", "--socket-timeout", "10", "--", url]);
    let parsed = match proc::output(&mut cmd, Duration::from_secs(20)).await {
        Ok(o) if o.ok => serde_json::from_str::<Value>(&o.stdout).unwrap_or_default(),
        Ok(o) => {
            let reason = describe(&o.stderr);
            crate::warning!(LOG, "yt-dlp: {reason}");
            if !reason.is_empty() {
                out["warning"] = json!(reason);
            }
            return out;
        }
        Err(e) => {
            crate::warning!(LOG, "yt-dlp: {e}");
            return out;
        }
    };
    let info = if parsed["formats"].is_null() && parsed["entries"][0].is_object() { &parsed["entries"][0] } else { &parsed };
    if let Some(title) = info["title"].as_str().map(clean_title).filter(|t| !t.is_empty()) {
        out["filename"] = json!(format!("{title}.{ext}"));
    }
    if info["is_live"] == json!(true) && media::is_kick(url) {
        out["warning"] = json!("Siaran Kick ini masih live. Tunggu selesai, lalu unduh link VOD-nya.");
    }
    let duration = num(info, "duration");
    let sizes = media_sizes(info, duration);
    let size = sizes[if audio { "audio" } else { "video" }][if audio { "320" } else { "best" }].as_u64().unwrap_or(0);
    out["size"] = json!(size);
    if size > 0 {
        out["formattedSize"] = json!(format_bytes(size));
    }
    out["duration"] = json!(duration);
    out["mediaSizes"] = sizes;
    out
}

fn num(v: &Value, key: &str) -> f64 {
    v[key].as_f64().filter(|n| *n > 0.0).unwrap_or(0.0)
}

fn codec<'a>(f: &'a Value, key: &str) -> Option<&'a str> {
    f[key].as_str().filter(|c| !c.is_empty() && *c != "none")
}

fn exact_size(f: &Value) -> f64 {
    let n = num(f, "filesize");
    if n > 0.0 { n } else { num(f, "filesize_approx") }
}

fn format_size(f: &Value, duration: f64) -> f64 {
    let exact = exact_size(f);
    if exact > 0.0 {
        return exact;
    }
    let kbps = if num(f, "tbr") > 0.0 { num(f, "tbr") } else { num(f, "vbr") + num(f, "abr") };
    kbps * 125.0 * duration
}

fn audio_sizes(seconds: f64, fallback: u64) -> Value {
    let size = |kbps| if seconds > 0.0 { mp3_size(kbps, seconds) } else { fallback };
    json!({"320": size(320), "192": size(192), "128": size(128)})
}

/// Perkirakan ukuran tiap pilihan kualitas, mengikuti format yang akan dipilih engine.
fn media_sizes(info: &Value, duration: f64) -> Value {
    let formats: Vec<&Value> = info["formats"].as_array().into_iter().flatten().collect();
    let rank = |v: f64| (v * 1000.0) as u64;
    let audio = formats
        .iter()
        .filter(|f| codec(f, "vcodec").is_none())
        .filter_map(|f| codec(f, "acodec").map(|a| (f, a)))
        .max_by_key(|(f, a)| {
            let drc = f["format_id"].as_str().is_some_and(|id| id.contains("-drc"));
            (a.starts_with("mp4a"), !drc, rank(format_size(f, duration)))
        })
        .map_or(0.0, |(f, _)| format_size(f, duration));
    let videos: Vec<&&Value> = formats
        .iter()
        .filter(|f| codec(f, "vcodec").is_some_and(|c| c != "images") && f["ext"] != "mhtml")
        .filter(|f| num(f, "height") > 0.0 || num(f, "width") > 0.0)
        .collect();
    let fallback = exact_size(info);
    let pick = |max: f64| {
        let within = |f: &&&&Value| (1.0..=max).contains(&num(f, "height"));
        let capped = videos.iter().any(|f| within(&f));
        let pool: Vec<_> = videos.iter().filter(|f| !capped || within(f)).collect();
        let avc = |f: &Value| codec(f, "vcodec").is_some_and(|c| c.starts_with("avc"));
        let best = pool
            .iter()
            .max_by_key(|f| (avc(f), num(f, "height") as u64, exact_size(f) > 0.0, rank(format_size(f, duration))))
            .map_or(0.0, |f| {
                let video = format_size(f, duration);
                if video > 0.0 && codec(f, "acodec").is_none() { video + audio } else { video }
            });
        if best > 0.0 { best } else { fallback }.round() as u64
    };
    let audio_fallback = if audio > 0.0 { audio } else { fallback };
    json!({
        "video": {"best": pick(f64::MAX), "1080": pick(1080.0), "720": pick(720.0), "480": pick(480.0)},
        "audio": audio_sizes(duration, audio_fallback.round() as u64),
    })
}

async fn file_info(url: &str, custom: Map<String, Value>, http: &Http, dirs: &Dirs) -> Value {
    let mut headers = HeaderMap::new();
    let mut set = |k: &str, v: &str| {
        if let (Ok(k), Ok(v)) = (HeaderName::try_from(k), HeaderValue::from_str(v)) {
            headers.insert(k, v);
        }
    };
    set("user-agent", USER_AGENT);
    if let Some(u) = media::http_url(url) {
        set("referer", &format!("{}/", u.origin().ascii_serialization()));
    }
    for (k, v) in &custom {
        if let Some(v) = v.as_str() {
            set(if k == "userAgent" { "user-agent" } else { k }, v);
        }
    }

    let (mut size, mut name, mut content_type, mut resume) = (0u64, None, String::new(), false);
    match request(url, headers, http).await {
        Ok(res) if res.status().is_success() => {
            let h = |k: &str| res.headers().get(k).map(|v| String::from_utf8_lossy(v.as_bytes()).into_owned());
            content_type = h("content-type").unwrap_or_default();
            let total = h("content-range").and_then(|r| r.rsplit_once('/')?.1.parse().ok());
            size = total.or_else(|| h("content-length")?.parse().ok()).unwrap_or(0);
            resume = res.status() == 206 || h("accept-ranges").as_deref() == Some("bytes");
            name = h("content-disposition").and_then(|d| disposition_name(&d));
        }
        Ok(res) => crate::warning!(LOG, "Server menjawab {}", res.status()),
        Err(e) => crate::warning!(LOG, "Gagal memeriksa URL: {e}"),
    }
    let from_path = || {
        let u = media::http_url(url)?;
        let last = u.path_segments()?.rfind(|s| !s.is_empty())?;
        Some(decode(last))
    };
    let name = name.or_else(from_path).filter(|n| !n.is_empty()).unwrap_or_else(|| "download.bin".into());
    let category = category(&name, &content_type);
    json!({
        "filename": name, "size": size, "formattedSize": format_bytes(size), "resumeSupported": resume,
        "category": category, "contentType": content_type, "isMedia": false, "defaultDir": dirs.of(category),
    })
}

/// HEAD dulu; sebagian server menolaknya, jadi ulangi dengan GET satu byte.
async fn request(url: &str, headers: HeaderMap, http: &Http) -> reqwest::Result<reqwest::Response> {
    let client = http.client()?;
    let timeout = Duration::from_secs(15);
    match client.head(url).headers(headers.clone()).timeout(timeout).send().await {
        Ok(r) if r.status().is_success() => Ok(r),
        _ => client.get(url).headers(headers).header("range", "bytes=0-0").timeout(timeout).send().await,
    }
}

fn decode(s: &str) -> String {
    percent_decode_str(s).decode_utf8().map_or_else(|_| s.to_owned(), |d| d.into_owned())
}

/// Nama file dari Content-Disposition (RFC 6266), mengutamakan filename*.
fn disposition_name(header: &str) -> Option<String> {
    static EXTENDED: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"(?i)filename\*\s*=\s*UTF-8''([^;\s]+)").unwrap());
    static PLAIN: LazyLock<Regex> =
        LazyLock::new(|| Regex::new(r#"(?i)filename\s*=\s*(?:"([^"]+)"|'([^']+)'|([^;\s]+))"#).unwrap());
    if let Some(m) = EXTENDED.captures(header) {
        return Some(decode(&m[1]));
    }
    let m = PLAIN.captures(header)?;
    (1..=3).find_map(|i| m.get(i)).map(|v| v.as_str().to_owned())
}

fn category(filename: &str, content_type: &str) -> &'static str {
    let ext = Path::new(filename).extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
    let ct = content_type.to_lowercase();
    let ct_has = |words: &[&str]| words.iter().any(|w| ct.contains(w));
    match ext.as_str() {
        _ if ct.starts_with("video/") => "video",
        "mp4" | "mkv" | "webm" | "avi" | "mov" | "flv" | "ts" | "m4v" => "video",
        _ if ct.starts_with("audio/") => "music",
        "mp3" | "flac" | "wav" | "m4a" | "aac" | "ogg" | "opus" | "wma" => "music",
        "pdf" | "doc" | "docx" | "epub" | "txt" | "odt" | "rtf" | "ppt" | "pptx" | "xls" | "xlsx" => "documents",
        "zip" | "tar" | "gz" | "7z" | "rar" | "bz2" | "xz" | "tgz" => "compressed",
        "deb" | "rpm" | "exe" | "msi" | "iso" | "appimage" | "apk" | "dmg" | "pkg" => "programs",
        _ if ct_has(&["pdf", "document", "sheet"]) => "documents",
        _ if ct_has(&["zip", "compressed", "tar"]) => "compressed",
        _ => "all",
    }
}

pub fn format_bytes(bytes: u64) -> String {
    if bytes == 0 {
        return "Unknown size".into();
    }
    let mut n = bytes as f64;
    let mut unit = 0;
    while n >= 1024.0 && unit < 4 {
        n /= 1024.0;
        unit += 1;
    }
    format!("{n:.1} {}", ["B", "KB", "MB", "GB", "TB"][unit]).replace(".0 ", " ")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_and_categories() {
        assert_eq!(disposition_name("attachment; filename=\"a b.zip\"").as_deref(), Some("a b.zip"));
        assert_eq!(disposition_name("attachment; filename=x; filename*=UTF-8''%E6%97%A5.zip").as_deref(), Some("日.zip"));
        assert_eq!(category("a.deb", "application/vnd.debian.binary-package"), "programs");
        assert_eq!(category("a.APK", "application/zip"), "programs");
        assert_eq!(category("unduh", "application/pdf"), "documents");
        assert_eq!([format_bytes(1024), format_bytes(1_572_864)], ["1 KB", "1.5 MB"]);
    }

    #[test]
    fn sizes_follow_the_chosen_format() {
        let info = json!({"formats": [
            {"format_id": "137", "vcodec": "avc1", "acodec": "none", "height": 1080, "filesize": 1000},
            {"format_id": "401", "vcodec": "av01", "acodec": "none", "height": 2160, "filesize": 9000},
            {"format_id": "18", "vcodec": "avc1", "acodec": "mp4a", "height": 360, "filesize": 300},
            {"format_id": "140", "vcodec": "none", "acodec": "mp4a", "filesize": 50},
        ]});
        let s = media_sizes(&info, 10.0);
        assert_eq!(s["video"], json!({"best": 1050, "1080": 1050, "720": 300, "480": 300}));
        assert_eq!(s["audio"]["320"], 400_000);
    }
}

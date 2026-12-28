//! Metadata lagu Spotify dan pencarian audionya di YouTube.
use crate::fsutil::clean_title;
use crate::http::Http;
use crate::model::JobError;
use crate::proc;
use regex::Regex;
use serde_json::Value;
use std::collections::HashMap;
use std::path::Path;
use std::sync::{LazyLock, Mutex};
use std::time::{Duration, Instant};

const LOG: &str = "spotify";
const CACHE_TTL: Duration = Duration::from_secs(600);

#[derive(Debug, Clone, Default)]
pub struct Track {
    pub canonical_url: String,
    pub title: String,
    pub artists: Vec<String>,
    pub duration_ms: u64,
    pub release_year: Option<String>,
    pub cover_url: Option<String>,
    pub is_episode: bool,
}

impl Track {
    pub fn display_name(&self) -> String {
        if self.artists.is_empty() { self.title.clone() } else { format!("{} - {}", self.artists.join(", "), self.title) }
    }
    pub fn file_name(&self) -> String {
        format!("{}.mp3", clean_title(&self.display_name()))
    }
    fn query(&self) -> String {
        match (self.is_episode, self.artists.first()) {
            (true, Some(a)) => format!("{a} {} podcast", self.title),
            (true, None) => format!("{} podcast", self.title),
            (false, Some(_)) => {
                let artists: Vec<_> = self.artists.iter().take(2).map(String::as_str).collect();
                format!("{} - {} official audio", artists.join(" "), self.title)
            }
            (false, None) => format!("{} audio", self.title),
        }
    }
}

#[derive(Debug, Clone)]
pub enum Resolved {
    Track(Track),
    /// Playlist, album, dan sejenisnya belum didukung.
    Collection { name: Option<String>, reason: String },
}

/// Jenis dan ID dari URL Spotify, mis. ("track", "4cOd...").
pub fn parse_path(url: &str) -> Option<(String, String)> {
    static RE: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(r"(?i)^/(?:intl-[a-z]{2}(?:-[a-z]{2})?/)?(?:embed/)?(track|episode|album|playlist|artist|show)/([a-z0-9]+)").unwrap()
    });
    let u = url::Url::parse(url.trim()).ok()?;
    let m = RE.captures(u.path())?;
    Some((m[1].to_ascii_lowercase(), m[2].to_owned()))
}

pub fn format_duration(ms: u64) -> String {
    let sec = (ms + 500) / 1000;
    if ms == 0 { String::new() } else { format!("{}:{:02}", sec / 60, sec % 60) }
}

async fn embed_entity(http: &Http, kind: &str, id: &str) -> Option<Value> {
    let url = format!("https://open.spotify.com/embed/{kind}/{id}");
    let html = http.get(&url, Duration::from_secs(9)).await.ok()?.text().await.ok()?;
    let start = html.find("<script id=\"__NEXT_DATA__\" type=\"application/json\">")?;
    let json = html[start..].split_once('>')?.1.split_once("</script>")?.0;
    let mut data: Value = serde_json::from_str(json).ok()?;
    data.pointer_mut("/props/pageProps/state/data/entity").map(Value::take).filter(|e| !e.is_null())
}

fn text(v: &Value) -> Option<String> {
    v.as_str().map(str::trim).filter(|s| !s.is_empty()).map(str::to_owned)
}

pub async fn resolve(http: &Http, raw: &str) -> Result<Resolved, JobError> {
    static CACHE: LazyLock<Mutex<HashMap<String, (Instant, Resolved)>>> = LazyLock::new(Mutex::default);

    let mut url = raw.trim().to_owned();
    if matches!(crate::media::site_domain(&url), Some("spotify.link" | "spoti.fi")) {
        match http.get(&url, Duration::from_secs(8)).await {
            Ok(r) => url = r.url().to_string(),
            Err(e) => crate::warning!(LOG, "Gagal memperluas short link Spotify: {e}"),
        }
    }
    let (kind, id) = parse_path(&url).ok_or_else(|| {
        JobError::fatal("Link Spotify tidak dikenali. Gunakan link lagu (open.spotify.com/track/...) atau episode (open.spotify.com/episode/...).")
    })?;
    let key = format!("{kind}:{id}");
    if let Some((at, value)) = CACHE.lock().unwrap().get(&key) {
        if at.elapsed() < CACHE_TTL {
            return Ok(value.clone());
        }
    }

    let entity = embed_entity(http, &kind, &id).await.unwrap_or_default();
    let title = text(&entity["title"]).or_else(|| text(&entity["name"]));
    let resolved = if kind == "track" || kind == "episode" {
        let mut t = Track {
            canonical_url: format!("https://open.spotify.com/{kind}/{id}"),
            title: title.unwrap_or_default(),
            is_episode: kind == "episode",
            duration_ms: entity["duration"].as_f64().unwrap_or(0.0) as u64,
            release_year: entity["releaseDate"]["isoString"].as_str().and_then(|s| s.get(..4)).map(str::to_owned),
            cover_url: text(&entity["visualIdentity"]["image"][0]["url"]).or_else(|| text(&entity["coverArt"]["sources"][0]["url"])),
            artists: match entity["artists"].as_array() {
                Some(list) => list.iter().filter_map(|a| text(&a["name"])).collect(),
                None => text(&entity["subtitle"]).into_iter().collect(),
            },
        };
        if t.title.is_empty() {
            let oembed: Value = match http.get(&format!("https://open.spotify.com/oembed?url={}", t.canonical_url), Duration::from_secs(7)).await {
                Ok(r) => r.json().await.unwrap_or_default(),
                Err(_) => Value::Null,
            };
            t.title = text(&oembed["title"])
                .ok_or_else(|| JobError::fatal("Tidak dapat membaca metadata lagu dari link Spotify ini. Pastikan link publik dan valid."))?;
            t.cover_url = t.cover_url.or_else(|| text(&oembed["thumbnail_url"]));
        }
        Resolved::Track(t)
    } else {
        let shown = title.as_ref().map(|n| format!(" (\"{n}\")")).unwrap_or_default();
        Resolved::Collection {
            reason: format!("Link {kind} Spotify{shown} belum didukung untuk unduhan massal. Salin link lagu (track) atau episode tunggalnya."),
            name: title,
        }
    };
    CACHE.lock().unwrap().insert(key, (Instant::now(), resolved.clone()));
    Ok(resolved)
}

#[derive(Debug, Clone)]
struct Candidate {
    id: String,
    title: String,
    seconds: f64,
}

/// Nilai kecocokan berdasarkan durasi dan judul, supaya tidak memilih cover, klip berintro panjang,
/// atau versi satu jam.
fn score(c: &Candidate, track: &Track) -> f64 {
    const PENALTY: &[&str] = &[
        "live", "remix", "cover", "sped up", "slowed", "nightcore", "8d", "karaoke", "instrumental", "mashup", "reaction",
        "tutorial", "guitar", "piano cover", "1 hour", "10 hours",
    ];
    let title = c.title.to_lowercase();
    let wanted = track.title.to_lowercase();
    let artist = track.artists.first().map(|a| a.to_lowercase()).unwrap_or_default();
    let has = |s: &str| title.contains(s);
    let mut n = 0.0;
    if track.duration_ms > 0 && c.seconds > 0.0 {
        n += match (c.seconds - (track.duration_ms as f64 / 1000.0).round()).abs() {
            d if d <= 5.0 => 60.0,
            d if d <= 15.0 => 45.0,
            d if d <= 30.0 => 25.0,
            d if d <= 60.0 => 5.0,
            d => -(d * 0.5).min(120.0),
        };
    }
    n += if has("official audio") {
        28.0
    } else if has("provided to youtube") || has("topic") {
        24.0
    } else if has("audio") {
        14.0
    } else if has("lyrics") {
        10.0
    } else {
        0.0
    };
    if has("official video") || has("music video") {
        n -= 8.0;
    }
    if !wanted.is_empty() && has(&wanted) {
        n += 20.0;
    }
    if !artist.is_empty() && has(&artist) {
        n += 15.0;
    }
    n - 35.0 * PENALTY.iter().filter(|k| has(k) && !wanted.contains(**k)).count() as f64
}

fn pick_best(list: Vec<Candidate>, track: &Track) -> Option<Candidate> {
    let mut best: Option<(f64, Candidate)> = None;
    for c in list {
        let s = score(&c, track);
        if best.as_ref().is_none_or(|(b, _)| s > *b) {
            best = Some((s, c));
        }
    }
    best.map(|(_, c)| c)
}

pub async fn find_on_youtube(mut ytdlp: tokio::process::Command, track: &Track) -> String {
    let query = track.query();
    ytdlp.args(["--flat-playlist", "--no-warnings", "--print", "%(id)s;;;%(title)s;;;%(duration)s"]).arg(format!("ytsearch5:{query}"));
    let list = match proc::output(&mut ytdlp, Duration::from_secs(15)).await {
        Ok(out) => out.stdout.lines().filter_map(parse_candidate).collect(),
        Err(e) => {
            crate::warning!(LOG, "Pencarian kandidat YouTube gagal: {e}");
            Vec::new()
        }
    };
    match pick_best(list, track) {
        Some(c) => {
            crate::info!(LOG, "Spotify \"{}\" cocok ke YouTube: {} ({})", track.display_name(), c.id, c.title);
            format!("https://www.youtube.com/watch?v={}", c.id)
        }
        None => format!("ytsearch1:{query}"),
    }
}

fn parse_candidate(line: &str) -> Option<Candidate> {
    let mut p = line.trim().split(";;;");
    let id = p.next().filter(|id| !id.is_empty() && *id != "NA")?.to_owned();
    Some(Candidate { id, title: p.next().unwrap_or("").into(), seconds: p.next().and_then(|s| s.parse().ok()).unwrap_or(0.0) })
}

/// Sematkan judul, artis, dan sampul ke MP3. Jika gagal, file aslinya dibiarkan.
pub async fn tag_mp3(http: &Http, ffmpeg: &Path, mp3: &Path, track: &Track) {
    let dir = mp3.parent().unwrap_or(Path::new("."));
    let id = uuid::Uuid::new_v4();
    let tmp = dir.join(format!(".downnux-tag-{id}.mp3"));
    let cover = dir.join(format!(".downnux-cover-{id}.jpg"));
    let mut has_cover = false;
    if let Some(url) = &track.cover_url {
        if let Ok(res) = http.get(url, Duration::from_secs(5)).await {
            if let Ok(bytes) = res.bytes().await {
                has_cover = !bytes.is_empty() && bytes.len() < 5 << 20 && std::fs::write(&cover, &bytes).is_ok();
            }
        }
    }
    let mut cmd = proc::command(ffmpeg);
    cmd.arg("-y").arg("-i").arg(mp3);
    if has_cover {
        cmd.arg("-i").arg(&cover);
        cmd.args(["-map", "0:a", "-map", "1:v", "-c:a", "copy", "-c:v", "copy", "-disposition:v:0", "attached_pic"]);
    } else {
        cmd.args(["-c", "copy"]);
    }
    cmd.args(["-id3v2_version", "3", "-metadata", &format!("title={}", track.title)]);
    if !track.artists.is_empty() {
        cmd.args(["-metadata", &format!("artist={}", track.artists.join(", "))]);
    }
    if let Some(y) = &track.release_year {
        cmd.args(["-metadata", &format!("date={y}")]);
    }
    cmd.args(["-metadata", &format!("comment=Matched via Spotify ({})", track.canonical_url)]).arg(&tmp);
    let done = proc::output(&mut cmd, Duration::from_secs(20)).await.is_ok_and(|o| o.ok);
    if !(done && std::fs::metadata(&tmp).is_ok_and(|m| m.len() > 0) && std::fs::rename(&tmp, mp3).is_ok()) {
        crate::warning!(LOG, "Gagal menyematkan metadata, mempertahankan MP3 asli");
    }
    crate::fsutil::unlink_quiet(&tmp);
    crate::fsutil::unlink_quiet(&cover);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_links_and_durations() {
        let id = "4cOdK2wGLETKBW3PvgPWqT";
        for u in ["track/", "intl-id/track/", "embed/track/"] {
            assert_eq!(parse_path(&format!("https://open.spotify.com/{u}{id}?si=1")), Some(("track".into(), id.into())));
        }
        assert_eq!(parse_path("https://open.spotify.com/search/test"), None);
        assert_eq!([213_573, 65_000, 0].map(format_duration), ["3:34", "1:05", ""]);
    }

    #[test]
    fn prefers_official_audio() {
        let c = |id: &str, title: &str, seconds| Candidate { id: id.into(), title: title.into(), seconds };
        let list = vec![
            c("vid1", "The Weeknd - Blinding Lights (Official Video)", 263.0),
            c("loop", "The Weeknd - Blinding Lights (1 Hour Loop)", 3600.0),
            c("cov1", "Blinding Lights Piano Cover", 201.0),
            c("aud1", "The Weeknd - Blinding Lights (Official Audio)", 204.0),
        ];
        let t = Track { title: "Blinding Lights".into(), artists: vec!["The Weeknd".into()], duration_ms: 200_040, ..Default::default() };
        assert_eq!(pick_best(list, &t).unwrap().id, "aud1");
    }
}

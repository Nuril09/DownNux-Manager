//! Situs yang ditangani yt-dlp. Subdomain ikut cocok; nama yang sekadar mirip tidak.
use url::Url;

const AUDIO_HOSTS: &[&str] = &["spotify.com", "spotify.link", "spoti.fi", "soundcloud.com", "bandcamp.com"];
const VIDEO_HOSTS: &[&str] = &[
    "youtube.com",
    "youtu.be",
    "tiktok.com",
    "vimeo.com",
    "twitter.com",
    "x.com",
    "instagram.com",
    "twitch.tv",
    "dailymotion.com",
    "reddit.com",
    "facebook.com",
    "kick.com",
];

pub fn http_url(url: &str) -> Option<Url> {
    Url::parse(url.trim()).ok().filter(|u| matches!(u.scheme(), "http" | "https"))
}

fn match_host(url: &str, hosts: &[&'static str]) -> Option<&'static str> {
    let u = http_url(url)?;
    let host = u.host_str()?;
    hosts.iter().copied().find(|h| host.strip_suffix(h).is_some_and(|rest| rest.is_empty() || rest.ends_with('.')))
}

/// Domain utama situs media, mis. "youtube.com" untuk m.youtube.com.
pub fn site_domain(url: &str) -> Option<&'static str> {
    match_host(url, AUDIO_HOSTS).or_else(|| match_host(url, VIDEO_HOSTS))
}

pub fn is_audio_only_site(url: &str) -> bool {
    match_host(url, AUDIO_HOSTS).is_some()
}

pub fn is_youtube(url: &str) -> bool {
    url.starts_with("ytsearch") || site_domain(url).is_some_and(|d| d.starts_with("youtu"))
}

pub fn is_kick(url: &str) -> bool {
    site_domain(url) == Some("kick.com")
}

pub fn is_spotify(url: &str) -> bool {
    matches!(site_domain(url), Some("spotify.com" | "spotify.link" | "spoti.fi"))
}

/// Situs media atau playlist HLS/DASH, yang harus dirakit yt-dlp.
pub fn is_media_url(url: &str) -> bool {
    let manifest = http_url(url).is_some_and(|u| {
        let p = u.path().to_ascii_lowercase();
        p.ends_with(".m3u8") || p.ends_with(".mpd")
    });
    manifest || site_domain(url).is_some()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn matches_real_domains_only() {
        for u in ["https://x.com/a/status/1", "https://m.facebook.com/v", "https://kick.com/a/videos/1", "https://artist.bandcamp.com/t"] {
            assert!(is_media_url(u), "{u}");
        }
        for u in [
            "https://www.dropbox.com/s/a/file.zip?dl=1",
            "https://sidekick.com/file.zip",
            "https://x.com.evil.example/a",
            "https://example.com/x.com/file.zip",
            "https://example.com/file.zip?ref=a.m3u8",
            "magnet:?xt=x.com",
        ] {
            assert!(!is_media_url(u), "{u}");
        }
        assert!(is_media_url("https://cdn.example.com/live/master.m3u8?token=1"));
        assert!(is_kick("https://www.kick.com/xqc") && !is_kick("https://kick.com.evil.example/x"));
        assert!(is_spotify("https://open.spotify.com/track/1") && !is_spotify("ftp://open.spotify.com/track/1"));
    }
}

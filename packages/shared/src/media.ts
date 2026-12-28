/** Situs yang ditangani yt-dlp. Subdomain ikut cocok; nama yang sekadar mirip tidak. */
const AUDIO_HOSTS = ["spotify.com", "spotify.link", "spoti.fi", "soundcloud.com", "bandcamp.com"];
const VIDEO_HOSTS = [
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

function parseHttpUrl(url: string): URL | null {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

function matchHost(url: string, hosts: string[]): string | null {
  const host = parseHttpUrl(url)?.hostname.toLowerCase();
  return (host && hosts.find((h) => host === h || host.endsWith(`.${h}`))) || null;
}

/** Domain utama situs media, mis. "youtube.com" untuk m.youtube.com. */
export function mediaSiteDomain(url: string): string | null {
  return matchHost(url, AUDIO_HOSTS) ?? matchHost(url, VIDEO_HOSTS);
}

export function isAudioOnlySite(url: string): boolean {
  return matchHost(url, AUDIO_HOSTS) !== null;
}

export function isMediaSite(url: string): boolean {
  return mediaSiteDomain(url) !== null;
}

/** Playlist HLS/DASH: isinya daftar segmen, jadi harus dirakit yt-dlp, bukan diunduh mentah. */
export function isStreamManifest(url: string): boolean {
  return /\.(m3u8|mpd)$/i.test(parseHttpUrl(url)?.pathname ?? "");
}

/** URL yang selalu ditangani yt-dlp. */
export function isMediaUrl(url: string): boolean {
  return isMediaSite(url) || isStreamManifest(url);
}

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
];

function hostMatches(url: string, hosts: string[]): boolean {
  let host: string;
  try {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    host = u.hostname.toLowerCase();
  } catch {
    return false;
  }
  return hosts.some((h) => host === h || host.endsWith(`.${h}`));
}

export function isAudioOnlySite(url: string): boolean {
  return hostMatches(url, AUDIO_HOSTS);
}

export function isMediaSite(url: string): boolean {
  return isAudioOnlySite(url) || hostMatches(url, VIDEO_HOSTS);
}

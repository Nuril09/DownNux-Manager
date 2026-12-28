import fs from "node:fs";
import path from "node:path";

/** Bersihkan nama file dari input luar (browser/URL) supaya tidak bisa keluar folder. */
export function sanitizeFilename(name: string): string {
  let n = name.replace(/[\u0000-\u001f/\\]/g, "_").trim();
  if (process.platform === "win32") n = n.replace(/[<>:"|?*]/g, "_").replace(/[. ]+$/, "");
  if (n === "." || n === "..") n = "";
  n = n.replace(/^\.+/, (m) => (m.length === n.length ? "" : m));
  // Batasi 255 byte (bukan karakter) untuk ext4.
  while (Buffer.byteLength(n, "utf8") > 255) n = n.slice(0, -1);
  return n;
}

/** Pendekkan nama tanpa ekstensi supaya masih muat akhiran sementara yt-dlp (.f137.mp4.part-Frag12). */
export function shortenStem(name: string, maxBytes = 200): string {
  const ext = path.extname(name).slice(0, 10);
  const chars = [...name.slice(0, name.length - path.extname(name).length)];
  while (Buffer.byteLength(chars.join(""), "utf8") > maxBytes) chars.pop();
  return chars.join("").trimEnd() + ext;
}

/** Tambahkan " (2)", " (3)", ... sampai nama belum dipakai file atau unduhan lain. */
export function uniqueName(dir: string, name: string, isTaken: (name: string) => boolean = () => false): string {
  const ext = path.extname(name);
  const stem = name.slice(0, name.length - ext.length);
  let candidate = name;
  for (let i = 2; fs.existsSync(path.join(dir, candidate)) || isTaken(candidate); i++) {
    candidate = `${stem} (${i})${ext}`;
  }
  return candidate;
}

/** Penanda sumber audio sebelum diubah ke MP3, supaya tidak menimpa atau menghapus video bernama sama. */
export const AUDIO_SOURCE_TAG = ".downnux-audio";

/** Hapus file sementara yt-dlp untuk satu unduhan: .part, .ytdl, dan trek terpisah (.f137.mp4). */
export function deleteYtDlpPartials(dir: string, filename: string): void {
  const stem = path.basename(filename, path.extname(filename));
  if (!stem) return;
  let entries: string[] = [];
  try {
    entries = fs.readdirSync(dir);
  } catch {
    return;
  }
  for (const e of entries) {
    if (!e.startsWith(`${stem}.`)) continue;
    const rest = e.slice(stem.length);
    if (rest.startsWith(`${AUDIO_SOURCE_TAG}.`)) {
      unlinkQuiet(path.join(dir, e));
      continue;
    }
    if (/^(\.f[\w-]+)?\.\w+(\.part(-Frag\d+(\.part)?)?|\.ytdl)$|^\.f\d[\w-]*\.\w+$|^\.temp\.\w+$/.test(rest)) {
      unlinkQuiet(path.join(dir, e));
    }
  }
}

/** Validasi folder tujuan: harus absolut, lalu dibuat jika belum ada. */
export function resolveTargetDir(dir: string): string {
  if (!path.isAbsolute(dir) || dir.includes("\0")) {
    throw new Error(`Folder tujuan harus path absolut: ${dir}`);
  }
  const resolved = path.resolve(dir);
  fs.mkdirSync(resolved, { recursive: true });
  return resolved;
}

/** Path file di dalam dir, dengan jaminan tidak keluar dari dir. */
export function safeJoin(dir: string, filename: string): string | null {
  if (!filename) return null;
  const p = path.resolve(dir, filename);
  if (path.dirname(p) !== path.resolve(dir)) return null;
  return p;
}

export function unlinkQuiet(p: string): void {
  try {
    fs.unlinkSync(p);
  } catch {
    // abaikan
  }
}


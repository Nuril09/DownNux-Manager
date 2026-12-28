import type { Method } from "@downnux/shared";
import { CHROME_EXTENSION_ID, EXTENSION_METHODS } from "@downnux/shared";

/**
 * Siapa yang boleh memanggil API lokal.
 *
 * Browser selalu mengirim header Origin pada POST lintas situs dan pada WebSocket, jadi
 * situs web asing selalu bisa dikenali. Klien tanpa Origin (CLI, skrip) adalah program
 * lokal milik pengguna.
 */
export type Access = "full" | "extension" | "denied";

const GUI_ORIGINS = new Set([
  "tauri://localhost", // Tauri di macOS/Linux
  "http://tauri.localhost", // Tauri di Windows
  "https://tauri.localhost",
  "http://localhost:1420", // serve-gui.mjs dan `vite dev`
  "http://127.0.0.1:1420",
]);

export function classifyOrigin(origin: string | undefined): Access {
  if (origin === undefined) return "full";
  if (GUI_ORIGINS.has(origin)) return "full";
  if (origin === `chrome-extension://${CHROME_EXTENSION_ID}`) return "extension";
  // Firefox memberi UUID acak per instalasi, jadi ID-nya tidak bisa dikunci.
  if (/^moz-extension:\/\/[0-9a-f-]+$/i.test(origin)) return "extension";
  return "denied";
}

/** Tolak nama host selain loopback (mencegah DNS rebinding). */
export function isLoopbackHost(host: string | undefined): boolean {
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host ?? "");
}

/** Alasan penolakan, atau null jika panggilan diizinkan. */
export function denyReason(access: Access, method: Method, params: unknown): string | null {
  if (access === "full") return null;
  if (access === "denied" || !EXTENSION_METHODS.includes(method)) return `Method tidak diizinkan: ${method}`;
  if (method === "task.add" && params && typeof params === "object" && "dir" in params) {
    return "Ekstensi tidak boleh menentukan folder tujuan";
  }
  return null;
}

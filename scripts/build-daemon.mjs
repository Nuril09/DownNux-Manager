/** Bangun downnuxd versi rilis dan letakkan di src-tauri/bin, tempat installer mengambilnya. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const tauri = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src-tauri");
const exe = process.platform === "win32" ? "downnuxd.exe" : "downnuxd";

execFileSync("cargo", ["build", "--release", "-p", "downnux-daemon"], { cwd: tauri, stdio: "inherit" });
const target = path.join(tauri, "bin", exe);
fs.mkdirSync(path.dirname(target), { recursive: true });
// Hapus dulu: di Linux program yang sedang berjalan tidak bisa ditimpa, tapi boleh diganti.
fs.rmSync(target, { force: true });
fs.copyFileSync(path.join(tauri, "target/release", exe), target);
fs.chmodSync(target, 0o755);
console.log(`Daemon siap: ${target}`);

/**
 * Memori daemon saat diam dan setelah menampung banyak unduhan.
 *   node scripts/measure-mem.mjs [program argumen...]   (bawaan: src-tauri/bin/downnuxd)
 */
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const exe = process.platform === "win32" ? "downnuxd.exe" : "downnuxd";
const [cmd, ...args] = process.argv.length > 2 ? process.argv.slice(2) : [path.join(root, "src-tauri/bin", exe)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** [memori fisik, memori privat] dalam MB. */
function memory(pid) {
  if (process.platform === "win32") {
    const ps = `$p = Get-Process -Id ${pid}; "$($p.WorkingSet64) $($p.PrivateMemorySize64)"`;
    return execFileSync("powershell", ["-NoProfile", "-Command", ps], { encoding: "utf8" }).trim().split(" ").map((n) => n / 2 ** 20);
  }
  const kb = Number(execFileSync("ps", ["-o", "rss=", "-p", String(pid)], { encoding: "utf8" }));
  return [kb / 1024, NaN];
}

const home = fs.mkdtempSync(path.join(os.tmpdir(), "downnux-mem-"));
const port = await new Promise((resolve) => {
  const s = net.createServer().listen(0, "127.0.0.1", () => {
    const { port } = s.address();
    s.close(() => resolve(port));
  });
});
const daemon = spawn(cmd, args, { env: { ...process.env, UNDUH_HOME: home, DOWNNUX_PORT: String(port) }, stdio: "ignore", windowsHide: true });
const call = async (method, params = {}) => {
  const res = await fetch(`http://127.0.0.1:${port}/api/rpc`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ method, params }),
  });
  return (await res.json()).result;
};
const show = (label) => {
  const [rss, priv] = memory(daemon.pid);
  console.log(`${label.padEnd(24)} ${rss.toFixed(1).padStart(7)} MB fisik ${priv.toFixed(1).padStart(7)} MB privat`);
};

for (let i = 0; !(await call("ping").catch(() => null)); i++) {
  if (i > 100) throw new Error("Daemon tidak start");
  await sleep(100);
}
await call("settings.update", { notifyOnStart: false });
await sleep(5000);
show("Diam");
for (let i = 0; i < 500; i++) await call("task.add", { url: `http://127.0.0.1:9/${i}.bin`, dir: home, start: false });
for (let i = 0; i < 50; i++) await call("task.list");
await sleep(5000);
show("Setelah 500 unduhan");
await call("daemon.shutdown");
await Promise.race([new Promise((r) => daemon.once("exit", r)), sleep(8000)]);
daemon.kill("SIGKILL");
fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 });

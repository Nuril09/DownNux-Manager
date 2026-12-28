/** Menjalankan downnuxd asli di folder sementara dan memanggilnya lewat HTTP seperti GUI. */
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Task, TaskStatus } from "../packages/shared/src/index.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const exe = process.platform === "win32" ? "downnuxd.exe" : "downnuxd";
/** Bangun dulu dengan `pnpm daemon:build:dev`, atau tunjuk program lain lewat DOWNNUXD. */
export const daemonBin = process.env.DOWNNUXD ?? path.join(root, "src-tauri/target/debug", exe);

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "downnux-test-"));
export const sha256 = (p: string) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
export const finished = (t: Task) => ["completed", "failed", "canceled"].includes(t.status);

export class Daemon {
  home = tmp();
  dl = path.join(this.home, "dl");
  port = 0;
  log = "";
  proc: ChildProcess | null = null;

  env(): NodeJS.ProcessEnv {
    const { DOWNNUX_PORT: _, ...env } = process.env;
    return { ...env, UNDUH_HOME: this.home, UNDUH_LOG_LEVEL: "debug" };
  }

  async start(settings: object = {}): Promise<this> {
    fs.mkdirSync(this.dl, { recursive: true });
    const portFile = path.join(this.home, "run", "port");
    fs.rmSync(portFile, { force: true });
    const proc = spawn(daemonBin, { env: this.env(), stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
    proc.stderr!.on("data", (d) => (this.log += d));
    this.proc = proc;
    const deadline = Date.now() + 15_000;
    while (!fs.existsSync(portFile) || !fs.readFileSync(portFile, "utf8")) {
      if (proc.exitCode !== null || Date.now() > deadline) throw new Error("Daemon tidak start:\n" + this.log);
      await sleep(30);
    }
    this.port = Number(fs.readFileSync(portFile, "utf8"));
    await this.call("settings.update", { notifyOnStart: false, notifyOnComplete: false, ...settings });
    return this;
  }

  async call(method: string, params: object = {}): Promise<any> {
    const res = await fetch(`http://127.0.0.1:${this.port}/api/rpc`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method, params }),
    });
    const json = (await res.json()) as { result?: unknown; error?: { code: string; message: string } };
    if (json.error) throw Object.assign(new Error(json.error.message), { code: json.error.code });
    return json.result;
  }

  add(url: string, extra: object = {}): Promise<Task> {
    return this.call("task.add", { url, dir: this.dl, ...extra });
  }

  file(name: string): string {
    return path.join(this.dl, name);
  }

  async until(id: string, ok: (t: Task) => boolean, ms = 60_000): Promise<Task> {
    const deadline = Date.now() + ms;
    for (;;) {
      const t: Task = await this.call("task.get", { id });
      if (ok(t)) return t;
      if (Date.now() > deadline) throw new Error(`Waktu habis: ${JSON.stringify(t)}\n${this.log.slice(-3000)}`);
      await sleep(100);
    }
  }

  async finish(id: string, status: TaskStatus = "completed", ms?: number): Promise<Task> {
    const t = await this.until(id, finished, ms);
    assert.equal(t.status, status, JSON.stringify(t.error));
    return t;
  }

  async kill(): Promise<void> {
    const p = this.proc;
    if (!p || p.exitCode !== null || p.signalCode !== null) return;
    const exited = new Promise((r) => p.once("exit", r));
    p.kill("SIGKILL");
    await exited;
  }

  /** Berhenti dengan rapi seperti saat pengguna memilih Keluar. */
  async stop(): Promise<void> {
    const p = this.proc;
    if (p && p.exitCode === null && p.signalCode === null) {
      const exited = new Promise((r) => p.once("exit", r));
      await this.call("daemon.shutdown").catch(() => {});
      await Promise.race([exited, sleep(8000)]);
      await this.kill();
    }
    await sleep(100);
    fs.rmSync(this.home, { recursive: true, force: true, maxRetries: 5 });
  }
}

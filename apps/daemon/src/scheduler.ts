import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { ScheduleConfig, type ScheduleConfigPatch, type TaskStatus } from "@downnux/shared";
import { logger } from "./log.ts";
import type { DownloadManager } from "./manager.ts";

const log = logger("scheduler");

export class SchedulerStore {
  private current: ScheduleConfig;
  private readonly file: string;

  constructor(configDir: string) {
    this.file = path.join(configDir, "scheduler.json");
    this.current = this.load();
  }

  get(): ScheduleConfig {
    return this.current;
  }

  update(patch: ScheduleConfigPatch): ScheduleConfig {
    const next = ScheduleConfig.parse({ ...this.current, ...patch });
    this.current = next;
    this.save();
    return next;
  }

  private load(): ScheduleConfig {
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, "utf8"));
      return ScheduleConfig.parse(raw);
    } catch {
      return ScheduleConfig.parse({});
    }
  }

  private save(): void {
    fs.mkdirSync(path.dirname(this.file), { recursive: true, mode: 0o700 });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.current, null, 2) + "\n", { mode: 0o600 });
    fs.renameSync(tmp, this.file);
  }
}

/** Apakah `now` berada di dalam jam jadwal. Rentang boleh melewati tengah malam. */
export function isInWindow(cfg: ScheduleConfig, now: Date): boolean {
  const minutes = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const current = now.getHours() * 60 + now.getMinutes();
  const today = cfg.daysOfWeek.includes(now.getDay());
  const start = minutes(cfg.startTime);
  if (!cfg.stopTime) return today && current >= start;
  const stop = minutes(cfg.stopTime);
  if (start <= stop) return today && current >= start && current < stop;
  // Lewat tengah malam, mis. 23:00-06:00: bagian dini hari milik jadwal hari sebelumnya.
  const yesterday = cfg.daysOfWeek.includes((now.getDay() + 6) % 7);
  return (today && current >= start) || (yesterday && current < stop);
}

const RUNNING = new Set<TaskStatus>(["queued", "downloading", "retrying", "merging"]);

export class SchedulerEngine {
  private timer: NodeJS.Timeout | null = null;
  private inWindow = false;
  /** Ada unduhan yang berjalan pada jadwal ini. Tanpa ini aksi pasca-selesai tidak boleh jalan. */
  private sawWork = false;
  /** Dijalankan oleh scheduler, jadi dijeda lagi saat jam jadwal berakhir. */
  private started = new Set<string>();
  /** Dijeda pengguna selama jadwal berjalan, jadi tidak dilanjutkan sampai jadwal berikutnya. */
  private held = new Set<string>();

  constructor(
    private readonly store: Pick<SchedulerStore, "get">,
    private readonly manager: Pick<DownloadManager, "list" | "pause" | "resume">,
    private readonly runFinishAction?: (action: ScheduleConfig["onFinishAction"]) => void,
  ) {
    this.start();
  }

  start(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => void this.tick(), 15000);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async runNow(): Promise<{ ok: boolean }> {
    this.held.clear();
    await this.processQueue();
    return { ok: true };
  }

  onUserPause(ids: string[]): void {
    for (const id of ids) {
      this.started.delete(id);
      if (this.inWindow) this.held.add(id);
    }
  }

  onUserResume(ids: string[]): void {
    for (const id of ids) {
      this.held.delete(id);
      this.started.delete(id);
    }
  }

  async tick(now = new Date()): Promise<void> {
    const cfg = this.store.get();
    if (cfg.enabled && isInWindow(cfg, now)) {
      this.inWindow = true;
      await this.processQueue();
      return;
    }
    const toPause = cfg.enabled && this.inWindow ? [...this.started] : [];
    this.inWindow = false;
    this.sawWork = false;
    this.started.clear();
    this.held.clear();
    if (toPause.length > 0) await this.pauseRunning(toPause);
  }

  private async pauseRunning(ids: string[]): Promise<void> {
    const running = new Set(this.manager.list().filter((t) => RUNNING.has(t.status)).map((t) => t.id));
    for (const id of ids) {
      if (!running.has(id)) continue;
      try {
        await this.manager.pause(id);
        log.info(`Jam jadwal berakhir, menjeda ${id}`);
      } catch (err) {
        log.warn(`Scheduler gagal menjeda ${id}:`, err);
      }
    }
  }

  private async processQueue(): Promise<void> {
    const cfg = this.store.get();
    const tasks = this.manager.list();
    const running = tasks.filter((t) => RUNNING.has(t.status)).length;
    const waiting = tasks.filter((t) => t.status === "paused" && !this.held.has(t.id));

    if (running > 0 || waiting.length > 0) {
      this.sawWork = true;
      for (const task of waiting.slice(0, Math.max(0, cfg.maxSimultaneous - running))) {
        log.info(`Scheduler mengaktifkan unduhan: ${task.filename || task.url}`);
        try {
          this.manager.resume(task.id);
          this.started.add(task.id);
        } catch (err) {
          log.warn(`Scheduler gagal melanjutkan ${task.id}:`, err);
        }
      }
      return;
    }

    if (this.sawWork) {
      this.sawWork = false;
      if (this.runFinishAction) this.runFinishAction(cfg.onFinishAction);
      else await this.handleOnFinish(cfg.onFinishAction);
    }
  }

  private async handleOnFinish(action: "none" | "quit" | "sleep" | "shutdown"): Promise<void> {
    if (action === "none") return;
    log.info(`Semua antrean unduhan selesai. Menjalankan aksi pasca-selesai: ${action}`);
    let bin = "";
    let args: string[] = [];
    if (process.platform === "win32") {
      if (action === "sleep") {
        bin = "rundll32.exe";
        args = ["powrprof.dll,SetSuspendState", "0,1,0"];
      } else if (action === "shutdown") {
        bin = "shutdown.exe";
        args = ["/s", "/t", "10"];
      }
    } else if (process.platform === "darwin") {
      if (action === "sleep") {
        bin = "pmset";
        args = ["sleepnow"];
      } else if (action === "shutdown") {
        bin = "osascript";
        args = ["-e", 'tell app "System Events" to shut down'];
      }
    } else {
      if (action === "sleep") {
        bin = "systemctl";
        args = ["suspend"];
      } else if (action === "shutdown") {
        bin = "systemctl";
        args = ["poweroff"];
      }
    }
    if (bin) {
      const child = spawn(bin, args, { stdio: "ignore", detached: true, windowsHide: true });
      child.on("error", (err) => log.warn(`Gagal menjalankan ${action}:`, err.message));
      child.unref();
    }
  }
}


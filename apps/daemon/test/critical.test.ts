/** Regresi untuk akses API lokal, scheduler, repair, batas koneksi, dan routing situs media. */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { EventEmitter, once } from "node:events";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { WebSocket } from "ws";
import {
  CHROME_EXTENSION_ID,
  LIMITS,
  ScheduleConfig,
  SettingsPatch,
  isMediaSite,
  type Task,
} from "@downnux/shared";
import { TaskStore } from "../src/db.ts";
import type { DownloadEngine, EngineEvents, JobStatus } from "../src/engine/types.ts";
import { DownloadManager } from "../src/manager.ts";
import { SchedulerEngine, isInWindow } from "../src/scheduler.ts";
import { IpcServer } from "../src/server.ts";
import { SettingsStore } from "../src/settings.ts";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "downnux-crit-"));

describe("akses API lokal", () => {
  const EXT = `chrome-extension://${CHROME_EXTENSION_ID}`;
  const calls: string[] = [];
  let server: IpcServer;
  let port: number;

  before(async () => {
    server = new IpcServer(path.join(tmp(), "d.sock"), (m) => (calls.push(m), { ok: true }), undefined, 0);
    await server.listen();
    port = server.boundHttpPort()!;
  });
  after(() => server.close());

  function send(headers: http.OutgoingHttpHeaders, body: unknown, method = "POST") {
    return new Promise<{ status: number; acao?: string }>((resolve, reject) => {
      const req = http.request({ host: "127.0.0.1", port, path: "/api/rpc", method, headers }, (res) => {
        res.resume();
        res.on("end", () => resolve({ status: res.statusCode!, acao: res.headers["access-control-allow-origin"] }));
      });
      req.on("error", reject);
      req.end(method === "POST" ? JSON.stringify(body) : undefined);
    });
  }
  const json = { "Content-Type": "application/json" };
  const list = { method: "task.list" };
  const update = { method: "settings.update", params: { aria2Path: "C:/evil.exe" } };

  it("menolak situs asing, Origin null, dan ekstensi lain", async () => {
    calls.length = 0;
    for (const Origin of ["https://evil.example", "null", "http://localhost:3000", "chrome-extension://aaaa"]) {
      assert.deepEqual(await send({ ...json, Origin }, list), { status: 403, acao: undefined }, Origin);
      assert.equal((await send({ Origin }, null, "OPTIONS")).status, 403);
    }
    assert.deepEqual(calls, []);
  });

  it("menolak DNS rebinding dan Content-Type selain JSON", async () => {
    assert.equal((await send({ ...json, Host: `evil.example:${port}` }, list)).status, 403);
    assert.equal((await send({ "Content-Type": "text/plain" }, list)).status, 415);
  });

  it("mengizinkan GUI dan klien lokal tanpa Origin", async () => {
    for (const Origin of ["tauri://localhost", "http://tauri.localhost", "http://localhost:1420"]) {
      assert.deepEqual(await send({ ...json, Origin }, update), { status: 200, acao: Origin });
    }
    assert.equal((await send(json, list)).status, 200);
  });

  it("ekstensi hanya boleh method yang diizinkan dan tidak boleh memilih folder", async () => {
    const h = { ...json, Origin: EXT };
    const url = "https://example.com/a.zip";
    assert.equal((await send(h, { method: "task.add", params: { url } })).status, 200);
    assert.equal((await send(h, { method: "task.add", params: { url, dir: "C:/x" } })).status, 403);
    assert.equal((await send(h, update)).status, 403);
    assert.equal((await send(h, { method: "task.openFile", params: { id: "1" } })).status, 403);
  });

  it("WebSocket memakai aturan yang sama", async () => {
    const evil = new WebSocket(`ws://127.0.0.1:${port}`, { origin: "https://evil.example" });
    const [err] = await once(evil, "error");
    assert.match(String(err), /401/);
    const ok = new WebSocket(`ws://127.0.0.1:${port}`, { origin: "http://localhost:1420" });
    await once(ok, "open");
    ok.close();
  });

  it("ID ekstensi cocok dengan key di manifest", () => {
    const m = JSON.parse(fs.readFileSync(new URL("../../extension/manifest.json", import.meta.url), "utf8"));
    const hex = crypto.createHash("sha256").update(Buffer.from(m.key, "base64")).digest("hex").slice(0, 32);
    assert.equal(hex.replace(/./g, (c) => String.fromCharCode(97 + parseInt(c, 16))), CHROME_EXTENSION_ID);
  });
});

describe("scheduler", () => {
  const inside = new Date(2026, 0, 5, 2, 0); // Senin 02:00
  const outside = new Date(2026, 0, 5, 7, 0);

  function setup(tasks: Pick<Task, "id" | "status">[]) {
    const cfg = ScheduleConfig.parse({ enabled: true, onFinishAction: "shutdown" });
    const actions: string[] = [];
    const set = (id: string, status: Task["status"]) => {
      const t = tasks.find((x) => x.id === id)!;
      t.status = status;
      return t as Task;
    };
    const manager = {
      list: () => tasks as Task[],
      resume: (id: string) => set(id, "downloading"),
      pause: async (id: string) => set(id, "paused"),
    };
    const s = new SchedulerEngine({ get: () => cfg }, manager, (a) => void actions.push(a));
    s.stop();
    return { s, actions, set, status: (id: string) => tasks.find((x) => x.id === id)!.status };
  }

  it("tidak menjalankan shutdown jika hanya ada unduhan lama yang selesai", async () => {
    const { s, actions } = setup([{ id: "a", status: "completed" }]);
    await s.tick(inside);
    await s.tick(inside);
    assert.deepEqual(actions, []);
  });

  it("menjalankan aksi tepat sekali setelah antrean benar-benar selesai", async () => {
    const { s, actions, set } = setup([{ id: "a", status: "paused" }]);
    await s.tick(inside);
    assert.deepEqual(actions, []);
    set("a", "completed");
    await s.tick(inside);
    await s.tick(inside);
    assert.deepEqual(actions, ["shutdown"]);
  });

  it("menghormati jeda manual selama jadwal berjalan", async () => {
    const { s, set, status } = setup([{ id: "a", status: "paused" }]);
    await s.tick(inside);
    s.onUserPause(["a"]);
    set("a", "paused");
    await s.tick(inside);
    assert.equal(status("a"), "paused");
  });

  it("saat jam berakhir hanya menjeda unduhan yang dimulai scheduler", async () => {
    const { s, status } = setup([{ id: "sched", status: "paused" }]);
    await s.tick(inside);
    assert.equal(status("sched"), "downloading");
    await s.tick(outside);
    assert.equal(status("sched"), "paused");

    const own = setup([{ id: "user", status: "downloading" }]);
    await own.s.tick(inside);
    await own.s.tick(outside);
    assert.equal(own.status("user"), "downloading");
  });

  it("jadwal lewat tengah malam mengikuti hari mulainya", () => {
    const cfg = ScheduleConfig.parse({ startTime: "23:00", stopTime: "06:00", daysOfWeek: [0] });
    assert.equal(isInWindow(cfg, new Date(2026, 0, 4, 23, 30)), true); // Minggu malam
    assert.equal(isInWindow(cfg, new Date(2026, 0, 5, 2, 0)), true); // Senin dini hari
    assert.equal(isInWindow(cfg, new Date(2026, 0, 4, 2, 0)), false); // Minggu dini hari
  });
});

describe("repair", () => {
  class FakeEngine extends EventEmitter<EngineEvents> implements DownloadEngine {
    readonly name = "fake";
    n = 0;
    next: Partial<JobStatus> = {};
    onAdd: () => void = () => {};
    version = () => "0";
    async start() {}
    async stop() {}
    async stopJob() {}
    async setGlobalSpeedLimit() {}
    async add() {
      this.onAdd();
      return `j${++this.n}`;
    }
    async statusMany(ids: string[]) {
      const s = { state: "active", totalBytes: 3, completedBytes: 0, speed: 0, connections: 1, path: "", error: null };
      return new Map(ids.map((id) => [id, { ...s, ...this.next } as JobStatus]));
    }
  }

  async function setup() {
    const dir = tmp();
    const file = path.join(dir, "a.bin");
    const engine = new FakeEngine();
    const store = new TaskStore(path.join(dir, "db", "s.db"));
    const m = new DownloadManager(store, engine, new SettingsStore(path.join(dir, "cfg")));
    m.init();
    const until = async (id: string, status: string) => {
      for (let i = 0; i < 60 && m.get(id).status !== status; i++) await new Promise((r) => setTimeout(r, 50));
      assert.equal(m.get(id).status, status);
    };
    engine.onAdd = () => fs.writeFileSync(file, "old");
    engine.next = { state: "complete" };
    const { id } = m.add({ url: "http://127.0.0.1/a.bin", dir, filename: "a.bin" });
    await until(id, "completed");
    const backups = () => fs.readdirSync(dir).filter((f) => f.endsWith(".bak"));
    const close = async () => (await m.shutdown(), store.close());
    return { m, id, file, engine, until, backups, close };
  }

  it("gagal: file lama dipulihkan", async () => {
    const { m, id, file, engine, until, backups, close } = await setup();
    engine.onAdd = () => fs.writeFileSync(file, "x");
    engine.next = { state: "error", error: { code: "aria2:3", message: "404", kind: "fatal" } };
    await m.repair(id);
    await until(id, "completed");
    assert.equal(fs.readFileSync(file, "utf8"), "old");
    assert.match(m.get(id).error!.message, /404/);
    assert.deepEqual(backups(), []);
    await close();
  });

  it("dibatalkan atau dihapus dari daftar: file lama dipulihkan", async () => {
    for (const stop of ["cancel", "remove"] as const) {
      const { m, id, file, engine, backups, close } = await setup();
      engine.onAdd = () => {};
      engine.next = {};
      await m.repair(id);
      assert.equal(fs.existsSync(file), false);
      await m[stop](id);
      assert.equal(fs.readFileSync(file, "utf8"), "old", stop);
      assert.deepEqual(backups(), []);
      await close();
    }
  });

  it("berhasil: file baru dipakai dan cadangan dihapus", async () => {
    const { m, id, file, engine, until, backups, close } = await setup();
    engine.onAdd = () => fs.writeFileSync(file, "new");
    await m.repair(id);
    await until(id, "completed");
    assert.equal(fs.readFileSync(file, "utf8"), "new");
    assert.deepEqual(backups(), []);
    await close();
  });
});

describe("batas koneksi", () => {
  it("semua pilihan di GUI diterima daemon", () => {
    const gui = new URL("../../gui/src/components/SettingsView.tsx", import.meta.url);
    const options = JSON.parse(fs.readFileSync(gui, "utf8").match(/(\[1, 4[\d, ]*\])\.map/)![1]!) as number[];
    assert.equal(Math.max(...options), LIMITS.maxConnections);
    for (const n of options) assert.equal(SettingsPatch.safeParse({ defaultConnections: n }).success, true);
  });
});

describe("routing situs media", () => {
  const media = ["https://x.com/a/status/1", "https://www.youtube.com/watch?v=1", "https://m.facebook.com/v", "https://youtu.be/1", "https://kick.com/a/videos/1"];
  const files = [
    "https://www.dropbox.com/s/a/file.zip?dl=1",
    "https://app.box.com/file.zip",
    "https://sidekick.com/file.zip",
    "https://example.com/x.com/file.zip",
    "https://x.com.evil.example/a",
  ];

  it("hanya mencocokkan domain sebenarnya", () => {
    for (const u of media) assert.equal(isMediaSite(u), true, u);
    for (const u of [...files, "magnet:?xt=x.com"]) assert.equal(isMediaSite(u), false, u);
  });

  it("ekstensi memakai aturan yang sama", () => {
    for (const f of ["background.js", "popup.js"]) {
      const src = fs.readFileSync(new URL(`../../extension/${f}`, import.meta.url), "utf8");
      const re = new RegExp(src.match(/VIDEO_PLATFORM_RE = \/(.+)\/i;/)![1]!, "i");
      for (const u of media) assert.equal(re.test(u), true, `${f} ${u}`);
      for (const u of files) assert.equal(re.test(u), false, `${f} ${u}`);
    }
  });
});

/** Akses API lokal, CLI, native host, dan aturan yang dipakai bersama GUI serta ekstensi. */
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import { once } from "node:events";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { promisify } from "node:util";
import { CHROME_EXTENSION_ID, LIMITS } from "../packages/shared/src/index.ts";
import { WebSocket } from "ws";
import { Daemon, daemonBin } from "./harness.ts";

const run = promisify(execFile);
const EXT = `chrome-extension://${CHROME_EXTENSION_ID}`;
const json = { "Content-Type": "application/json" };

describe("API lokal", () => {
  const d = new Daemon();
  before(async () => void (await d.start()));
  after(() => d.stop());

  function send(headers: http.OutgoingHttpHeaders, body: unknown, method = "POST") {
    return new Promise<{ status: number; acao?: string }>((resolve, reject) => {
      const req = http.request({ host: "127.0.0.1", port: d.port, path: "/api/rpc", method, headers }, (res) => {
        res.resume();
        res.on("end", () => resolve({ status: res.statusCode!, acao: res.headers["access-control-allow-origin"] }));
      });
      req.on("error", reject);
      req.end(method === "POST" ? JSON.stringify(body) : undefined);
    });
  }
  const list = { method: "task.list" };
  const update = { method: "settings.update", params: { aria2Path: "C:/evil.exe" } };

  it("menolak situs asing, Origin null, dan ekstensi lain", async () => {
    for (const Origin of ["https://evil.example", "null", "http://localhost:3000", "chrome-extension://aaaa"]) {
      assert.deepEqual(await send({ ...json, Origin }, update), { status: 403, acao: undefined }, Origin);
      assert.equal((await send({ Origin }, null, "OPTIONS")).status, 403);
    }
    assert.equal((await d.call("settings.get")).aria2Path, "");
  });

  it("menolak DNS rebinding dan Content-Type selain JSON", async () => {
    assert.equal((await send({ ...json, Host: `evil.example:${d.port}` }, list)).status, 403);
    assert.equal((await send({ "Content-Type": "text/plain" }, list)).status, 415);
  });

  it("mengizinkan GUI dan klien lokal tanpa Origin", async () => {
    for (const Origin of ["tauri://localhost", "http://tauri.localhost", "http://localhost:1420"]) {
      assert.deepEqual(await send({ ...json, Origin }, list), { status: 200, acao: Origin });
    }
    assert.equal((await send(json, list)).status, 200);
  });

  it("ekstensi hanya boleh method yang diizinkan dan tidak boleh memilih folder", async () => {
    const h = { ...json, Origin: EXT };
    const url = "http://127.0.0.1:9/a.zip";
    assert.equal((await send(h, { method: "task.add", params: { url, start: false } })).status, 200);
    assert.equal((await send(h, { method: "task.add", params: { url, dir: d.dl } })).status, 403);
    assert.equal((await send(h, update)).status, 403);
    assert.equal((await send(h, { method: "task.openFile", params: { id: "1" } })).status, 403);
  });

  it("WebSocket memakai aturan yang sama dan mengirim event", async () => {
    const evil = new WebSocket(`ws://127.0.0.1:${d.port}`, { origin: "https://evil.example" });
    assert.match(String((await once(evil, "error"))[0]), /403/);
    const ws = new WebSocket(`ws://127.0.0.1:${d.port}`, { origin: "http://localhost:1420" });
    const got: any[] = [];
    ws.on("message", (m) => got.push(JSON.parse(m.toString())));
    await once(ws, "open");
    ws.send(JSON.stringify({ id: 7, method: "ping" }));
    while (!got.some((m) => m.id === 7)) await once(ws, "message");
    const t = await d.add("http://127.0.0.1:9/ws.zip", { start: false });
    while (!got.some((m) => m.event === "task.updated" && m.data.id === t.id)) await once(ws, "message");
    ws.close();
  });

  it("menolak daemon kedua di port yang sama", () => {
    const r = spawnSync(daemonBin, { env: { ...d.env(), DOWNNUX_PORT: String(d.port) }, encoding: "utf8", windowsHide: true, timeout: 10_000 });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /sudah berjalan/);
  });

  it("pengaturan divalidasi dan proxy dirapikan", async () => {
    await assert.rejects(d.call("settings.update", { networkProxy: "bukan proxy" }), { code: "BAD_REQUEST" });
    const s = await d.call("settings.update", { networkProxy: "socks5://127.0.0.1:1080" });
    assert.equal(s.networkProxy, "socks5h://127.0.0.1:1080");
    await d.call("settings.update", { networkProxy: "" });
  });

  it("CLI menambah, melihat, dan menghapus unduhan", async () => {
    const cli = async (...args: string[]) => (await run(daemonBin, args, { env: d.env(), windowsHide: true })).stdout;
    const id = (await cli("add", "http://127.0.0.1:9/cli.zip", "--dir", d.dl, "--name", "cli.zip", "--paused")).slice(0, 8);
    assert.match(await cli("ls"), new RegExp(`${id}  paused .*cli\\.zip`));
    await cli("rm", id);
    assert.doesNotMatch(await cli("ls"), /cli\.zip/);
    await assert.rejects(cli("pause", "tidak-ada"), /Tidak ditemukan/);
  });

  it("sysinfo melaporkan ruang disk dan kapan browser terakhir terhubung", async () => {
    const solo = await new Daemon().start();
    try {
      const info = async () => (await (await fetch(`http://127.0.0.1:${solo.port}/api/sysinfo`)).json()) as any;
      await solo.call("settings.update", { downloadDir: path.join(solo.dl, "belum", "ada") });
      const first = await info();
      const disk = fs.statfsSync(solo.dl);
      assert.ok(Math.abs(first.freeBytes - disk.bavail * disk.bsize) < 2 ** 30, `${first.freeBytes}`);
      assert.equal(first.browserSeenAt, null, "CLI dan GUI bukan browser");
      const body = Buffer.from(JSON.stringify({ id: 1, method: "ping" }));
      const head = Buffer.alloc(4);
      head.writeUInt32LE(body.length);
      spawnSync(daemonBin, ["native-host", EXT + "/"], { env: solo.env(), input: Buffer.concat([head, body]), windowsHide: true, timeout: 15_000 });
      assert.ok(Math.abs(Date.now() - (await info()).browserSeenAt) < 20_000);
    } finally {
      await solo.stop();
    }
  });

  it("native host meneruskan pesan ekstensi dan menolak method lain", () => {
    const pack = (m: object) => {
      const body = Buffer.from(JSON.stringify(m));
      const head = Buffer.alloc(4);
      head.writeUInt32LE(body.length);
      return Buffer.concat([head, body]);
    };
    const input = Buffer.concat([pack({ id: 1, method: "ping" }), pack({ id: 2, method: "settings.get" })]);
    const { stdout } = spawnSync(daemonBin, ["native-host", EXT + "/"], { env: d.env(), input, windowsHide: true, timeout: 15_000 });
    const out: any[] = [];
    for (let i = 0; i < stdout.length; ) {
      const len = stdout.readUInt32LE(i);
      out.push(JSON.parse(stdout.subarray(i + 4, i + 4 + len).toString()));
      i += 4 + len;
    }
    assert.deepEqual([out[0].id, out[0].result.protocol, out[1].id, out[1].error.code], [1, 1, 2, "FORBIDDEN"]);
  });
});

describe("aturan bersama", () => {
  const read = (f: string) => fs.readFileSync(new URL(`../apps/${f}`, import.meta.url), "utf8");

  it("ID ekstensi cocok dengan key di manifest", () => {
    const hex = crypto.createHash("sha256").update(Buffer.from(JSON.parse(read("extension/manifest.json")).key, "base64")).digest("hex");
    assert.equal(hex.slice(0, 32).replace(/./g, (c) => String.fromCharCode(97 + parseInt(c, 16))), CHROME_EXTENSION_ID);
  });

  it("pilihan koneksi di GUI diterima daemon", () => {
    const options = JSON.parse(read("gui/src/components/SettingsView.tsx").match(/(\[1, 4[\d, ]*\])\.map/)![1]!) as number[];
    assert.equal(Math.max(...options), LIMITS.maxConnections);
  });

  it("ekstensi mengenali situs video dengan benar", () => {
    const media = ["https://x.com/a/status/1", "https://www.youtube.com/watch?v=1", "https://m.facebook.com/v", "https://youtu.be/1", "https://kick.com/a/videos/1"];
    const files = ["https://www.dropbox.com/s/a/file.zip?dl=1", "https://app.box.com/file.zip", "https://sidekick.com/file.zip", "https://example.com/x.com/file.zip", "https://x.com.evil.example/a"];
    for (const f of ["background.js", "popup.js"]) {
      const re = new RegExp(read(`extension/${f}`).match(/VIDEO_PLATFORM_RE = \/(.+)\/i;/)![1]!, "i");
      for (const u of media) assert.equal(re.test(u), true, `${f} ${u}`);
      for (const u of files) assert.equal(re.test(u), false, `${f} ${u}`);
    }
  });
});

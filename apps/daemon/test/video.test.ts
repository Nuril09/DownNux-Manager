/** Video: stream HLS dengan yt-dlp dan ffmpeg asli, cookie login, retry, dan jeda. */
import assert from "node:assert/strict";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { isMediaUrl, type RequestHeaders } from "@downnux/shared";
import { TaskStore } from "../src/db.ts";
import { YtDlpEngine, classifyYtDlpError, cookiesTxt, describeYtDlpError } from "../src/engine/ytdlp.ts";
import type { JobStatus } from "../src/engine/types.ts";
import { deleteYtDlpPartials, shortenStem } from "../src/fsutil.ts";
import { DownloadManager } from "../src/manager.ts";
import { SettingsStore } from "../src/settings.ts";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "downnux-vid-"));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function findBin(name: string): string | null {
  const exe = process.platform === "win32" ? `${name}.exe` : name;
  const dirs = [process.env.DOWNNUX_BIN_DIR, ...(process.env.PATH ?? "").split(path.delimiter)];
  for (const d of dirs) if (d && fs.existsSync(path.join(d, exe))) return path.join(d, exe);
  return null;
}
const ffmpeg = findBin("ffmpeg");
const skip = !ffmpeg || !findBin("yt-dlp") ? "butuh yt-dlp dan ffmpeg" : false;

describe("aturan video", () => {
  it("mengenali playlist HLS/DASH dari path, bukan dari query", () => {
    assert.equal(isMediaUrl("https://cdn.example.com/live/master.m3u8?token=1"), true);
    assert.equal(isMediaUrl("https://cdn.example.com/a.mpd"), true);
    assert.equal(isMediaUrl("https://example.com/file.zip?ref=a.m3u8"), false);
  });

  it("membedakan error jaringan, sementara, dan permanen", () => {
    assert.equal(classifyYtDlpError("ERROR: Failed to resolve 'x.com' ([Errno 11001] getaddrinfo failed)"), "transient");
    assert.equal(classifyYtDlpError("ERROR: The read operation timed out"), "transient");
    assert.equal(classifyYtDlpError("ERROR: unable to download video data: HTTP Error 403: Forbidden"), "limited");
    assert.equal(classifyYtDlpError("ERROR: HTTP Error 404: Not Found"), "fatal");
    assert.equal(classifyYtDlpError("ERROR: Video unavailable"), "fatal");
  });

  it("menjelaskan penyebab yang umum", () => {
    assert.match(describeYtDlpError("ERROR: [kick:vod] no alternative certificate subject name matches"), /^Koneksi .* diblokir/);
    assert.match(describeYtDlpError("WARNING: x\nERROR: [Instagram] a: Instagram sent an empty media response"), /ekstensi DownNux/);
    assert.equal(describeYtDlpError("ERROR: Video unavailable"), "ERROR: Video unavailable");
    assert.equal(describeYtDlpError(""), "");
  });

  it("cookie hanya berlaku untuk situs asalnya", () => {
    const yt = cookiesTxt("https://www.youtube.com/watch?v=1", "SID=a=b; __Host-X=1; kosong");
    assert.match(yt, /^\.youtube\.com\tTRUE\t\/\tTRUE\t0\tSID\ta=b$/m);
    assert.match(yt, /^www\.youtube\.com\tFALSE\t\/\tTRUE\t0\t__Host-X\t1$/m);
    assert.doesNotMatch(yt, /kosong/);
    assert.match(cookiesTxt("https://cdn.example.com/a.m3u8", "s=1"), /^cdn\.example\.com\tFALSE/m);
  });

  it("membersihkan file sementara tanpa menyentuh file lain", () => {
    const dir = tmp();
    const junk = ["A.mp4.part", "A.f137.mp4", "A.f140-drc.m4a.part", "A.mp4.ytdl", "A.mp4.part-Frag3.part", "A.temp.mp4", "A.downnux-audio.webm.part"];
    const keep = ["A.srt", "A.final.mp4", "A 2.mp4.part", "AB.mp4.part"];
    for (const f of [...junk, ...keep]) fs.writeFileSync(path.join(dir, f), "");
    deleteYtDlpPartials(dir, "A.mp4");
    assert.deepEqual(fs.readdirSync(dir).sort(), keep.sort());
  });

  it("memendekkan judul panjang tanpa merusak karakter", () => {
    const n = shortenStem("日".repeat(100) + ".mp4");
    assert.ok(Buffer.byteLength(n) <= 204);
    assert.match(n, /^日+\.mp4$/);
  });
});

describe("cookie untuk situs dikenal", () => {
  class ScriptedEngine extends YtDlpEngine {
    calls: string[][] = [];
    cookieFiles: string[] = [];
    constructor(private readonly script: (withCookies: boolean) => string) {
      super();
    }
    protected override spawnYtDlp(args: string[]): ChildProcess {
      this.calls.push(args);
      const i = args.indexOf("--cookies");
      if (i >= 0) this.cookieFiles.push(args[i + 1]!);
      return spawn(process.execPath, ["-e", this.script(i >= 0)], { stdio: ["ignore", "pipe", "pipe"] });
    }
  }
  async function run(script: (c: boolean) => string, headers: RequestHeaders) {
    const e = new ScriptedEngine(script);
    const id = await e.add({ url: "https://x.com/a/status/1", dir: tmp(), filename: "a.mp4", connections: 1, headers });
    let s: JobStatus;
    for (let i = 0; ; i++) {
      s = (await e.statusMany([id])).get(id)!;
      if (s.state !== "active" || i > 100) break;
      await sleep(50);
    }
    return { e, s };
  }
  const login = `console.error("ERROR: login required"); process.exit(1)`;

  it("mencoba tanpa cookie dulu, lalu dengan cookie, dan menghapus filenya", async () => {
    const { e, s } = await run((c) => (c ? "" : login), { cookie: "sesi=rahasia" });
    assert.equal(s.state, "complete");
    assert.equal(e.calls.length, 2);
    assert.ok(!e.calls.flat().join(" ").includes("rahasia"), "nilai cookie tidak boleh ada di argumen");
    assert.equal(e.cookieFiles.length, 1);
    assert.equal(fs.existsSync(e.cookieFiles[0]!), false);
  });

  it("gangguan jaringan tidak memicu pemakaian cookie", async () => {
    const { e, s } = await run(() => `console.error("ERROR: Connection reset"); process.exit(1)`, { cookie: "a=1" });
    assert.equal(e.calls.length, 1);
    assert.equal(s.error?.kind, "transient");
  });
});

describe("unduh HLS sungguhan", { skip }, () => {
  const src = tmp();
  let server: http.Server;
  let base = "";
  let offline = false;
  let delayMs = 0;
  let segments = 0;
  let m: DownloadManager;
  let store: TaskStore;
  const dl = tmp();

  before(async () => {
    execFileSync(ffmpeg!, [
      "-v", "error", "-f", "lavfi", "-i", "testsrc=s=320x180:r=10:d=24", "-f", "lavfi", "-i", "sine=d=24",
      "-c:v", "libx264", "-preset", "ultrafast", "-g", "10", "-pix_fmt", "yuv420p", "-c:a", "aac",
      "-f", "hls", "-hls_time", "1", "-hls_list_size", "0", "-hls_segment_filename", path.join(src, "s%03d.ts"),
      path.join(src, "master.m3u8"),
    ]);
    server = http.createServer(async (req, res) => {
      if (offline) return void req.socket.destroy();
      const name = path.basename(new URL(req.url!, "http://x").pathname);
      if (name === "watch") {
        res.setHeader("Content-Type", "text/html");
        return void res.end(`<html><title>Halaman</title><video><source src="/v/master.m3u8" type="application/x-mpegURL"></video></html>`);
      }
      if (req.url!.startsWith("/private/") && !/sesi=ok/.test(req.headers.cookie ?? "")) {
        res.statusCode = 403;
        return void res.end();
      }
      if (name.endsWith(".ts")) {
        segments++;
        await sleep(delayMs);
      }
      const f = path.join(src, name);
      if (!fs.existsSync(f)) return void res.writeHead(404).end();
      res.setHeader("Content-Type", name.endsWith(".ts") ? "video/mp2t" : "application/vnd.apple.mpegurl");
      res.end(fs.readFileSync(f));
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const engine = new YtDlpEngine();
    await engine.start();
    const cfg = tmp();
    store = new TaskStore(path.join(cfg, "s.db"));
    const settings = new SettingsStore(cfg);
    settings.update({ maxConcurrent: 5, notifyOnStart: false, notifyOnComplete: false });
    m = new DownloadManager(store, engine, settings);
    m.init();
  });
  after(async () => {
    await m.shutdown();
    store.close();
    server.closeAllConnections();
    server.close();
  });

  async function until(id: string, ok: (s: string) => boolean, ms = 45_000) {
    const end = Date.now() + ms;
    while (!ok(m.get(id).status) && Date.now() < end) await sleep(100);
    assert.ok(ok(m.get(id).status), JSON.stringify(m.get(id)));
    return m.get(id);
  }
  function assertVideo(filename: string) {
    const f = path.join(dl, filename);
    const buf = fs.readFileSync(f);
    assert.equal(buf.subarray(4, 8).toString(), "ftyp", "harus MP4 sungguhan, bukan teks playlist");
    // ffmpeg menulis progres ke stdout; durasi penuh berarti tidak ada segmen hilang.
    const out = execFileSync(ffmpeg!, ["-v", "error", "-i", f, "-map", "0:v", "-f", "null", "-progress", "-", "-"], { encoding: "utf8" });
    assert.equal(Number([...out.matchAll(/^frame=\s*(\d+)/gm)].pop()![1]), 240);
  }

  it("m3u8 menjadi MP4 utuh; nama dengan % dan Unicode aman", async () => {
    const { id } = m.add({ url: `${base}/v/master.m3u8`, dir: dl, filename: "Diskon 50% 日本.mp4" });
    const t = await until(id, (s) => s === "completed" || s === "failed");
    assert.equal(t.status, "completed", t.error?.message);
    assert.equal(t.filename, "Diskon 50% 日本.mp4");
    assertVideo(t.filename);
  });

  it("halaman video biasa diunduh jika ekstensi memberi petunjuk media", async () => {
    const { id } = m.add({ url: `${base}/watch`, dir: dl, filename: "page.mp4", headers: { media: true } });
    const t = await until(id, (s) => s === "completed" || s === "failed");
    assert.equal(t.status, "completed", t.error?.message);
    assertVideo("page.mp4");
  });

  it("stream yang butuh login memakai cookie browser", async () => {
    const { id } = m.add({ url: `${base}/private/master.m3u8`, dir: dl, filename: "login.mp4", headers: { cookie: "sesi=ok" } });
    const t = await until(id, (s) => ["completed", "failed", "retrying"].includes(s));
    assert.equal(t.status, "completed", t.error?.message);
    assertVideo("login.mp4");
  });

  it("jeda menghentikan proses, lanjut meneruskan, internet putus dicoba lagi", async () => {
    delayMs = 250;
    segments = 0;
    const { id } = m.add({ url: `${base}/v/master.m3u8`, dir: dl, filename: "putus.mp4" });
    while (segments < 5) await sleep(50);
    await m.pause(id);
    await sleep(300);
    const atPause = segments;
    await sleep(1500);
    assert.equal(segments, atPause, "yt-dlp masih mengunduh setelah dijeda");
    m.resume(id);
    while (segments < atPause + 4) await sleep(50);
    offline = true;
    const t = await until(id, (s) => s === "retrying" || s === "failed");
    assert.equal(t.status, "retrying", t.error?.message);
    offline = false;
    delayMs = 0;
    await until(id, (s) => s === "completed");
    assertVideo("putus.mp4");
    assert.ok(segments < 24 * 2, `harus melanjutkan, bukan mengulang dari nol (${segments} segmen)`);
  });

  it("audio dan video bernama sama di folder yang sama tidak saling menghapus", async () => {
    const add = (filename: string, format: string) =>
      m.add({ url: `${base}/v/master.m3u8`, dir: dl, filename, headers: { format } }).id;
    const done = (s: string) => s === "completed" || s === "failed";
    const ids = [add("sama.mp4", "video"), add("sama.mp3", "audio"), add("sama.mp4", "video")];
    const names = [];
    for (const id of ids) {
      const t = await until(id, done);
      assert.equal(t.status, "completed", t.error?.message);
      names.push(t.filename);
    }
    // Audio menyusul setelah videonya sudah ada.
    names.push((await until(add("sama.mp3", "audio"), done)).filename);
    assert.deepEqual(names, ["sama.mp4", "sama.mp3", "sama (2).mp4", "sama (2).mp3"]);
    assert.deepEqual(fs.readdirSync(dl).filter((f) => f.startsWith("sama")).sort(), [...names].sort());
    assertVideo("sama.mp4");
    assertVideo("sama (2).mp4");
  });

  it("batal membersihkan file sementara", async () => {
    delayMs = 250;
    segments = 0;
    const { id } = m.add({ url: `${base}/v/master.m3u8`, dir: dl, filename: "batal.mp4" });
    while (segments < 3) await sleep(50);
    await m.cancel(id);
    assert.deepEqual(fs.readdirSync(dl).filter((f) => f.startsWith("batal")), []);
    delayMs = 0;
  });
});

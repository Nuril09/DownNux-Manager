/** Video: stream HLS dengan yt-dlp dan ffmpeg asli, cookie login, proxy, Kick, coba ulang, dan jeda. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { Daemon, finished, sleep, tmp } from "./harness.ts";

function findBin(name: string): string | null {
  const exe = process.platform === "win32" ? `${name}.exe` : name;
  const dirs = [process.env.DOWNNUX_BIN_DIR, ...(process.env.PATH ?? "").split(path.delimiter)];
  for (const d of dirs) if (d && fs.existsSync(path.join(d, exe))) return path.join(d, exe);
  return null;
}
const ffmpeg = findBin("ffmpeg");
const skip = !ffmpeg || !findBin("yt-dlp") ? "butuh yt-dlp dan ffmpeg" : false;

/** Server stream yang juga bertindak sebagai proxy HTTP: path tiap permintaan proxy berisi URL penuh. */
class StreamServer {
  offline = false;
  delayMs = 0;
  segments = 0;
  private inFlight = 0;
  /** Segmen terbanyak yang pernah diminta bersamaan. */
  peak = 0;
  /** URL penuh yang diminta lewat proxy. */
  proxied: string[] = [];
  base = "";
  private server: http.Server;

  constructor(src: string) {
    this.server = http.createServer(async (req, res) => {
      if (this.offline) return void req.socket.destroy();
      if (req.url!.startsWith("http://")) this.proxied.push(req.url!);
      const url = new URL(req.url!, "http://x");
      const name = path.basename(url.pathname);
      if (name === "watch") {
        res.setHeader("Content-Type", "text/html");
        return void res.end(`<html><title>Halaman</title><video><source src="/v/master.m3u8" type="application/x-mpegURL"></video></html>`);
      }
      if (url.pathname.startsWith("/private/") && !/sesi=ok/.test(req.headers.cookie ?? "")) return void res.writeHead(403).end();
      if (name.endsWith(".ts")) {
        this.segments++;
        this.peak = Math.max(this.peak, ++this.inFlight);
        await sleep(this.delayMs);
        this.inFlight--;
      }
      const f = path.join(src, name);
      if (!fs.existsSync(f)) return void res.writeHead(404).end();
      res.setHeader("Content-Type", name.endsWith(".ts") ? "video/mp2t" : "application/vnd.apple.mpegurl");
      res.end(fs.readFileSync(f));
    });
  }
  async listen() {
    await new Promise<void>((r) => this.server.listen(0, "127.0.0.1", r));
    this.base = `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
    return this;
  }
  close() {
    this.server.closeAllConnections();
    this.server.close();
  }
}

describe("video", { skip, concurrency: true }, () => {
  const src = tmp();
  const servers: StreamServer[] = [];
  const daemons: Daemon[] = [];

  before(() => {
    const encode = (name: string, size: string) =>
      execFileSync(ffmpeg!, [
        "-v", "error", "-f", "lavfi", "-i", `testsrc=s=${size}:r=10:d=24`, "-f", "lavfi", "-i", "sine=d=24",
        "-c:v", "libx264", "-preset", "ultrafast", "-g", "10", "-pix_fmt", "yuv420p", "-c:a", "aac",
        "-f", "hls", "-hls_time", "1", "-hls_list_size", "0", "-hls_segment_filename", path.join(src, `${name}%03d.ts`),
        path.join(src, `${name}.m3u8`),
      ]);
    encode("master", "320x180");
    encode("besar", "640x360");
    // Seperti Kick: semua varian berisi video, tidak ada audio terpisah.
    fs.writeFileSync(
      path.join(src, "varian.m3u8"),
      "#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=300000,RESOLUTION=320x180,CODECS=\"avc1.42c00d,mp4a.40.2\"\nmaster.m3u8\n" +
        "#EXT-X-STREAM-INF:BANDWIDTH=3000000,RESOLUTION=640x360,CODECS=\"avc1.42c01e,mp4a.40.2\"\nbesar.m3u8\n",
    );
  });
  after(async () => {
    await Promise.all(daemons.map((d) => d.stop()));
    for (const s of servers) s.close();
    fs.rmSync(src, { recursive: true, force: true });
  });

  async function setup(useProxy = false) {
    const s = await new StreamServer(src).listen();
    servers.push(s);
    const d = new Daemon();
    daemons.push(d);
    await d.start({ maxConcurrent: 5, ...(useProxy ? { networkProxy: s.base } : {}) });
    return { s, d };
  }
  const probe = (f: string) => execFileSync(ffmpeg!, ["-v", "error", "-i", f, "-map", "0:v", "-f", "null", "-progress", "-", "-"], { encoding: "utf8" });
  function assertVideo(f: string) {
    assert.equal(fs.readFileSync(f).subarray(4, 8).toString(), "ftyp", "harus MP4 sungguhan, bukan teks playlist");
    // Jumlah frame penuh berarti tidak ada segmen yang hilang.
    assert.equal(Number([...probe(f).matchAll(/^frame=\s*(\d+)/gm)].pop()![1]), 240);
  }

  it("m3u8, halaman video, dan stream berlogin menjadi MP4 utuh", async () => {
    const { s, d } = await setup();
    const a = await d.add(`${s.base}/v/master.m3u8`, { filename: "Diskon 50% 日本.mp4" });
    const b = await d.add(`${s.base}/watch`, { filename: "page.mp4", headers: { media: true } });
    const c = await d.add(`${s.base}/private/master.m3u8`, { filename: "login.mp4", headers: { cookie: "sesi=ok" } });
    for (const [t, name] of [[a, "Diskon 50% 日本.mp4"], [b, "page.mp4"], [c, "login.mp4"]] as const) {
      assert.equal((await d.finish(t.id)).filename, name);
      assertVideo(d.file(name));
    }
    assert.deepEqual(fs.readdirSync(path.join(d.home, "run", "cookies")), [], "file cookie harus dihapus");
  });

  it("jeda menghentikan proses, lanjut meneruskan, internet putus dicoba lagi", async () => {
    const { s, d } = await setup();
    s.delayMs = 250;
    const { id } = await d.add(`${s.base}/v/master.m3u8`, { filename: "putus.mp4" });
    while (s.segments < 5) await sleep(50);
    await d.call("task.pause", { id });
    await sleep(300);
    const atPause = s.segments;
    await sleep(1500);
    assert.equal(s.segments, atPause, "yt-dlp masih mengunduh setelah dijeda");
    await d.call("task.resume", { id });
    while (s.segments < atPause + 4) await sleep(50);
    s.offline = true;
    assert.equal((await d.until(id, (t) => t.status === "retrying" || finished(t))).status, "retrying");
    s.offline = false;
    s.delayMs = 0;
    await d.finish(id);
    assertVideo(d.file("putus.mp4"));
    assert.ok(s.segments < 24 * 2, `harus melanjutkan, bukan mengulang dari nol (${s.segments} segmen)`);
  });

  it("audio dan video bernama sama tidak saling menghapus", async () => {
    const { s, d } = await setup();
    const add = (filename: string, format: string) => d.add(`${s.base}/v/master.m3u8`, { filename, headers: { format } });
    const tasks = [await add("sama.mp4", "video"), await add("sama.mp3", "audio"), await add("sama.mp4", "video")];
    const names = [];
    for (const t of tasks) names.push((await d.finish(t.id)).filename);
    names.push((await d.finish((await add("sama.mp3", "audio")).id)).filename);
    assert.deepEqual(names, ["sama.mp4", "sama.mp3", "sama (2).mp4", "sama (2).mp3"]);
    assert.deepEqual(fs.readdirSync(d.dl).sort(), [...names].sort());
    assertVideo(d.file("sama.mp4"));
    assertVideo(d.file("sama (2).mp4"));
  });

  it("segmen diunduh paralel dan dilaporkan apa adanya, kecuali kecepatan dibatasi", async () => {
    const { s, d } = await setup();
    s.delayMs = 400;
    const a = await d.add(`${s.base}/v/master.m3u8`, { filename: "paralel.mp4", connections: 6 });
    const live = await d.until(a.id, (t) => t.fragmentsDone > 0 || finished(t));
    assert.deepEqual([live.isMedia, live.fragmentCount], [true, 24]);
    assert.ok(live.activeConnections > 1 && live.activeConnections <= 6, String(live.activeConnections));
    await d.finish(a.id);
    assertVideo(d.file("paralel.mp4"));
    assert.ok(s.peak > 1 && s.peak <= 6, `paralel: ${s.peak}`);

    s.peak = s.delayMs = 0;
    await d.call("settings.update", { speedLimiterEnabled: true, speedLimitBytesPerSec: 50_000_000 });
    await d.finish((await d.add(`${s.base}/v/master.m3u8`, { filename: "terbatas.mp4", connections: 6 })).id);
    assertVideo(d.file("terbatas.mp4"));
    assert.equal(s.peak, 1);
  });

  it("batal membersihkan file sementara", async () => {
    const { s, d } = await setup();
    s.delayMs = 250;
    const { id } = await d.add(`${s.base}/v/master.m3u8`, { filename: "batal.mp4" });
    while (s.segments < 3) await sleep(50);
    await d.call("task.cancel", { id });
    assert.deepEqual(fs.readdirSync(d.dl), []);
  });

  it("situs dikenal lewat proxy: tanpa cookie dulu, lalu dengan cookie", async () => {
    const { s, d } = await setup(true);
    const t = await d.add("http://cdn.x.com/private/master.m3u8", { filename: "x.mp4", headers: { cookie: "sesi=ok" } });
    await d.finish(t.id);
    assertVideo(d.file("x.mp4"));
    assert.ok(s.proxied.includes("http://cdn.x.com/private/master.m3u8"));
    const tries = [...d.log.matchAll(/Menjalankan yt-dlp \(cookie: (\w+)\)/g)].map((m) => m[1]);
    assert.deepEqual(tries, ["tidak", "ya"]);
    assert.ok(!d.log.includes("sesi=ok"));
  });

  it("audio Kick mengambil varian terkecil, situs lain yang terbaik", async () => {
    const { s, d } = await setup(true);
    for (const [host, wanted, unwanted] of [["cdn.kick.com", "master", "besar"], ["cdn.vimeo.com", "besar", "master"]] as const) {
      s.proxied = [];
      const t = await d.add(`http://${host}/varian.m3u8`, { filename: `${host}.mp3`, headers: { format: "audio" } });
      await d.finish(t.id);
      const segments = s.proxied.filter((u) => u.endsWith(".ts"));
      assert.ok(segments.length >= 24 && segments.every((u) => u.includes(`/${wanted}`) && !u.includes(`/${unwanted}`)), host);
      assert.match(fs.readFileSync(d.file(`${host}.mp3`)).subarray(0, 3).toString("latin1"), /ID3|\xff/);
    }
  });
});

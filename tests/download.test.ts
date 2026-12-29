/** Unduhan file: aria2 asli dan server HTTP uji lokal. */
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { expectedSha256, startRangeServer, type RangeServer } from "../tools/range-server/server.ts";
import { Daemon, sha256, sleep } from "./harness.ts";

const MB = 1024 * 1024;

describe("unduhan file", { concurrency: true }, () => {
  let srv: RangeServer;
  const d = new Daemon();
  const url = (size: number, name: string, extra = "") => `${srv.url}/file/${size}?name=${name}&cd=1${extra}`;

  before(async () => {
    srv = await startRangeServer();
    await d.start({ maxConcurrent: 10 });
  });
  after(async () => {
    await d.stop();
    await srv.close();
  });

  it("memakai banyak koneksi dan isinya benar", async () => {
    const t = await d.add(url(8 * MB, "multi.bin", "&rate=1500000"), { connections: 8 });
    assert.equal((await d.finish(t.id)).filename, "multi.bin", "nama dari Content-Disposition");
    assert.equal(sha256(d.file("multi.bin")), expectedSha256(8 * MB));
    assert.ok(srv.stats().maxParallel > 1);
    assert.ok(!fs.existsSync(d.file("multi.bin.aria2")));
  });

  it("peta potongan dan riwayat kecepatan berasal dari aria2", async () => {
    const t = await d.add(url(8 * MB, "peta.bin", "&rate=400000"), { connections: 4 });
    const live: any = await d.until(t.id, (x: any) => x.completedBytes > 3 * MB && /[1-9a-f]/.test(x.bitfield));
    const have = [...(live.bitfield as string)].map((c) => parseInt(c, 16).toString(2).padStart(4, "0")).join("").slice(0, live.numPieces);
    assert.equal(live.numPieces, Math.ceil((8 * MB) / live.pieceLength));
    const pieces = have.split("1").length - 1;
    assert.ok(pieces > 0 && pieces * live.pieceLength <= live.completedBytes, `${have} ${live.completedBytes}`);
    assert.ok(live.speedHistory.some((v: number) => v > 0));
    await d.finish(t.id);
  });

  it("jeda menghentikan progres, lanjut meneruskan sampai selesai", async () => {
    const t = await d.add(url(6 * MB, "pause.bin", "&rate=300000"), { connections: 4 });
    await d.until(t.id, (x) => x.completedBytes > MB / 2);
    assert.equal((await d.call("task.pause", { id: t.id })).status, "paused");
    const size = fs.statSync(d.file("pause.bin")).size;
    await sleep(1500);
    const paused = await d.call("task.get", { id: t.id });
    assert.deepEqual([paused.status, paused.speed], ["paused", 0]);
    assert.ok(fs.existsSync(d.file("pause.bin.aria2")));
    assert.equal(fs.statSync(d.file("pause.bin")).size, size);
    await d.call("task.resume", { id: t.id });
    await d.finish(t.id);
    assert.equal(sha256(d.file("pause.bin")), expectedSha256(6 * MB));
  });

  it("batal menghapus file parsial", async () => {
    const t = await d.add(url(20 * MB, "cancel.bin", "&rate=200000"));
    await d.until(t.id, (x) => x.completedBytes > MB / 10 && x.filename !== "");
    assert.equal((await d.call("task.cancel", { id: t.id })).status, "canceled");
    assert.ok(!fs.existsSync(d.file("cancel.bin")) && !fs.existsSync(d.file("cancel.bin.aria2")));
  });

  it("404 gagal dengan alasan yang jelas", async () => {
    const t = await d.add(`${srv.url}/status/404`);
    assert.ok((await d.finish(t.id, "failed")).error?.message);
  });

  it("server tanpa Range tetap selesai", async () => {
    const t = await d.add(url(2 * MB, "norange.bin", "&norange=1"), { connections: 8 });
    await d.finish(t.id);
    assert.equal(sha256(d.file("norange.bin")), expectedSha256(2 * MB));
  });

  it("cookie dari browser diteruskan ke server", async () => {
    const headers = { cookie: "sesi=rahasia; lain=1", referer: "https://contoh.id/", userAgent: "UnduhTest/1.0" };
    const t = await d.add(url(MB, "cookie.bin", "&cookie=sesi%3Drahasia"), { headers, source: "browser" });
    assert.equal((await d.until(t.id, (x) => x.status !== "queued" && x.status !== "downloading")).status, "completed");
    assert.ok(!JSON.stringify(await d.call("task.list")).includes("lain=1"), "cookie tidak boleh dikirim ke klien");
  });

  it("input yang salah ditolak", async () => {
    await assert.rejects(d.add("file:///etc/passwd"), { code: "BAD_REQUEST" });
    await assert.rejects(d.add("https://x.id/a", { dir: "relatif" }), { code: "BAD_REQUEST" });
    await assert.rejects(d.add("https://x.id/a", { connections: 32 }), { code: "BAD_REQUEST" });
    await assert.rejects(d.call("task.get", { id: "x" }), { code: "NOT_FOUND" });
    await assert.rejects(d.call("tidak.ada"), { code: "UNKNOWN_METHOD" });
  });

  it("probe membaca nama, ukuran, dan kategori", async () => {
    const p = await d.call("task.probe", { url: url(3 * MB, "paket.zip") });
    assert.deepEqual([p.filename, p.size, p.formattedSize, p.category, p.resumeSupported], ["paket.zip", 3 * MB, "3 MB", "compressed", true]);
  });
});

describe("gangguan", { concurrency: true }, () => {
  it("daemon dimatikan paksa: unduhan pulih setelah daemon hidup lagi", async () => {
    const srv = await startRangeServer();
    const d = await new Daemon().start();
    const t = await d.add(`${srv.url}/file/${10 * MB}?name=crash.bin&cd=1&rate=250000`, { connections: 8 });
    await d.until(t.id, (x) => x.completedBytes > 2 * MB);
    await d.kill();
    await d.start();
    assert.match((await d.call("task.get", { id: t.id })).status, /queued|downloading/);
    await d.finish(t.id);
    assert.equal(sha256(d.file("crash.bin")), expectedSha256(10 * MB));
    await d.stop();
    await srv.close();
  });

  it("internet putus: dicoba lagi sampai selesai", async () => {
    const srv = await startRangeServer();
    const d = await new Daemon().start();
    const t = await d.add(`${srv.url}/file/${4 * MB}?name=offline.bin&cd=1&rate=200000`, { connections: 4 });
    await d.until(t.id, (x) => x.completedBytes > MB / 4);
    srv.setOffline(true);
    await sleep(6000);
    assert.match((await d.call("task.get", { id: t.id })).status, /downloading|retrying|queued/);
    srv.setOffline(false);
    await d.finish(t.id, "completed", 120_000);
    assert.equal(sha256(d.file("offline.bin")), expectedSha256(4 * MB));
    await d.stop();
    await srv.close();
  });
});

describe("perbaikan file", () => {
  const d = new Daemon();
  let body = "old";
  let status = 200;
  let stall = false;
  let base = "";
  const server = http.createServer((_req, res) => {
    if (stall) return;
    res.writeHead(status, { "Content-Length": status === 200 ? body.length : 0 });
    res.end(status === 200 ? body : "");
  });

  before(async () => {
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    await d.start();
  });
  after(async () => {
    await d.stop();
    server.closeAllConnections();
    server.close();
  });

  async function completed(name: string) {
    [body, status, stall] = ["old", 200, false];
    const { id } = await d.add(`${base}/${name}`, { filename: name });
    await d.finish(id);
    return id;
  }
  const read = (name: string) => fs.readFileSync(d.file(name), "utf8");
  const backups = () => fs.readdirSync(d.dl).filter((f) => f.endsWith(".bak"));

  it("berhasil: file baru dipakai dan cadangan dihapus", async () => {
    const id = await completed("ok.bin");
    body = "new";
    await d.call("task.repair", { id });
    await d.finish(id);
    assert.equal(read("ok.bin"), "new");
    assert.deepEqual(backups(), []);
  });

  it("gagal: file lama dipulihkan", async () => {
    const id = await completed("gagal.bin");
    status = 404;
    await d.call("task.repair", { id });
    const t = await d.finish(id);
    assert.equal(read("gagal.bin"), "old");
    assert.match(t.error!.message, /file lama dipulihkan/);
    assert.deepEqual(backups(), []);
  });

  it("dibatalkan atau dihapus dari daftar: file lama dipulihkan", async () => {
    for (const action of ["cancel", "remove"]) {
      const id = await completed(`${action}.bin`);
      stall = true;
      await d.call("task.repair", { id });
      assert.equal(backups().length, 1);
      await d.call(`task.${action}`, { id });
      assert.equal(read(`${action}.bin`), "old", action);
      assert.deepEqual(backups(), []);
    }
  });
});

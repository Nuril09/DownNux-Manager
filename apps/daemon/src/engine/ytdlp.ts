import { spawn, execFile, type ChildProcess } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import type { DownloadEngine, EngineEvents, ErrorKind, JobSpec, JobStatus } from "./types.ts";
import {
  isSpotifyUrl,
  resolveSpotifyUrl,
  findBestYoutubeUrlForSpotify,
  type SpotifyTrackMetadata,
} from "./spotify.ts";
import { isAudioOnlySite, mediaSiteDomain } from "@downnux/shared";
import { AUDIO_SOURCE_TAG, shortenStem, uniqueName } from "../fsutil.ts";
import { logger } from "../log.ts";

const execFileAsync = promisify(execFile);
const log = logger("ytdlp");

const NETWORK_ERROR =
  /timed out|getaddrinfo|failed to resolve|name resolution|network is unreachable|no route to host|connection (?:reset|refused|aborted|broken)|remote end closed|incompleteread|more expected|forcibly closed|actively refused|winerror 100\d\d|newconnectionerror|unable to connect/i;

/** Tentukan apakah kegagalan yt-dlp layak dicoba lagi. */
export function classifyYtDlpError(stderr: string): ErrorKind {
  if (/HTTP Error (?:403|408|429|5\d\d)/i.test(stderr)) return "limited";
  if (NETWORK_ERROR.test(stderr)) return "transient";
  if (/fragment \d+ not found|did not get any data blocks/i.test(stderr)) return "limited";
  return "fatal";
}

const ERROR_HINTS: [RegExp, string][] = [
  [
    /certificate_?verify|certificate subject name/i,
    "Koneksi ke situs ini dialihkan, biasanya karena diblokir penyedia internet.",
  ],
  [
    /log ?in|logged.in|sign in|cookies|private|empty media response|rate-limit/i,
    "Video ini mungkin butuh login. Buka di browser lalu unduh lewat ekstensi DownNux.",
  ],
  [/unable to obtain file audio codec/i, "Video ini tidak punya audio. Pilih format Video."],
];

/** Baris error terakhir yt-dlp, didahului penjelasan singkat jika penyebabnya dikenali. */
export function describeYtDlpError(stderr: string): string {
  const line = (stderr.split(/\r?\n/).filter((l) => l.startsWith("ERROR:")).pop() ?? stderr.trim()).slice(0, 300);
  const hint = ERROR_HINTS.find(([re]) => re.test(line))?.[1];
  return hint ? `${hint} (${line})` : line;
}

/**
 * Ubah header Cookie dari browser menjadi cookies.txt. Header tidak membawa domain, jadi cookie
 * hanya diberikan ke situs asalnya: domain utama situs media, atau host persis untuk URL lain.
 */
export function cookiesTxt(url: string, cookieHeader: string): string {
  const { hostname, protocol } = new URL(url);
  const site = mediaSiteDomain(url);
  const secure = protocol === "https:" ? "TRUE" : "FALSE";
  const lines = ["# Netscape HTTP Cookie File"];
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    const name = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (eq < 1 || !name || /[\t\r\n]/.test(name + value)) continue;
    const wide = site && !name.startsWith("__Host-");
    lines.push([wide ? `.${site}` : hostname, wide ? "TRUE" : "FALSE", "/", secure, "0", name, value].join("\t"));
  }
  return lines.join("\n") + "\n";
}

/** Hentikan yt-dlp beserta anak prosesnya (yt-dlp.exe adalah pembungkus; ffmpeg proses terpisah). */
async function killTree(cp: ChildProcess): Promise<void> {
  if (!cp.pid || cp.exitCode !== null || cp.signalCode !== null) return;
  const closed = new Promise<void>((r) => cp.once("close", () => r()));
  const signal = (sig: NodeJS.Signals) => {
    try {
      process.kill(-cp.pid!, sig);
    } catch {
      cp.kill(sig);
    }
  };
  if (process.platform === "win32") {
    await execFileAsync("taskkill", ["/pid", String(cp.pid), "/T", "/F"], { windowsHide: true }).catch(() => cp.kill());
  } else {
    signal("SIGTERM");
  }
  const timer = setTimeout(() => (process.platform === "win32" ? cp.kill() : signal("SIGKILL")), 5000);
  await Promise.race([closed, new Promise((r) => setTimeout(r, 7000).unref())]);
  clearTimeout(timer);
}

interface Job {
  status: JobStatus;
  process: ChildProcess | null;
  stopped: boolean;
}

async function tagMp3WithSpotifyMetadata(
  ffmpegBin: string,
  mp3Path: string,
  track: SpotifyTrackMetadata,
): Promise<void> {
  const dir = path.dirname(mp3Path);
  const tmpOut = path.join(dir, `.downnux-tag-${crypto.randomUUID()}.mp3`);
  let coverPath: string | null = null;

  try {
    if (track.coverUrl) {
      try {
        const res = await fetch(track.coverUrl, { signal: AbortSignal.timeout(4000) });
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 0 && buf.length < 5 * 1024 * 1024) {
            coverPath = path.join(dir, `.downnux-cover-${crypto.randomUUID()}.jpg`);
            fs.writeFileSync(coverPath, buf);
          }
        }
      } catch {
        coverPath = null;
      }
    }

    const args: string[] = ["-y", "-i", mp3Path];
    if (coverPath) {
      args.push("-i", coverPath, "-map", "0:a", "-map", "1:v", "-c:a", "copy", "-c:v", "copy", "-disposition:v:0", "attached_pic");
    } else {
      args.push("-c", "copy");
    }

    args.push("-id3v2_version", "3", "-metadata", `title=${track.title}`);
    if (track.artists.length > 0) {
      args.push("-metadata", `artist=${track.artists.join(", ")}`);
    }
    if (track.releaseYear) {
      args.push("-metadata", `date=${track.releaseYear}`);
    }
    args.push("-metadata", `comment=Matched via Spotify (${track.canonicalUrl})`, tmpOut);

    await execFileAsync(ffmpegBin, args, { timeout: 15_000, windowsHide: true });
    if (fs.existsSync(tmpOut) && fs.statSync(tmpOut).size > 0) {
      fs.renameSync(tmpOut, mp3Path);
    }
  } catch (err) {
    log.warn("Gagal menyematkan metadata ID3 Spotify, mempertahankan file MP3 asli:", err);
  } finally {
    try {
      if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    } catch {}
    try {
      if (coverPath && fs.existsSync(coverPath)) fs.unlinkSync(coverPath);
    } catch {}
  }
}

/** Cookie lewat file privat sementara, bukan argumen, supaya tidak terlihat di daftar proses. */
function withCookieFile(args: string[], url: string, cookie: string): { runArgs: string[]; cleanup: () => void } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "downnux-ck-"));
  const file = path.join(dir, "cookies.txt");
  fs.writeFileSync(file, cookiesTxt(url, cookie), { mode: 0o600 });
  return {
    runArgs: [...args, "--cookies", file],
    cleanup: () => fs.rmSync(dir, { recursive: true, force: true }),
  };
}

function parseLine(line: string, status: JobStatus): void {
  if (line.startsWith("FINAL:")) {
    status.finalPath = status.path = line.slice(6);
    return;
  }
  // P:12345/67890:54321
  const m = line.match(/^P:([^/]*)\/([^:]*):(.*)$/);
  if (!m) return;
  const [completed, total, speed] = m.slice(1).map((v) => Math.round(Number(v)));
  if (completed! > 0) status.completedBytes = completed!;
  if (total! > 0) status.totalBytes = total!;
  if (speed! >= 0) status.speed = speed!;
}

export class YtDlpEngine extends EventEmitter<EngineEvents> implements DownloadEngine {
  readonly name = "yt-dlp";
  private jobs = new Map<string, Job>();
  private binaryPath: string = "";
  private ffmpegPath: string = "";

  constructor() {
    super();
    this.resolveBinaries();
  }

  private resolveBinaries(): void {
    const isWin = process.platform === "win32";
    const ytdlpExe = isWin ? "yt-dlp.exe" : "yt-dlp";
    const ffmpegExe = isWin ? "ffmpeg.exe" : "ffmpeg";
    const binDir = process.env.DOWNNUX_BIN_DIR;
    const home = os.homedir();

    const ytdlpCandidates = [
      binDir ? path.join(binDir, ytdlpExe) : undefined,
      path.join(path.dirname(process.execPath), "bin", ytdlpExe),
      path.join(path.dirname(process.execPath), ytdlpExe),
      path.join(process.cwd(), "bin", ytdlpExe),
      path.join(home, ".local/bin", ytdlpExe),
      "/usr/local/bin/yt-dlp",
      "/usr/bin/yt-dlp",
      "/opt/homebrew/bin/yt-dlp",
      ...(process.env.PATH ?? "").split(path.delimiter).map((d) => d && path.join(d, ytdlpExe)),
    ];
    for (const c of ytdlpCandidates) {
      if (c && fs.existsSync(c)) {
        this.binaryPath = c;
        break;
      }
    }
    if (!this.binaryPath) this.binaryPath = ytdlpExe;

    const ffmpegCandidates = [
      binDir ? path.join(binDir, ffmpegExe) : undefined,
      path.join(path.dirname(process.execPath), "bin", ffmpegExe),
      path.join(path.dirname(process.execPath), ffmpegExe),
      path.join(process.cwd(), "bin", ffmpegExe),
      path.join(home, ".local/bin", ffmpegExe),
      "/usr/bin/ffmpeg",
      "/usr/local/bin/ffmpeg",
      "/opt/homebrew/bin/ffmpeg",
      ...(process.env.PATH ?? "").split(path.delimiter).map((d) => d && path.join(d, ffmpegExe)),
    ];
    for (const c of ffmpegCandidates) {
      if (c && fs.existsSync(c)) {
        this.ffmpegPath = c;
        break;
      }
    }
  }

  async start(): Promise<void> {
    this.resolveBinaries();
  }

  async stop(): Promise<void> {
    await Promise.all([...this.jobs.keys()].map((id) => this.stopJob(id)));
  }

  version(): string {
    return "yt-dlp";
  }

  async add(spec: JobSpec): Promise<string> {
    const jobId = `ytdlp-${crypto.randomUUID()}`;

    let spotifyTrack: SpotifyTrackMetadata | null = null;
    let downloadTargetUrl = spec.url;

    if (isSpotifyUrl(spec.url)) {
      const resolved = await resolveSpotifyUrl(spec.url);
      if (!resolved.supported) {
        throw Object.assign(new Error(resolved.reason), { kind: "fatal" as const });
      }
      spotifyTrack = resolved.track;
      downloadTargetUrl = await findBestYoutubeUrlForSpotify(this.binaryPath, spotifyTrack);
    }

    const isAudioOnly =
      Boolean(spotifyTrack) ||
      isAudioOnlySite(spec.url) ||
      spec.headers?.format === "audio" ||
      Boolean(spec.filename && /\.(mp3|m4a|flac|wav|ogg|opus)$/i.test(spec.filename));
    const videoQuality = spec.headers?.videoQuality || "best";
    const audioQuality = spec.headers?.audioQuality || "320";

    // 1. Resolve output filename
    let resolvedFilename = spec.filename || "";
    if (!resolvedFilename || resolvedFilename === "video.mp4" || resolvedFilename === "audio.mp3") {
      if (spotifyTrack) {
        const cleanTitle = spotifyTrack.displayName.replace(/[\/\\?%*:|"<>]/g, "_").trim();
        resolvedFilename = `${cleanTitle}.mp3`;
      } else {
        try {
          const { stdout } = await execFileAsync(this.binaryPath, [
            "--js-runtimes", `node:${process.execPath}`,
            "--encoding", "utf-8",
            "--print", "%(title)s",
            "--no-playlist",
            downloadTargetUrl,
          ], { encoding: "utf8", timeout: 15_000, windowsHide: true });
          const titleRes = stdout.trim();
          if (titleRes) {
            const cleanTitle = titleRes.replace(/[\/\\?%*:|"<>]/g, "_").trim();
            resolvedFilename = `${cleanTitle}.${isAudioOnly ? "mp3" : "mp4"}`;
          }
        } catch (err) {
          log.warn("Could not pre-fetch yt-dlp filename:", err);
        }
      }
    } else if (isAudioOnly && !/\.(mp3|m4a|flac|wav|ogg|opus)$/i.test(resolvedFilename)) {
      resolvedFilename = `${resolvedFilename.replace(/\.mp4$/i, "")}.mp3`;
    }

    const isNewName = resolvedFilename !== "" && resolvedFilename !== spec.filename;
    resolvedFilename = shortenStem(resolvedFilename);
    if (isNewName) {
      const inUse = new Set([...this.jobs.values()].filter((j) => j.status.state === "active").map((j) => j.status.path));
      resolvedFilename = uniqueName(spec.dir, resolvedFilename, (n) => inUse.has(path.join(spec.dir, n)));
    }
    // "%" di nama file bukan bagian dari template keluaran yt-dlp.
    const templateName = resolvedFilename.replaceAll("%", "%%");

    try {
      fs.mkdirSync(spec.dir, { recursive: true });
    } catch {}

    const status: JobStatus = {
      state: "active",
      totalBytes: 0,
      completedBytes: 0,
      speed: 0,
      connections: 1,
      path: resolvedFilename ? path.join(spec.dir, resolvedFilename) : "",
      error: null,
    };
    const job: Job = { status, process: null, stopped: false };
    this.jobs.set(jobId, job);

    const args: string[] = [
      "--js-runtimes", `node:${process.execPath}`,
      "--newline",
      "--encoding", "utf-8",
      "--progress-template", "P:%(progress.downloaded_bytes)s/%(progress.total_bytes,progress.total_bytes_estimate)s:%(progress.speed)s",
      "--print", "after_move:FINAL:%(filepath)s",
      "--no-quiet",
      "--no-simulate",
      "--progress",
      // Tanpa ini segmen yang gagal dilewati diam-diam dan videonya bolong.
      "--abort-on-unavailable-fragments",
      "--socket-timeout", "20",
      "-P", spec.dir,
      "--no-playlist",
    ];

    if (this.ffmpegPath) {
      args.push("--ffmpeg-location", this.ffmpegPath);
    }

    if (isAudioOnly) {
      const bitrateArg =
        audioQuality === "192" ? "192K" : audioQuality === "128" ? "128K" : "320K";
      const outputTemplate = resolvedFilename
        ? `${templateName.replace(/\.(mp3|m4a|flac|wav|ogg|opus)$/i, "")}${AUDIO_SOURCE_TAG}.%(ext)s`
        : `%(title)s${AUDIO_SOURCE_TAG}.%(ext)s`;
      args.push(
        "-f", "bestaudio/best",
        "-x",
        "--audio-format", "mp3",
        "--audio-quality", bitrateArg,
        "--add-metadata",
        "-o", outputTemplate,
      );
    } else {
      let formatSelector = "bv*[vcodec^=avc]+ba[acodec^=mp4a]/bv*[vcodec^=avc]+ba/b[vcodec^=avc]/bv*+ba[acodec^=mp4a]/bv*+ba/b";
      let sortSpec = "vcodec:h264,acodec:m4a,res";

      if (videoQuality === "1080") {
        formatSelector = "bv*[height<=1080][vcodec^=avc]+ba[acodec^=mp4a]/bv*[height<=1080][vcodec^=avc]+ba/b[height<=1080][vcodec^=avc]/bv*[height<=1080]+ba/b[height<=1080]/bv*+ba/b";
        sortSpec = "res:1080,vcodec:h264,acodec:m4a";
      } else if (videoQuality === "720") {
        formatSelector = "bv*[height<=720][vcodec^=avc]+ba[acodec^=mp4a]/bv*[height<=720][vcodec^=avc]+ba/b[height<=720][vcodec^=avc]/bv*[height<=720]+ba/b[height<=720]/bv*+ba/b";
        sortSpec = "res:720,vcodec:h264,acodec:m4a";
      } else if (videoQuality === "480") {
        formatSelector = "bv*[height<=480][vcodec^=avc]+ba[acodec^=mp4a]/bv*[height<=480][vcodec^=avc]+ba/b[height<=480][vcodec^=avc]/bv*[height<=480]+ba/b[height<=480]/bv*+ba/b";
        sortSpec = "res:480,vcodec:h264,acodec:m4a";
      }

      // Prioritize H.264 (AVC) and AAC/m4a with fallback recoding for universal compatibility (WhatsApp, Gmail, iOS, Android, web)
      args.push(
        "-f", formatSelector,
        "-S", sortSpec,
        "--merge-output-format", "mp4",
        "--recode-video", "mp4",
        "--postprocessor-args", "Merger:-movflags +faststart",
        "--postprocessor-args", "VideoConvertor:-c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart",
        "-o", templateName || "%(title)s.%(ext)s"
      );
    }

    const cookie = spotifyTrack ? undefined : spec.headers?.cookie;
    // Stream dan halaman biasa sering menolak permintaan tanpa identitas browser yang sama.
    const isKnownSite = mediaSiteDomain(downloadTargetUrl) !== null;
    if (!isKnownSite) {
      if (spec.headers?.referer) args.push("--referer", spec.headers.referer);
      if (spec.headers?.userAgent) args.push("--user-agent", spec.headers.userAgent);
    }

    const finish = async () => {
      let finalPath = status.finalPath || status.path;
      if (finalPath.includes(`${AUDIO_SOURCE_TAG}.`)) {
        const target = finalPath.replace(`${AUDIO_SOURCE_TAG}.`, ".");
        try {
          fs.renameSync(finalPath, target);
          finalPath = status.finalPath = status.path = target;
        } catch (err) {
          log.warn(`Gagal mengganti nama ${finalPath}`, err);
        }
      }
      if (spotifyTrack && this.ffmpegPath && finalPath && fs.existsSync(finalPath)) {
        await tagMp3WithSpotifyMetadata(this.ffmpegPath, finalPath, spotifyTrack);
      }
      try {
        const { size } = fs.statSync(finalPath);
        if (size > 0) status.totalBytes = status.completedBytes = size;
      } catch {
        if (status.totalBytes > 0) status.completedBytes = status.totalBytes;
      }
      status.speed = 0;
      status.state = "complete";
    };

    const run = (withCookies: boolean) => {
      const { runArgs, cleanup } = withCookies ? withCookieFile(args, downloadTargetUrl, cookie!) : { runArgs: args, cleanup: () => {} };
      log.info(`Menjalankan yt-dlp (cookie: ${withCookies ? "ya" : "tidak"}): ${downloadTargetUrl}`);
      const cp = this.spawnYtDlp([...runArgs, downloadTargetUrl]);
      job.process = cp;
      let stderr = "";
      let settled = false;

      const fail = (code: string, message: string, kind: ErrorKind) => {
        status.speed = 0;
        status.error = { code, message, kind };
        status.state = "error";
      };

      cp.stdout!.setEncoding("utf8");
      cp.stderr!.setEncoding("utf8");
      let buffer = "";
      cp.stdout!.on("data", (chunk: string) => {
        buffer += chunk;
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) parseLine(line.trim(), status);
      });
      cp.stderr!.on("data", (chunk: string) => {
        stderr = (stderr + chunk).slice(-16_384);
      });

      cp.on("close", (code) => {
        cleanup();
        if (settled) return;
        settled = true;
        job.process = null;
        if (job.stopped) return;
        parseLine(buffer.trim(), status);
        if (code === 0) {
          void finish();
          return;
        }
        const kind = classifyYtDlpError(stderr);
        // Cookie login hanya dipakai jika situs menolak akses tanpa login.
        if (kind !== "transient" && !withCookies && cookie) {
          run(true);
          return;
        }
        fail(`ytdlp:${code}`, describeYtDlpError(stderr) || `yt-dlp exited with code ${code}`, kind);
      });

      cp.on("error", (err) => {
        cleanup();
        if (settled) return;
        settled = true;
        job.process = null;
        fail("ytdlp:spawn", err.message, "fatal");
      });
    };
    run(Boolean(cookie) && !isKnownSite);

    return jobId;
  }

  /** Dipisah supaya tes bisa mengganti prosesnya. */
  protected spawnYtDlp(args: string[]): ChildProcess {
    return spawn(this.binaryPath, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      // Grup proses sendiri di POSIX, supaya ffmpeg ikut berhenti.
      detached: process.platform !== "win32",
    });
  }

  async stopJob(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) return;
    job.stopped = true;
    this.jobs.delete(jobId);
    if (job.process) await killTree(job.process);
  }

  async statusMany(jobIds: string[]): Promise<Map<string, JobStatus | null>> {
    const out = new Map<string, JobStatus | null>();
    for (const id of jobIds) {
      out.set(id, this.jobs.get(id)?.status ?? null);
    }
    return out;
  }

  async setGlobalSpeedLimit(_bytesPerSec: number): Promise<void> {
    // Speed limit is handled per-process if specified
  }
}

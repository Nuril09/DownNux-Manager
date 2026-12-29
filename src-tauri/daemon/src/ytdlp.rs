//! Engine yt-dlp untuk situs media dan stream HLS/DASH.
use crate::fsutil::{clean_title, shorten_stem, unique_name, AUDIO_SOURCE_TAG};
use crate::http::Http;
use crate::media;
use crate::model::*;
use crate::paths::{find_binary, private_dir, write_private};
use crate::proc::{self, Group};
use crate::settings::SettingsStore;
use crate::spotify::{self, Resolved, Track};
use regex::Regex;
use std::collections::HashMap;
use std::ffi::OsString;
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, LazyLock, Mutex};
use std::time::Duration;
use tokio::io::{AsyncBufReadExt, AsyncReadExt, BufReader};
use tokio::process::Command;
use tokio::sync::watch;

const LOG: &str = "ytdlp";
pub const JOB_PREFIX: &str = "ytdlp-";

macro_rules! re {
    ($pat:expr) => {{
        static RE: LazyLock<Regex> = LazyLock::new(|| Regex::new($pat).unwrap());
        &*RE
    }};
}

/// Tentukan apakah kegagalan yt-dlp layak dicoba lagi.
pub fn classify(stderr: &str) -> ErrorKind {
    let network = re!(
        r"(?i)timed out|getaddrinfo|failed to resolve|name resolution|network is unreachable|no route to host|connection (?:reset|refused|aborted|broken)|remote end closed|incompleteread|more expected|forcibly closed|actively refused|winerror 100\d\d|newconnectionerror|unable to connect"
    );
    // Mencoba ulang saat YouTube mencurigai bot hanya memperpanjang pembatasannya.
    if re!(r"(?i)not a bot").is_match(stderr) {
        ErrorKind::Fatal
    } else if re!(r"(?i)HTTP Error (?:403|408|429|5\d\d)").is_match(stderr) {
        ErrorKind::Limited
    } else if network.is_match(stderr) {
        ErrorKind::Transient
    } else if re!(r"(?i)fragment \d+ not found|did not get any data blocks").is_match(stderr) {
        ErrorKind::Limited
    } else {
        ErrorKind::Fatal
    }
}

const PROGRAM: &str = if cfg!(windows) { "yt-dlp.exe" } else { "yt-dlp" };

/// Pilih berkas yang lebih baru: installer baru bisa membawa yt-dlp yang lebih baru daripada salinan pengguna.
fn newer(own: Option<PathBuf>, bundled: Option<PathBuf>) -> Option<PathBuf> {
    let time = |p: &PathBuf| p.metadata().and_then(|m| m.modified()).ok();
    match (own, bundled) {
        (Some(o), Some(b)) => Some(if time(&b) > time(&o) { b } else { o }),
        (o, b) => o.or(b),
    }
}

/// Baris error terakhir yt-dlp, didahului penjelasan singkat jika penyebabnya dikenali.
pub fn describe(stderr: &str) -> String {
    let line = stderr.lines().rev().find(|l| l.starts_with("ERROR:")).unwrap_or(stderr.trim());
    let line: String = line.chars().take(300).collect();
    let hint = if re!(r"(?i)certificate_?verify|certificate subject name").is_match(&line) {
        "Situs ini tampaknya diblokir penyedia internet. Isi Network Proxy di Pengaturan atau pakai VPN."
    } else if re!(r"(?i)proxy").is_match(&line) {
        "Tidak bisa tersambung lewat proxy. Periksa Network Proxy di Pengaturan."
    } else if re!(r"(?i)not a bot").is_match(&line) {
        "YouTube membatasi jaringan ini untuk sementara. Tunggu dulu, ganti jaringan, atau unduh lewat ekstensi DownNux dari browser yang sudah login."
    } else if re!(r"(?i)log ?in|logged.in|sign in|cookies|private|empty media response|rate-limit").is_match(&line) {
        "Video ini mungkin butuh login. Buka di browser lalu unduh lewat ekstensi DownNux."
    } else if re!(r"(?i)unable to obtain file audio codec").is_match(&line) {
        "Video ini tidak punya audio. Pilih format Video."
    } else {
        return line;
    };
    format!("{hint} ({line})")
}

/// Ubah header Cookie dari browser menjadi cookies.txt. Header tidak membawa domain, jadi cookie hanya
/// diberikan ke situs asalnya: domain utama situs media, atau host persis untuk URL lain.
fn cookies_txt(url: &str, header: &str) -> Option<String> {
    let u = media::http_url(url)?;
    let site = media::site_domain(url);
    let secure = if u.scheme() == "https" { "TRUE" } else { "FALSE" };
    let mut out = String::from("# Netscape HTTP Cookie File\n");
    for part in header.split(';') {
        let Some((name, value)) = part.split_once('=').map(|(n, v)| (n.trim(), v.trim())) else { continue };
        if name.is_empty() || part.contains(['\t', '\r', '\n']) {
            continue;
        }
        let (domain, wide) = match site.filter(|_| !name.starts_with("__Host-")) {
            Some(s) => (format!(".{s}"), "TRUE"),
            None => (u.host_str()?.to_owned(), "FALSE"),
        };
        out += &format!("{domain}\t{wide}\t/\t{secure}\t0\t{name}\t{value}\n");
    }
    Some(out)
}

/// Cookie lewat file privat sementara, bukan argumen, supaya tidak terlihat di daftar proses.
struct CookieFile(PathBuf);

impl CookieFile {
    fn create(dir: &Path, url: &str, header: &str) -> Option<Self> {
        let file = Self(dir.join(format!("{}.txt", uuid::Uuid::new_v4())));
        private_dir(dir).ok()?;
        write_private(&file.0, cookies_txt(url, header)?.as_bytes()).ok()?;
        Some(file)
    }
}

impl Drop for CookieFile {
    fn drop(&mut self) {
        crate::fsutil::unlink_quiet(&self.0);
    }
}

struct Job {
    status: Mutex<JobStatus>,
    stopped: AtomicBool,
    group: Mutex<Option<Group>>,
    finished: watch::Sender<bool>,
}

struct Run {
    url: String,
    args: Vec<OsString>,
    cookie: Option<String>,
    cookie_first: bool,
    parallel: u32,
    track: Option<Track>,
}

pub struct YtDlp {
    settings: Arc<SettingsStore>,
    http: Arc<Http>,
    cookie_dir: PathBuf,
    /// Folder salinan yt-dlp yang diperbarui pengguna.
    bin_dir: PathBuf,
    updating: tokio::sync::Mutex<()>,
    jobs: Mutex<HashMap<String, Arc<Job>>>,
}

fn is_audio_file(name: &str) -> bool {
    re!(r"(?i)\.(mp3|m4a|flac|wav|ogg|opus)$").is_match(name)
}

impl YtDlp {
    pub fn new(settings: Arc<SettingsStore>, http: Arc<Http>, runtime: &Path, bin_dir: PathBuf) -> Self {
        let cookie_dir = runtime.join("cookies");
        // Sisa dari daemon yang mati mendadak.
        let _ = std::fs::remove_dir_all(&cookie_dir);
        Self { settings, http, cookie_dir, bin_dir, updating: Default::default(), jobs: Mutex::default() }
    }

    /// Perintah yt-dlp dengan runtime JavaScript (dibutuhkan YouTube) dan proxy pengguna.
    pub fn command(&self) -> Command {
        self.command_for(&self.program())
    }

    fn program(&self) -> PathBuf {
        let own = Some(self.bin_dir.join(PROGRAM)).filter(|p| p.is_file());
        newer(own, find_binary("yt-dlp")).unwrap_or_else(|| "yt-dlp".into())
    }

    pub async fn version(&self) -> Option<String> {
        self.version_of(&self.program()).await
    }

    async fn version_of(&self, program: &Path) -> Option<String> {
        let out = proc::output(self.command_for(program).arg("--version"), Duration::from_secs(20)).await.ok()?;
        out.ok.then(|| out.stdout.trim().to_string()).filter(|v| !v.is_empty())
    }

    /// Perbarui yt-dlp lewat pembaru resminya, yang memeriksa checksum rilis. Hasil: versi lama dan baru.
    pub async fn update(&self) -> Result<(String, String), String> {
        let _guard = self.updating.try_lock().map_err(|_| "yt-dlp sedang diperbarui")?;
        let current = self.program();
        let before = self.version_of(&current).await.ok_or("yt-dlp tidak ditemukan atau tidak bisa dijalankan")?;
        std::fs::create_dir_all(&self.bin_dir).map_err(|e| e.to_string())?;
        // Salinannya yang diperbarui, supaya yt-dlp yang dipakai tetap utuh jika gagal di tengah jalan.
        let staged = self.bin_dir.join(format!("new-{PROGRAM}"));
        let result = self.update_copy(&current, &staged, &before).await;
        let _ = std::fs::remove_file(&staged);
        // Di Windows pembaru yt-dlp menyisakan versi lamanya dengan nama ini.
        let _ = std::fs::remove_file(self.bin_dir.join(format!("new-{PROGRAM}.old")));
        let after = result?;
        crate::info!(LOG, "yt-dlp {before} -> {after}");
        Ok((before, after))
    }

    async fn update_copy(&self, current: &Path, staged: &Path, before: &str) -> Result<String, String> {
        std::fs::copy(current, staged).map_err(|e| e.to_string())?;
        let out = proc::output(self.command_for(staged).arg("-U"), Duration::from_secs(300)).await.map_err(|e| e.to_string())?;
        if !out.ok {
            return Err(describe(&out.stderr));
        }
        let after = self.version_of(staged).await.ok_or("yt-dlp versi baru tidak bisa dijalankan")?;
        if after != before {
            std::fs::rename(staged, self.bin_dir.join(PROGRAM))
                .map_err(|e| format!("yt-dlp sedang dipakai. Coba lagi setelah unduhan video selesai. ({e})"))?;
        }
        Ok(after)
    }

    fn command_for(&self, program: &Path) -> Command {
        let mut c = proc::command(program);
        c.args(["--ignore-config", "--encoding", "utf-8"]);
        if let Some(node) = find_binary("node") {
            let mut runtime = OsString::from("node:");
            runtime.push(node);
            c.arg("--js-runtimes").arg(runtime);
        }
        let proxy = self.settings.proxy();
        if !proxy.is_empty() {
            // Lewat environment, supaya kata sandi proxy tidak terlihat di daftar proses.
            for name in ["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy"] {
                c.env(name, &proxy);
            }
            c.env_remove("NO_PROXY").env_remove("no_proxy");
        }
        c
    }

    async fn fetch_title(&self, url: &str) -> Option<String> {
        let mut c = self.command();
        c.args(["--print", "%(title)s", "--no-playlist", "--playlist-items", "1", "--", url]);
        match proc::output(&mut c, Duration::from_secs(20)).await {
            Ok(o) if o.ok => o.stdout.lines().next().map(clean_title).filter(|t| !t.is_empty()),
            Ok(o) => {
                crate::warning!(LOG, "Judul tidak terbaca: {}", describe(&o.stderr));
                None
            }
            Err(e) => {
                crate::warning!(LOG, "Judul tidak terbaca: {e}");
                None
            }
        }
    }

    pub async fn add(self: &Arc<Self>, spec: &JobSpec) -> Result<String, JobError> {
        let (mut url, mut track) = (spec.url.clone(), None);
        if media::is_spotify(&spec.url) {
            match spotify::resolve(&self.http, &spec.url).await? {
                Resolved::Collection { reason, .. } => return Err(JobError::fatal(reason)),
                Resolved::Track(t) => {
                    url = spotify::find_on_youtube(self.command(), &t).await;
                    track = Some(t);
                }
            }
        }
        let h = &spec.headers;
        let audio = track.is_some()
            || media::is_audio_only_site(&spec.url)
            || h.format.as_deref() == Some("audio")
            || is_audio_file(&spec.filename);

        let mut name = spec.filename.clone();
        if matches!(name.as_str(), "" | "video.mp4" | "audio.mp3") {
            let found = match &track {
                Some(t) => Some(t.file_name()),
                None => self.fetch_title(&url).await.map(|t| format!("{t}.{}", if audio { "mp3" } else { "mp4" })),
            };
            name = found.unwrap_or(name);
        } else if audio && !is_audio_file(&name) {
            name = format!("{}.mp3", re!(r"(?i)\.mp4$").replace(&name, ""));
        }

        let dir = Path::new(&spec.dir);
        let _ = std::fs::create_dir_all(dir);
        name = shorten_stem(&name);
        let id = format!("{JOB_PREFIX}{}", uuid::Uuid::new_v4());
        let job = {
            // Nama dipilih dan didaftarkan sekaligus, supaya dua unduhan berjudul sama tidak bertabrakan.
            let mut jobs = self.jobs.lock().unwrap();
            if !name.is_empty() && name != spec.filename {
                let in_use: Vec<_> = jobs.values().map(|j| j.status.lock().unwrap().path.clone()).collect();
                name = unique_name(dir, &name, |n| in_use.iter().any(|p| Path::new(p) == dir.join(n)));
            }
            let path = if name.is_empty() { String::new() } else { dir.join(&name).to_string_lossy().into_owned() };
            let job = Arc::new(Job {
                status: Mutex::new(JobStatus { path, connections: 1, ..Default::default() }),
                stopped: AtomicBool::new(false),
                group: Mutex::default(),
                finished: watch::channel(false).0,
            });
            jobs.insert(id.clone(), job.clone());
            job
        };

        // Stream dan halaman biasa sering menolak permintaan tanpa identitas browser yang sama.
        let known_site = media::site_domain(&url).is_some() || track.is_some();
        let mut args = self.format_args(&url, dir, &name, audio, h);
        let parallel = self.parallel(&url, spec.connections);
        if parallel > 1 {
            args.extend(["-N".into(), parallel.to_string().into()]);
        }
        if !known_site {
            for (flag, v) in [("--referer", &h.referer), ("--user-agent", &h.user_agent)] {
                if let Some(v) = v {
                    args.extend([flag.into(), v.into()]);
                }
            }
        }
        let cookie = h.cookie.clone().filter(|c| !c.is_empty() && track.is_none());
        let run = Run { url, args, parallel, cookie_first: cookie.is_some() && !known_site, cookie, track };
        let this = self.clone();
        tokio::spawn(async move {
            this.run(&job, run).await;
            job.finished.send_replace(true);
        });
        Ok(id)
    }

    /// Jumlah segmen stream yang diunduh bersamaan. Tidak berpengaruh pada video berupa satu file.
    fn parallel(&self, url: &str, connections: u32) -> u32 {
        // YouTube cepat membatasi jaringan yang membuka banyak koneksi. Batas kecepatan yt-dlp berlaku
        // per segmen, jadi unduhan paralel akan melampauinya.
        if media::is_youtube(url) || self.settings.get().speed_limit() > 0 {
            1
        } else {
            connections.clamp(1, 16)
        }
    }

    fn format_args(&self, url: &str, dir: &Path, name: &str, audio: bool, h: &RequestHeaders) -> Vec<OsString> {
        let mut a: Vec<OsString> = [
            "--newline",
            "--progress-template",
            "P:%(progress.downloaded_bytes)s/%(progress.total_bytes,progress.total_bytes_estimate)s:%(progress.speed)s:%(progress.fragment_index)s/%(progress.fragment_count)s",
            "--print",
            "after_move:FINAL:%(filepath)s",
            "--no-quiet",
            "--no-simulate",
            "--progress",
            // Tanpa ini segmen yang gagal dilewati diam-diam dan videonya bolong.
            "--abort-on-unavailable-fragments",
            "--socket-timeout",
            "20",
            "--no-playlist",
            "-P",
        ]
        .map(OsString::from)
        .into();
        a.push(dir.into());
        let mut push = |list: &[&str]| a.extend(list.iter().map(OsString::from));
        let kick = media::is_kick(url);
        if kick {
            // Siaran yang masih berjalan tidak ada habisnya; tunggu VOD-nya.
            push(&["--match-filters", "!is_live"]);
        }
        let limit = self.settings.get().speed_limit();
        if limit > 0 {
            push(&["--limit-rate", &limit.to_string()]);
        }
        // "%" di nama file bukan bagian dari template keluaran yt-dlp.
        let template = name.replace('%', "%%");
        if audio {
            let stem = re!(r"(?i)\.(mp3|m4a|flac|wav|ogg|opus)$").replace(&template, "");
            let stem = if stem.is_empty() { "%(title)s" } else { &stem };
            let quality = match h.audio_quality.as_deref() {
                Some("192") => "192K",
                Some("128") => "128K",
                _ => "320K",
            };
            // Semua varian Kick membawa video, jadi ambil yang terkecil, bukan stream HD penuh.
            let format = if kick { "bestaudio/worst" } else { "bestaudio/best" };
            push(&["-f", format, "-x", "--audio-format", "mp3", "--audio-quality", quality, "--add-metadata"]);
            push(&["-o", &format!("{stem}{AUDIO_SOURCE_TAG}.%(ext)s")]);
        } else {
            // Utamakan H.264 + AAC supaya bisa diputar di mana saja (WhatsApp, iOS, web).
            let (format, sort) = match h.video_quality.as_deref() {
                Some(q @ ("1080" | "720" | "480")) => (
                    format!("bv*[height<={q}][vcodec^=avc]+ba[acodec^=mp4a]/bv*[height<={q}][vcodec^=avc]+ba/b[height<={q}][vcodec^=avc]/bv*[height<={q}]+ba/b[height<={q}]/bv*+ba/b"),
                    format!("res:{q},vcodec:h264,acodec:m4a"),
                ),
                _ => (
                    "bv*[vcodec^=avc]+ba[acodec^=mp4a]/bv*[vcodec^=avc]+ba/b[vcodec^=avc]/bv*+ba[acodec^=mp4a]/bv*+ba/b".into(),
                    "vcodec:h264,acodec:m4a,res".into(),
                ),
            };
            push(&["-f", &format, "-S", &sort, "--merge-output-format", "mp4", "--recode-video", "mp4"]);
            push(&["--postprocessor-args", "Merger:-movflags +faststart"]);
            push(&["--postprocessor-args", "VideoConvertor:-c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart"]);
            push(&["-o", if template.is_empty() { "%(title)s.%(ext)s" } else { &template }]);
        }
        if let Some(f) = find_binary("ffmpeg") {
            a.extend(["--ffmpeg-location".into(), f.into()]);
        }
        a
    }

    async fn run(&self, job: &Job, run: Run) {
        let mut with_cookie = run.cookie_first;
        loop {
            crate::info!(LOG, "Menjalankan yt-dlp (cookie: {}): {}", if with_cookie { "ya" } else { "tidak" }, run.url);
            let result = self.run_once(job, &run, with_cookie).await;
            if job.stopped.load(Ordering::SeqCst) {
                return;
            }
            let error = match result {
                Err(e) => JobError::new("ytdlp:spawn", e.to_string(), ErrorKind::Fatal),
                Ok((0, _)) => {
                    self.finish(job, &run).await;
                    return;
                }
                Ok((code, stderr)) => {
                    let kind = classify(&stderr);
                    // Cookie login hanya dipakai jika situs menolak akses tanpa login.
                    if kind != ErrorKind::Transient && !with_cookie && run.cookie.is_some() {
                        with_cookie = true;
                        continue;
                    }
                    let msg = Some(describe(&stderr)).filter(|m| !m.is_empty());
                    JobError::new(format!("ytdlp:{code}"), msg.unwrap_or(format!("yt-dlp berhenti dengan kode {code}")), kind)
                }
            };
            fail(job, error);
            return;
        }
    }

    async fn run_once(&self, job: &Job, run: &Run, with_cookie: bool) -> std::io::Result<(i32, String)> {
        let mut cmd = self.command();
        cmd.args(&run.args);
        let cookies = run.cookie.as_ref().filter(|_| with_cookie).and_then(|c| CookieFile::create(&self.cookie_dir, &run.url, c));
        if let Some(c) = &cookies {
            cmd.arg("--cookies").arg(&c.0);
        }
        cmd.arg("--").arg(&run.url).stdout(Stdio::piped()).stderr(Stdio::piped());
        let (mut child, group) = Group::spawn(&mut cmd)?;
        let (stdout, stderr) = (child.stdout.take().unwrap(), child.stderr.take().unwrap());
        *job.group.lock().unwrap() = Some(group);
        if job.stopped.load(Ordering::SeqCst) {
            // Dihentikan tepat sebelum grup terpasang.
            if let Some(g) = &*job.group.lock().unwrap() {
                g.kill();
            }
        }
        let read_out = async {
            let mut r = BufReader::new(stdout);
            let mut line = Vec::new();
            while r.read_until(b'\n', &mut line).await.is_ok_and(|n| n > 0) {
                parse_line(String::from_utf8_lossy(&line).trim(), run.parallel, &mut job.status.lock().unwrap());
                line.clear();
            }
        };
        let read_err = async {
            let (mut r, mut all, mut buf) = (stderr, Vec::new(), [0u8; 4096]);
            while let Ok(n @ 1..) = r.read(&mut buf).await {
                all.extend_from_slice(&buf[..n]);
                if all.len() > 64 * 1024 {
                    all.drain(..all.len() - 16 * 1024);
                }
            }
            String::from_utf8_lossy(&all).into_owned()
        };
        let ((), stderr) = tokio::join!(read_out, read_err);
        let status = child.wait().await?;
        *job.group.lock().unwrap() = None;
        Ok((status.code().unwrap_or(-1), stderr))
    }

    async fn finish(&self, job: &Job, run: &Run) {
        let reported = job.status.lock().unwrap().final_path.clone();
        let Some(mut path) = reported.map(PathBuf::from).filter(|p| p.is_file()) else {
            let msg = if media::is_kick(&run.url) {
                "Siaran Kick ini masih live. Tunggu selesai, lalu unduh link VOD-nya (kick.com/<channel>/videos/...)."
            } else {
                "yt-dlp selesai tanpa menghasilkan file."
            };
            return fail(job, JobError::new("ytdlp:nofile", msg, ErrorKind::Fatal));
        };
        if let Some(name) = path.file_name().and_then(|n| n.to_str()).filter(|n| n.contains(&format!("{AUDIO_SOURCE_TAG}."))) {
            let target = path.with_file_name(name.replace(AUDIO_SOURCE_TAG, ""));
            match std::fs::rename(&path, &target) {
                Ok(()) => path = target,
                Err(e) => crate::warning!(LOG, "Gagal mengganti nama {}: {e}", path.display()),
            }
        }
        if let (Some(track), Some(ffmpeg)) = (&run.track, find_binary("ffmpeg")) {
            spotify::tag_mp3(&self.http, &ffmpeg, &path, track).await;
        }
        let size = std::fs::metadata(&path).map_or(0, |m| m.len());
        let mut s = job.status.lock().unwrap();
        if size > 0 {
            s.total = size;
        }
        s.completed = s.total;
        s.speed = 0;
        s.path = path.to_string_lossy().into_owned();
        s.final_path = Some(s.path.clone());
        s.state = JobState::Complete;
    }

    pub async fn stop_job(&self, id: &str) {
        let Some(job) = self.jobs.lock().unwrap().remove(id) else { return };
        job.stopped.store(true, Ordering::SeqCst);
        let signal = |force: bool| {
            if let Some(g) = &*job.group.lock().unwrap() {
                if force { g.kill() } else { g.terminate() }
            }
        };
        signal(false);
        let mut finished = job.finished.subscribe();
        if tokio::time::timeout(Duration::from_secs(5), finished.wait_for(|f| *f)).await.is_err() {
            signal(true);
            let _ = tokio::time::timeout(Duration::from_secs(2), finished.wait_for(|f| *f)).await;
        }
    }

    pub async fn stop(self: &Arc<Self>) {
        let ids: Vec<String> = self.jobs.lock().unwrap().keys().cloned().collect();
        let mut set = tokio::task::JoinSet::new();
        for id in ids {
            let this = self.clone();
            set.spawn(async move { this.stop_job(&id).await });
        }
        set.join_all().await;
    }

    pub fn status(&self, id: &str) -> Option<JobStatus> {
        let mut jobs = self.jobs.lock().unwrap();
        let status = jobs.get(id)?.status.lock().unwrap().clone();
        if status.state != JobState::Active {
            jobs.remove(id);
        }
        Some(status)
    }

    /// Path sementara yang sudah diketahui, tanpa memengaruhi status.
    pub fn path(&self, id: &str) -> Option<String> {
        let jobs = self.jobs.lock().unwrap();
        let path = jobs.get(id)?.status.lock().unwrap().path.clone();
        Some(path).filter(|p| !p.is_empty())
    }
}

fn fail(job: &Job, error: JobError) {
    let mut s = job.status.lock().unwrap();
    s.speed = 0;
    s.error = Some(error);
    s.state = JobState::Error;
}

fn parse_line(line: &str, parallel: u32, s: &mut JobStatus) {
    if let Some(p) = line.strip_prefix("FINAL:") {
        s.path = p.to_owned();
        s.final_path = Some(p.to_owned());
        return;
    }
    // P:12345/67890:54321:3/24, dengan "NA" untuk nilai yang belum diketahui.
    let mut parts = line.strip_prefix("P:").unwrap_or_default().split(':');
    let (Some(sizes), Some(speed)) = (parts.next(), parts.next()) else { return };
    let Some((done, total)) = sizes.split_once('/') else { return };
    let num = |v: &str| v.parse::<f64>().ok().filter(|n| n.is_finite() && *n >= 0.0).map(|n| n.round() as u64);
    if let Some(n) = num(done).filter(|n| *n > 0) {
        s.completed = n;
    }
    if let Some(n) = num(total).filter(|n| *n > 0) {
        s.total = n;
    }
    if let Some(n) = num(speed) {
        s.speed = n;
    }
    let fragments = parts.next().and_then(|f| f.split_once('/')).and_then(|(i, n)| Some((i.parse().ok()?, n.parse().ok()?)));
    s.fragments = fragments.unwrap_or_default();
    let (done, count) = s.fragments;
    s.connections = count.saturating_sub(done).clamp(1, parallel);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_errors() {
        let c = |s: &str| classify(s);
        assert_eq!(c("ERROR: Failed to resolve 'x.com' ([Errno 11001] getaddrinfo failed)"), ErrorKind::Transient);
        assert_eq!(c("ERROR: The read operation timed out"), ErrorKind::Transient);
        assert_eq!(c("ERROR: unable to download video data: HTTP Error 403: Forbidden"), ErrorKind::Limited);
        assert_eq!(c("ERROR: HTTP Error 404: Not Found"), ErrorKind::Fatal);
    }

    #[test]
    fn explains_common_causes() {
        assert!(describe("ERROR: [kick:vod] no alternative certificate subject name matches").contains("Network Proxy"));
        assert!(describe("WARNING: x\nERROR: [Instagram] a: Instagram sent an empty media response").contains("ekstensi DownNux"));
        assert_eq!(describe("ERROR: Video unavailable"), "ERROR: Video unavailable");
        assert_eq!(describe(""), "");
    }

    #[test]
    fn newer_program_wins() {
        let dir = std::env::temp_dir().join(format!("downnux-newer-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        let (own, bundled) = (dir.join("own"), dir.join("bundled"));
        let write = |p: &PathBuf, age: u64| {
            let f = std::fs::File::create(p).unwrap();
            f.set_modified(std::time::SystemTime::now() - Duration::from_secs(age)).unwrap();
        };
        write(&own, 10);
        write(&bundled, 100);
        assert_eq!(newer(Some(own.clone()), Some(bundled.clone())), Some(own.clone()));
        write(&own, 1000);
        assert_eq!(newer(Some(own.clone()), Some(bundled.clone())), Some(bundled.clone()));
        assert_eq!(newer(None, Some(bundled.clone())), Some(bundled));
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn bot_check_is_not_retried() {
        let e = "WARNING: [youtube] a: HTTP Error 429: Too Many Requests\nERROR: [youtube] a: Sign in to confirm you’re not a bot. Use --cookies";
        assert!(matches!(classify(e), ErrorKind::Fatal));
        assert!(describe(e).starts_with("YouTube membatasi"));
        assert!(matches!(classify("ERROR: HTTP Error 429: Too Many Requests"), ErrorKind::Limited));
    }

    #[test]
    fn cookies_stay_on_their_site() {
        let yt = cookies_txt("https://www.youtube.com/watch?v=1", "SID=a=b; __Host-X=1; kosong").unwrap();
        assert!(yt.contains("\n.youtube.com\tTRUE\t/\tTRUE\t0\tSID\ta=b\n"));
        assert!(yt.contains("\nwww.youtube.com\tFALSE\t/\tTRUE\t0\t__Host-X\t1\n"));
        assert!(!yt.contains("kosong"));
        assert!(cookies_txt("https://cdn.example.com/a.m3u8", "s=1").unwrap().contains("\ncdn.example.com\tFALSE"));
    }

    #[test]
    fn reads_progress() {
        let mut s = JobStatus::default();
        parse_line("P:1024/2048.7:512.4:3/24", 8, &mut s);
        assert_eq!((s.completed, s.total, s.speed), (1024, 2049, 512));
        assert_eq!((s.fragments, s.connections), ((3, 24), 8));
        parse_line("P:NA/NA:NA:22/24", 8, &mut s);
        assert_eq!((s.completed, s.connections), (1024, 2));
        // Satu file utuh: selalu satu koneksi.
        parse_line("P:1/2:3:NA/NA", 8, &mut s);
        assert_eq!((s.fragments, s.connections), ((0, 0), 1));
    }

    #[test]
    fn kick_audio_uses_the_smallest_variant() {
        let dir = std::env::temp_dir().join(format!("downnux-kick-{}", uuid::Uuid::new_v4()));
        let settings = Arc::new(SettingsStore::open(&dir));
        let y = YtDlp::new(settings.clone(), Arc::new(Http::new(settings)), &dir, dir.join("bin"));
        let args = |url: &str| -> Vec<String> {
            let a = y.format_args(url, Path::new("d"), "a.mp3", true, &RequestHeaders::default());
            a.into_iter().map(|s| s.into_string().unwrap()).collect()
        };
        let kick = args("https://kick.com/xqc/videos/1");
        assert!(kick.contains(&"bestaudio/worst".into()) && kick.contains(&"!is_live".into()));
        let yt = args("https://youtu.be/1");
        assert!(yt.contains(&"bestaudio/best".into()) && !yt.contains(&"!is_live".into()));

        assert_eq!(y.parallel("https://kick.com/xqc/videos/1", 8), 8);
        for url in ["https://youtu.be/1", "https://music.youtube.com/watch?v=1", "ytsearch1:lagu"] {
            assert_eq!(y.parallel(url, 8), 1, "{url}");
        }
    }
}

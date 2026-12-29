//! Pemilik keadaan semua unduhan. Hanya aksi pengguna dan error permanen yang mengakhiri unduhan;
//! error lain berujung coba ulang otomatis.
use crate::db::TaskStore;
use crate::engine::{is_ytdlp_job, uses_ytdlp, Engine};
use crate::fsutil::*;
use crate::model::*;
use crate::proc;
use crate::settings::{Settings, SettingsStore};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::Duration;
use tokio::sync::{broadcast, mpsc};

const LOG: &str = "manager";
const TICK: Duration = Duration::from_secs(1);
const PERSIST_EVERY_TICKS: u64 = 5;
const LIMITED_RETRY_MAX: u32 = 8;
const RESTART_MAX: u32 = 3;
const HISTORY_LEN: usize = 40;

#[derive(Debug, Clone, PartialEq, Eq)]
enum Job {
    None,
    /// Sedang diserahkan ke engine.
    Starting,
    Running(String),
}

struct Entry {
    task: StoredTask,
    live: Live,
    job: Job,
    /// Naik setiap job dimulai atau dilepas; start_job yang tertinggal mengenali dirinya dari sini.
    seq: u64,
    restarts: u32,
    dirty: bool,
    torrent: Option<String>,
}

impl Entry {
    fn new(task: StoredTask, torrent: Option<String>) -> Self {
        Self { task, live: Live::default(), job: Job::None, seq: 0, restarts: 0, dirty: false, torrent }
    }

    fn uses_ytdlp(&self) -> bool {
        uses_ytdlp(&self.task.url, self.task.headers.as_ref())
    }

    fn path(&self) -> Option<PathBuf> {
        safe_join(&self.task.dir, &self.task.filename)
    }

    fn backup(&self) -> PathBuf {
        Path::new(&self.task.dir).join(format!(".downnux-{}.bak", self.task.id))
    }

    fn delete_partial(&self) {
        let Some(p) = self.path() else { return };
        unlink_quiet(&p);
        unlink_quiet(&p.with_file_name(format!("{}.aria2", self.task.filename)));
        if self.uses_ytdlp() {
            delete_ytdlp_partials(Path::new(&self.task.dir), &self.task.filename);
        }
    }

    fn has_placeholder_name(&self) -> bool {
        let n = &self.task.filename;
        matches!(n.as_str(), "" | "video.mp4" | "audio.mp3") || !n.contains('.')
    }

    fn set_name_from(&mut self, path: &str) {
        // Torrent multi-file: yang dicatat foldernya, bukan file pertamanya.
        let inside = Path::new(path).strip_prefix(&self.task.dir).ok().and_then(|p| p.components().next());
        let name = inside.and_then(|c| c.as_os_str().to_str()).unwrap_or_else(|| base_name(path));
        if !name.is_empty() && !name.starts_with("[METADATA]") {
            self.task.filename = name.to_owned();
        }
    }
}

struct Inner {
    entries: Vec<Entry>,
    store: TaskStore,
}

impl Inner {
    fn find(&mut self, id: &str) -> RpcResult<&mut Entry> {
        self.entries
            .iter_mut()
            .find(|e| e.task.id == id)
            .ok_or_else(|| RpcError::new("NOT_FOUND", format!("Download {id} tidak ditemukan")))
    }
}

pub struct Manager {
    inner: Mutex<Inner>,
    engine: Engine,
    settings: Arc<SettingsStore>,
    /// Event untuk GUI, sudah dalam bentuk JSON.
    events: broadcast::Sender<axum::extract::ws::Utf8Bytes>,
}

pub fn now() -> i64 {
    chrono::Utc::now().timestamp_millis()
}

impl Manager {
    pub fn new(store: TaskStore, engine: Engine, settings: Arc<SettingsStore>) -> Result<Arc<Self>, String> {
        let auto_resume = settings.get().auto_resume_on_start;
        let entries = store
            .all()?
            .into_iter()
            .map(|mut t| {
                // Terputus karena crash, reboot, atau dimatikan paksa.
                if matches!(t.status, Status::Downloading | Status::Retrying | Status::Merging) {
                    t.status = if auto_resume { Status::Queued } else { Status::Paused };
                    store.upsert(&t);
                }
                Entry::new(t, None)
            })
            .collect();
        Ok(Arc::new(Self {
            inner: Mutex::new(Inner { entries, store }),
            engine,
            settings,
            events: broadcast::channel(256).0,
        }))
    }

    /// Mulai mengerjakan antrean. Dipanggil setelah engine siap.
    pub fn run(self: &Arc<Self>, mut engine_restarted: mpsc::UnboundedReceiver<()>) {
        self.schedule(&mut self.lock());
        let this = self.clone();
        tokio::spawn(async move {
            let mut timer = tokio::time::interval(TICK);
            timer.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Delay);
            for n in 1u64.. {
                tokio::select! {
                    _ = timer.tick() => this.tick(n % PERSIST_EVERY_TICKS == 0).await,
                    Some(()) = engine_restarted.recv() => this.on_engine_restarted(),
                }
            }
        });
    }

    pub fn engine(&self) -> &Engine {
        &self.engine
    }

    pub fn subscribe(&self) -> broadcast::Receiver<axum::extract::ws::Utf8Bytes> {
        self.events.subscribe()
    }

    fn lock(&self) -> MutexGuard<'_, Inner> {
        self.inner.lock().unwrap_or_else(|e| e.into_inner())
    }

    // --- Aksi pengguna ---------------------------------------------------------------------

    pub fn list(&self) -> RpcResult {
        let inner = self.lock();
        let list: Vec<_> = inner.entries.iter().map(public).collect();
        Ok(serde_json::to_value(list)?)
    }

    pub fn statuses(&self) -> Vec<(String, Status)> {
        self.lock().entries.iter().map(|e| (e.task.id.clone(), e.task.status)).collect()
    }

    pub fn get(&self, id: &str) -> RpcResult {
        Ok(serde_json::to_value(public(self.lock().find(id)?))?)
    }

    pub fn add(self: &Arc<Self>, input: AddTask) -> RpcResult {
        input.validate()?;
        let s = self.settings.get();
        let dir = input.dir.as_deref().filter(|d| !d.is_empty()).map_or_else(|| self.settings.download_dir(), PathBuf::from);
        let dir = resolve_target_dir(&dir).map_err(|e| RpcError::bad(e.to_string()))?;

        let mut headers = input.headers.unwrap_or_default();
        headers.user_agent.get_or_insert_with(|| USER_AGENT.into());
        if headers.referer.is_none() {
            headers.referer = crate::media::http_url(&input.url).map(|u| format!("{}/", u.origin().ascii_serialization()));
        }

        let mut inner = self.lock();
        let mut filename = input.filename.as_deref().map(sanitize_filename).unwrap_or_default();
        if !filename.is_empty() && uses_ytdlp(&input.url, Some(&headers)) {
            // yt-dlp menganggap file bernama sama "sudah diunduh", padahal videonya bisa berbeda.
            filename = unique_name(&dir, &shorten_stem(&filename), |n| {
                inner.entries.iter().any(|e| {
                    !e.task.status.is_final()
                        && Path::new(&e.task.dir) == dir
                        && e.task.filename.to_lowercase() == n.to_lowercase()
                })
            });
        }
        let task = StoredTask {
            id: uuid::Uuid::new_v4().to_string(),
            url: input.url,
            dir: dir.to_string_lossy().into_owned(),
            filename,
            status: if input.start { Status::Queued } else { Status::Paused },
            total_bytes: 0,
            completed_bytes: 0,
            connections: input.connections.unwrap_or(s.default_connections),
            source: input.source,
            headers: Some(headers),
            retry_count: 0,
            error: None,
            created_at: now(),
            updated_at: now(),
            completed_at: None,
        };
        crate::info!(LOG, "Tambah {} {}", task.id, task.url);
        if s.notify_on_start {
            let body = if task.filename.is_empty() { &task.url } else { &task.filename };
            proc::notify(tr(&s, "DownNux Manager · Download Started", "DownNux Manager · Unduhan Dimulai"), body);
        }
        inner.store.upsert(&task);
        inner.entries.push(Entry::new(task, input.torrent_base64));
        let entry = inner.entries.last().expect("baru ditambahkan");
        let result = serde_json::to_value(public(entry))?;
        self.emit(entry);
        self.schedule(&mut inner);
        Ok(result)
    }

    pub async fn pause(self: &Arc<Self>, id: &str) -> RpcResult {
        match self.lock().find(id)?.task.status {
            Status::Paused => return self.get(id),
            s if s.is_final() => return Err(RpcError::state(format!("Tidak bisa jeda download berstatus {}", label(s)))),
            _ => {}
        }
        self.release_job(id).await;
        self.finish_action(id, |this, inner, i| this.set_status(inner, i, Status::Paused))
    }

    pub fn resume(self: &Arc<Self>, id: &str) -> RpcResult {
        let mut inner = self.lock();
        let e = inner.find(id)?;
        match e.task.status {
            Status::Paused | Status::Failed => {
                e.task.retry_count = 0;
                e.task.error = None;
                e.restarts = 0;
                let i = index(&inner, id)?;
                self.set_status(&mut inner, i, Status::Queued);
                self.schedule(&mut inner);
            }
            s if s.is_running() => {}
            s => return Err(RpcError::state(format!("Tidak bisa melanjutkan download berstatus {}", label(s)))),
        }
        Ok(serde_json::to_value(public(inner.find(id)?))?)
    }

    pub async fn cancel(self: &Arc<Self>, id: &str, keep_partial: bool) -> RpcResult {
        match self.lock().find(id)?.task.status {
            Status::Canceled => return self.get(id),
            Status::Completed => return Err(RpcError::state("Download sudah selesai; gunakan hapus.")),
            _ => {}
        }
        self.release_job(id).await;
        self.finish_action(id, |this, inner, i| {
            if this.restore_backup(inner, i, "Perbaikan dibatalkan; file lama dipulihkan.") {
                return;
            }
            if !keep_partial {
                inner.entries[i].delete_partial();
            }
            this.set_status(inner, i, Status::Canceled);
        })
    }

    pub async fn remove(self: &Arc<Self>, id: &str, delete_file: bool) -> RpcResult {
        let unfinished = !self.lock().find(id)?.task.status.is_final();
        self.release_job(id).await;
        let mut inner = self.lock();
        let i = index(&inner, id)?;
        if unfinished {
            inner.entries[i].delete_partial();
            if !delete_file {
                self.restore_backup(&mut inner, i, "");
            }
        }
        let e = inner.entries.remove(i);
        if delete_file {
            unlink_quiet(&e.backup());
            e.delete_partial();
        }
        inner.store.delete(id);
        self.send(json!({"event": "task.removed", "data": {"id": id}}));
        self.schedule(&mut inner);
        Ok(json!({"ok": true}))
    }

    pub async fn pause_all(self: &Arc<Self>) -> usize {
        let ids: Vec<_> = self.statuses().into_iter().filter(|(_, s)| s.is_running()).map(|(id, _)| id).collect();
        // Turunkan dulu semua antrean, supaya slot yang kosong tidak langsung terisi lagi.
        {
            let mut inner = self.lock();
            for i in 0..inner.entries.len() {
                if inner.entries[i].task.status == Status::Queued && inner.entries[i].job == Job::None {
                    self.set_status(&mut inner, i, Status::Paused);
                }
            }
        }
        for id in &ids {
            let _ = self.pause(id).await;
        }
        ids.len()
    }

    pub fn resume_all(self: &Arc<Self>) -> usize {
        let paused = self.statuses().into_iter().filter(|(_, s)| *s == Status::Paused);
        paused.filter(|(id, _)| self.resume(id).is_ok()).count()
    }

    /// Unduh ulang dari nol. File yang sudah selesai disisihkan dan baru dihapus setelah unduhan
    /// baru berhasil, jadi perbaikan yang gagal tidak menghilangkan file pengguna.
    pub async fn repair(self: &Arc<Self>, id: &str) -> RpcResult {
        {
            let mut inner = self.lock();
            let e = inner.find(id)?;
            if let Some(p) = e.path().filter(|p| e.task.status == Status::Completed && p.exists()) {
                std::fs::rename(&p, e.backup())
                    .map_err(|err| RpcError::state(format!("File sedang dipakai atau tidak bisa dipindahkan: {err}")))?;
            }
        }
        self.release_job(id).await;
        self.finish_action(id, |this, inner, i| {
            let e = &mut inner.entries[i];
            crate::info!(LOG, "Unduh ulang {} ({})", e.task.id, e.task.filename);
            e.delete_partial();
            e.live = Live::default();
            e.restarts = 0;
            e.task.completed_bytes = 0;
            e.task.retry_count = 0;
            e.task.error = None;
            e.task.completed_at = None;
            this.set_status(inner, i, Status::Queued);
        })
    }

    /// Buka file hasil, atau foldernya jika filenya tidak ada.
    pub fn open(&self, id: &str, folder: bool) -> RpcResult {
        let mut inner = self.lock();
        open_entry(inner.find(id)?, folder);
        Ok(json!({"ok": true}))
    }

    pub async fn on_settings_changed(self: &Arc<Self>) {
        self.schedule(&mut self.lock());
        self.engine.aria2.apply_speed_limit().await;
    }

    /// Simpan semua progres. Status "downloading" dibiarkan supaya dilanjutkan saat daemon hidup lagi.
    pub fn persist(&self) {
        let inner = self.lock();
        for e in &inner.entries {
            inner.store.upsert(&e.task);
        }
    }

    // --- Mesin keadaan ----------------------------------------------------------------------

    /// Terapkan perubahan setelah job dilepas, lalu isi slot yang kosong.
    fn finish_action(self: &Arc<Self>, id: &str, f: impl FnOnce(&Self, &mut Inner, usize)) -> RpcResult {
        let mut inner = self.lock();
        let i = index(&inner, id)?;
        f(self, &mut inner, i);
        let result = serde_json::to_value(public(&inner.entries[i]))?;
        self.schedule(&mut inner);
        Ok(result)
    }

    fn schedule(self: &Arc<Self>, inner: &mut Inner) {
        let max = self.settings.get().max_concurrent as usize;
        let running = inner.entries.iter().filter(|e| e.job != Job::None).count();
        for _ in running..max {
            let next = inner.entries.iter().enumerate().filter(|(_, e)| e.task.status == Status::Queued && e.job == Job::None);
            let Some(i) = next.min_by_key(|(_, e)| e.task.created_at).map(|(i, _)| i) else { return };
            let e = &mut inner.entries[i];
            e.job = Job::Starting;
            e.seq += 1;
            let (id, seq) = (e.task.id.clone(), e.seq);
            let spec = JobSpec {
                url: e.task.url.clone(),
                dir: e.task.dir.clone(),
                filename: e.task.filename.clone(),
                connections: e.task.connections,
                headers: e.task.headers.clone().unwrap_or_default(),
                torrent_base64: e.torrent.clone(),
            };
            self.set_status(inner, i, Status::Downloading);
            let this = self.clone();
            tokio::spawn(async move { this.start_job(id, seq, spec).await });
        }
    }

    async fn start_job(self: Arc<Self>, id: String, seq: u64, spec: JobSpec) {
        let result = self.engine.add(&spec).await;
        let stale_job = {
            let mut inner = self.lock();
            match (inner.entries.iter().position(|e| e.task.id == id && e.seq == seq), result) {
                (Some(i), Ok(job)) => {
                    let e = &mut inner.entries[i];
                    if let Some(p) = self.engine.ytdlp.path(&job).filter(|_| e.has_placeholder_name()) {
                        e.set_name_from(&p);
                        e.dirty = true;
                    }
                    e.job = Job::Running(job);
                    self.emit(&inner.entries[i]);
                    None
                }
                (Some(i), Err(err)) => {
                    inner.entries[i].job = Job::None;
                    self.handle_error(&mut inner, i, err);
                    None
                }
                // Pengguna menjeda atau membatalkan selama job dibuat.
                (None, Ok(job)) => Some(job),
                (None, Err(_)) => None,
            }
        };
        if let Some(job) = stale_job {
            self.engine.stop_job(&job).await;
        }
    }

    /// Lepaskan job engine; file parsial tetap ada.
    async fn release_job(&self, id: &str) {
        let job = {
            let mut inner = self.lock();
            let Ok(e) = inner.find(id) else { return };
            e.seq += 1;
            e.live.next_retry_at = None;
            e.live.speed = 0;
            e.live.active_connections = 0;
            std::mem::replace(&mut e.job, Job::None)
        };
        if let Job::Running(job) = job {
            self.engine.stop_job(&job).await;
        }
    }

    async fn tick(self: &Arc<Self>, persist: bool) {
        let jobs: Vec<String> = {
            let mut inner = self.lock();
            let time = now();
            for i in 0..inner.entries.len() {
                let e = &inner.entries[i];
                if e.task.status == Status::Retrying && e.live.next_retry_at.is_some_and(|at| at <= time) {
                    self.set_status(&mut inner, i, Status::Queued);
                }
            }
            self.schedule(&mut inner);
            inner.entries.iter().filter_map(|e| if let Job::Running(j) = &e.job { Some(j.clone()) } else { None }).collect()
        };
        let statuses = if jobs.is_empty() { vec![] } else { self.engine.status_many(jobs).await };
        let mut inner = self.lock();
        for (job, status) in statuses {
            // Job bisa sudah berganti selama permintaan berjalan, mis. pengguna menekan jeda.
            let job = Job::Running(job);
            if let Some(i) = inner.entries.iter().position(|e| e.job == job) {
                self.apply_status(&mut inner, i, status);
            }
        }
        if persist {
            let Inner { entries, store } = &mut *inner;
            for e in entries.iter_mut().filter(|e| e.dirty) {
                store.upsert(&e.task);
                e.dirty = false;
            }
        }
    }

    fn apply_status(self: &Arc<Self>, inner: &mut Inner, i: usize, status: Option<JobStatus>) {
        let e = &mut inner.entries[i];
        let Some(s) = status.filter(|s| s.state != JobState::Gone) else {
            // Engine tidak mengenal job ini lagi: mulai lagi dari file kontrolnya.
            e.job = Job::None;
            self.set_status(inner, i, Status::Queued);
            self.schedule(inner);
            return;
        };
        if !s.path.is_empty() && e.has_placeholder_name() {
            e.set_name_from(&s.path);
        }
        let t = &mut e.task;
        if s.total > 0 {
            t.total_bytes = s.total;
        }
        if s.completed > t.completed_bytes {
            t.retry_count = 0; // koneksi pulih
        }
        t.completed_bytes = s.completed;
        t.updated_at = now();
        e.dirty = true;
        let live = &mut e.live;
        live.speed = s.speed;
        live.active_connections = s.connections;
        (live.fragments_done, live.fragment_count) = s.fragments;
        live.speed_history.push(s.speed);
        if live.speed_history.len() > HISTORY_LEN {
            live.speed_history.remove(0);
        }
        if let Some(tor) = s.torrent {
            live.is_torrent = tor.is_torrent || t.url.starts_with("magnet:?") || t.url.ends_with(".torrent");
            live.upload_speed = tor.upload_speed;
            live.upload_bytes = tor.upload_bytes;
            live.num_seeders = tor.num_seeders;
            live.piece_length = tor.piece_length;
            live.num_pieces = tor.num_pieces;
            live.bitfield = tor.bitfield;
        }
        // Metadata magnet selesai: lanjut ke unduhan isinya.
        if let Some(next) = s.followed_by.filter(|_| s.state != JobState::Error) {
            e.job = Job::Running(next);
            return;
        }
        match s.state {
            JobState::Active => self.emit(&inner.entries[i]),
            JobState::Complete => {
                e.job = Job::None;
                e.restarts = 0;
                if let Some(p) = &s.final_path {
                    e.task.filename = Path::new(p).file_name().map_or(String::new(), |n| n.to_string_lossy().into_owned());
                }
                let t = &mut e.task;
                t.completed_at = Some(now());
                t.error = None;
                if t.total_bytes > 0 {
                    t.completed_bytes = t.total_bytes;
                }
                crate::info!(LOG, "Selesai {} {}", t.id, t.filename);
                if e.path().is_some_and(|p| p.exists()) {
                    unlink_quiet(&e.backup());
                }
                self.set_status(inner, i, Status::Completed);
                self.notify_completed(&inner.entries[i]);
                self.schedule(inner);
            }
            JobState::Error => {
                e.job = Job::None;
                let err = s.error.unwrap_or_else(|| JobError::new("unknown", "Error tidak dikenal", ErrorKind::Limited));
                self.handle_error(inner, i, err);
            }
            JobState::Gone => unreachable!("sudah disaring di atas"),
        }
    }

    fn handle_error(self: &Arc<Self>, inner: &mut Inner, i: usize, err: JobError) {
        let e = &mut inner.entries[i];
        crate::warning!(LOG, "Error {} [{:?}] {}: {}", e.task.id, err.kind, err.code, err.message);
        match err.kind {
            ErrorKind::Fatal => self.fail(inner, i, err.code, err.message),
            ErrorKind::Restart if e.restarts >= RESTART_MAX => {
                self.fail(inner, i, err.code, format!("{} (gagal memulai ulang {RESTART_MAX}x)", err.message));
            }
            ErrorKind::Restart => {
                e.restarts += 1;
                e.delete_partial();
                e.task.completed_bytes = 0;
                self.set_status(inner, i, Status::Queued);
            }
            ErrorKind::Limited if e.task.retry_count >= LIMITED_RETRY_MAX => self.fail(inner, i, err.code, err.message),
            ErrorKind::Limited | ErrorKind::Transient => {
                e.task.retry_count += 1;
                // 2, 4, 8, ... sampai 60 detik, sedikit diacak supaya tidak serentak.
                let delay = (2000i64 << (e.task.retry_count - 1).min(5)).min(60_000);
                e.live.next_retry_at = Some(now() + delay + i64::from(uuid::Uuid::new_v4().as_bytes()[0]) * 2);
                e.task.error = Some(TaskError { code: err.code, message: err.message });
                self.set_status(inner, i, Status::Retrying);
            }
        }
        self.schedule(inner);
    }

    fn fail(&self, inner: &mut Inner, i: usize, code: String, message: String) {
        if !self.restore_backup(inner, i, &format!("Perbaikan gagal, file lama dipulihkan: {message}")) {
            inner.entries[i].task.error = Some(TaskError { code, message });
            self.set_status(inner, i, Status::Failed);
        }
    }

    /// Kembalikan file lama setelah perbaikan gagal. false = tidak ada yang perlu dipulihkan.
    fn restore_backup(&self, inner: &mut Inner, i: usize, reason: &str) -> bool {
        let e = &mut inner.entries[i];
        let backup = e.backup();
        let Some(p) = e.path().filter(|_| backup.exists()) else { return false };
        e.delete_partial();
        let (status, message) = match std::fs::rename(&backup, &p) {
            Ok(()) => {
                let size = std::fs::metadata(&p).map_or(0, |m| m.len());
                e.task.total_bytes = size;
                e.task.completed_bytes = size;
                e.task.completed_at = Some(now());
                (Status::Completed, reason.to_owned())
            }
            Err(err) => {
                crate::error!(LOG, "Gagal memulihkan {}: {err}", backup.display());
                (Status::Failed, format!("{reason} File lama masih tersimpan di {}", backup.display()))
            }
        };
        e.task.error = Some(TaskError { code: "repair".into(), message });
        self.set_status(inner, i, status);
        true
    }

    fn on_engine_restarted(self: &Arc<Self>) {
        crate::warning!(LOG, "aria2 dinyalakan ulang; unduhan aktifnya dimulai lagi.");
        let mut inner = self.lock();
        for i in 0..inner.entries.len() {
            let e = &mut inner.entries[i];
            if matches!(&e.job, Job::Running(j) if !is_ytdlp_job(j)) {
                e.seq += 1;
                e.job = Job::None;
                self.set_status(&mut inner, i, Status::Queued);
            }
        }
        self.schedule(&mut inner);
    }

    fn set_status(&self, inner: &mut Inner, i: usize, status: Status) {
        let e = &mut inner.entries[i];
        if status != Status::Downloading {
            e.live.speed = 0;
            e.live.active_connections = 0;
        }
        if status != Status::Retrying {
            e.live.next_retry_at = None;
        }
        e.task.status = status;
        e.task.updated_at = now();
        e.dirty = false;
        inner.store.upsert(&inner.entries[i].task);
        self.emit(&inner.entries[i]);
    }

    fn notify_completed(&self, e: &Entry) {
        let s = self.settings.get();
        if s.notify_on_complete {
            proc::notify(tr(&s, "DownNux Manager · Download Completed", "DownNux Manager · Unduhan Selesai"), &e.task.filename);
        }
        match s.on_complete_action.as_str() {
            "openFolder" => open_entry(e, true),
            "openFile" => open_entry(e, false),
            _ => {}
        }
    }

    fn emit(&self, e: &Entry) {
        self.send(json!({"event": "task.updated", "data": public(e)}));
    }

    fn send(&self, event: Value) {
        // Error berarti tidak ada GUI yang tersambung.
        let _ = self.events.send(event.to_string().into());
    }
}

fn open_entry(e: &Entry, folder: bool) {
    match e.path().filter(|p| p.exists()) {
        Some(p) if folder => proc::reveal(&p),
        Some(p) => proc::open_path(&p),
        None => proc::open_path(Path::new(&e.task.dir)),
    }
}

fn index(inner: &Inner, id: &str) -> RpcResult<usize> {
    let found = inner.entries.iter().position(|e| e.task.id == id);
    found.ok_or_else(|| RpcError::new("NOT_FOUND", format!("Download {id} tidak ditemukan")))
}

fn public(e: &Entry) -> PublicTask<'_> {
    PublicTask {
        task: &e.task,
        live: &e.live,
        is_media: crate::engine::uses_ytdlp(&e.task.url, e.task.headers.as_ref()),
    }
}

fn label(s: Status) -> String {
    format!("{s:?}").to_lowercase()
}

fn tr<'a>(s: &Settings, en: &'a str, id: &'a str) -> &'a str {
    if s.language == "en" { en } else { id }
}

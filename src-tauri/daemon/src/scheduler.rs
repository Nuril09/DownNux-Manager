use crate::model::{RpcError, RpcResult, Status};
use crate::settings::{load_json, merge, save_json};
use chrono::{DateTime, Datelike, Local, TimeZone, Timelike};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Mode {
    Once,
    Recurring,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum FinishAction {
    None,
    Quit,
    Sleep,
    Shutdown,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Config {
    pub enabled: bool,
    pub mode: Mode,
    /// "HH:mm"
    pub start_time: String,
    /// "HH:mm", atau null = tanpa batas.
    pub stop_time: Option<String>,
    /// 0 = Minggu.
    pub days_of_week: Vec<u32>,
    pub max_simultaneous: usize,
    pub on_finish_action: FinishAction,
}

impl Default for Config {
    fn default() -> Self {
        Self {
            enabled: false,
            mode: Mode::Recurring,
            start_time: "01:00".into(),
            stop_time: Some("06:00".into()),
            days_of_week: (0..7).collect(),
            max_simultaneous: 1,
            on_finish_action: FinishAction::None,
        }
    }
}

fn minutes(hhmm: &str) -> u32 {
    let mut parts = hhmm.split(':').map(|p| p.trim().parse::<u32>().unwrap_or(0));
    parts.next().unwrap_or(0) * 60 + parts.next().unwrap_or(0)
}

/// Apakah `now` berada di dalam jam jadwal. Rentang boleh melewati tengah malam.
pub fn is_in_window<Tz: TimeZone>(cfg: &Config, now: &DateTime<Tz>) -> bool {
    let current = now.hour() * 60 + now.minute();
    let weekday = now.weekday().num_days_from_sunday();
    let today = cfg.days_of_week.contains(&weekday);
    let start = minutes(&cfg.start_time);
    let Some(stop) = cfg.stop_time.as_deref().filter(|s| !s.is_empty()).map(minutes) else {
        return today && current >= start;
    };
    if start <= stop {
        return today && current >= start && current < stop;
    }
    // Lewat tengah malam, mis. 23:00-06:00: bagian dini hari milik jadwal hari sebelumnya.
    let yesterday = cfg.days_of_week.contains(&((weekday + 6) % 7));
    (today && current >= start) || (yesterday && current < stop)
}

#[derive(Debug, PartialEq, Eq)]
pub enum Action {
    Resume(String),
    Pause(String),
    Finish(FinishAction),
}

#[derive(Default)]
struct State {
    in_window: bool,
    /// Ada unduhan yang berjalan pada jadwal ini. Tanpa ini aksi pasca-selesai tidak boleh jalan.
    saw_work: bool,
    /// Dijalankan oleh scheduler, jadi dijeda lagi saat jam jadwal berakhir.
    started: HashSet<String>,
    /// Dijeda pengguna selama jadwal berjalan, jadi tidak dilanjutkan sampai jadwal berikutnya.
    held: HashSet<String>,
}

type Tasks = [(String, Status)];

impl State {
    fn tick(&mut self, cfg: &Config, in_window: bool, tasks: &Tasks) -> Vec<Action> {
        if cfg.enabled && in_window {
            self.in_window = true;
            return self.process_queue(cfg, tasks);
        }
        let pause = cfg.enabled && self.in_window;
        let started = std::mem::take(self).started;
        tasks
            .iter()
            .filter(|(id, s)| pause && s.is_running() && started.contains(id))
            .map(|(id, _)| Action::Pause(id.clone()))
            .collect()
    }

    fn process_queue(&mut self, cfg: &Config, tasks: &Tasks) -> Vec<Action> {
        let running = tasks.iter().filter(|(_, s)| s.is_running()).count();
        let waiting: Vec<_> =
            tasks.iter().filter(|(id, s)| *s == Status::Paused && !self.held.contains(id)).map(|(id, _)| id.clone()).collect();
        if running > 0 || !waiting.is_empty() {
            self.saw_work = true;
            let room = cfg.max_simultaneous.saturating_sub(running);
            return waiting
                .into_iter()
                .take(room)
                .map(|id| {
                    self.started.insert(id.clone());
                    Action::Resume(id)
                })
                .collect();
        }
        if std::mem::take(&mut self.saw_work) { vec![Action::Finish(cfg.on_finish_action)] } else { vec![] }
    }
}

pub struct Scheduler {
    file: PathBuf,
    inner: Mutex<(Config, State)>,
}

impl Scheduler {
    pub fn open(config_dir: &Path) -> Self {
        let file = config_dir.join("scheduler.json");
        let cfg = load_json(&file);
        Self { file, inner: Mutex::new((cfg, State::default())) }
    }

    pub fn config(&self) -> Config {
        self.inner.lock().unwrap().0.clone()
    }

    pub fn update(&self, patch: Value) -> RpcResult<Config> {
        let mut inner = self.inner.lock().unwrap();
        let next: Config = merge(&inner.0, patch)?;
        if next.days_of_week.iter().any(|d| *d > 6) || !(1..=10).contains(&next.max_simultaneous) {
            return Err(RpcError::bad("daysOfWeek harus 0-6 dan maxSimultaneous 1-10"));
        }
        save_json(&self.file, &next)?;
        inner.0 = next.clone();
        Ok(next)
    }

    pub fn tick(&self, tasks: &Tasks) -> Vec<Action> {
        let mut inner = self.inner.lock().unwrap();
        let (cfg, state) = &mut *inner;
        let was_in_window = state.in_window;
        let actions = state.tick(cfg, is_in_window(cfg, &Local::now()), tasks);
        // Jadwal sekali jalan selesai: matikan supaya tidak terulang besok.
        let ended = was_in_window && !state.in_window;
        if cfg.enabled && cfg.mode == Mode::Once && (ended || matches!(actions[..], [Action::Finish(_)])) {
            cfg.enabled = false;
            if let Err(e) = save_json(&self.file, cfg) {
                crate::warning!("scheduler", "Gagal menyimpan jadwal: {}", e.message);
            }
        }
        actions
    }

    pub fn run_now(&self, tasks: &Tasks) -> Vec<Action> {
        let mut inner = self.inner.lock().unwrap();
        let (cfg, state) = &mut *inner;
        state.held.clear();
        state.process_queue(cfg, tasks)
    }

    pub fn on_user_pause(&self, ids: &[String]) {
        let state = &mut self.inner.lock().unwrap().1;
        for id in ids {
            state.started.remove(id);
            if state.in_window {
                state.held.insert(id.clone());
            }
        }
    }

    pub fn on_user_resume(&self, ids: &[String]) {
        let state = &mut self.inner.lock().unwrap().1;
        for id in ids {
            state.held.remove(id);
            state.started.remove(id);
        }
    }
}

/// Perintah sistem untuk tidur atau mati. None jika tidak ada yang perlu dijalankan.
pub fn power_command(action: FinishAction) -> Option<(&'static str, &'static [&'static str])> {
    let sleep = match action {
        FinishAction::Sleep => true,
        FinishAction::Shutdown => false,
        _ => return None,
    };
    Some(match (std::env::consts::OS, sleep) {
        ("windows", true) => ("rundll32.exe", &["powrprof.dll,SetSuspendState", "0,1,0"]),
        ("windows", false) => ("shutdown.exe", &["/s", "/t", "10"]),
        ("macos", true) => ("pmset", &["sleepnow"]),
        ("macos", false) => ("osascript", &["-e", "tell app \"System Events\" to shut down"]),
        (_, true) => ("systemctl", &["suspend"]),
        (_, false) => ("systemctl", &["poweroff"]),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use Status::*;

    fn cfg() -> Config {
        Config { enabled: true, on_finish_action: FinishAction::Shutdown, ..Default::default() }
    }
    fn tasks(list: &[(&str, Status)]) -> Vec<(String, Status)> {
        list.iter().map(|(id, s)| (id.to_string(), *s)).collect()
    }

    #[test]
    fn old_finished_tasks_never_trigger_shutdown() {
        let mut s = State::default();
        for _ in 0..2 {
            assert_eq!(s.tick(&cfg(), true, &tasks(&[("a", Completed)])), []);
        }
    }

    #[test]
    fn finish_action_runs_once_after_real_work() {
        let mut s = State::default();
        assert_eq!(s.tick(&cfg(), true, &tasks(&[("a", Paused)])), [Action::Resume("a".into())]);
        assert_eq!(s.tick(&cfg(), true, &tasks(&[("a", Completed)])), [Action::Finish(FinishAction::Shutdown)]);
        assert_eq!(s.tick(&cfg(), true, &tasks(&[("a", Completed)])), []);
    }

    #[test]
    fn window_end_pauses_only_scheduled_tasks() {
        let mut s = State::default();
        s.tick(&cfg(), true, &tasks(&[("a", Paused)]));
        let running = tasks(&[("a", Downloading), ("user", Downloading)]);
        assert_eq!(s.tick(&cfg(), false, &running), [Action::Pause("a".into())]);
        assert_eq!(s.tick(&cfg(), false, &running), []);
    }

    #[test]
    fn manual_pause_is_respected() {
        let dir = std::env::temp_dir().join(format!("downnux-sched-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        let s = Scheduler::open(&dir);
        s.inner.lock().unwrap().1.in_window = true;
        s.on_user_pause(&["a".into()]);
        assert_eq!(s.inner.lock().unwrap().1.tick(&cfg(), true, &tasks(&[("a", Paused)])), []);
        s.on_user_resume(&["a".into()]);
        assert_eq!(s.inner.lock().unwrap().1.tick(&cfg(), true, &tasks(&[("a", Paused)])).len(), 1);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn overnight_window_belongs_to_its_start_day() {
        let c = Config { start_time: "23:00".into(), days_of_week: vec![0], ..cfg() };
        let at = |d, h| chrono::Utc.with_ymd_and_hms(2026, 1, d, h, 30, 0).unwrap();
        assert!(is_in_window(&c, &at(4, 23))); // Minggu malam
        assert!(is_in_window(&c, &at(5, 2))); // Senin dini hari
        assert!(!is_in_window(&c, &at(4, 2))); // Minggu dini hari
    }
}

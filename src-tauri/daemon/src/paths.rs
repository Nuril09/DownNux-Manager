//! Lokasi file aplikasi. UNDUH_HOME menimpa semuanya ke satu folder (dipakai tes).
use std::env;
use std::path::{Path, PathBuf};

const APP_ID: &str = "downnux";

pub struct AppPaths {
    pub config: PathBuf,
    pub data: PathBuf,
    pub state: PathBuf,
    pub runtime: PathBuf,
}

impl AppPaths {
    pub fn detect() -> Self {
        if let Some(root) = env_path("UNDUH_HOME") {
            let root = std::path::absolute(&root).unwrap_or(root);
            return Self {
                config: root.join("config"),
                data: root.join("data"),
                state: root.join("state"),
                runtime: root.join("run"),
            };
        }
        let home = home();
        if cfg!(windows) {
            let roaming = env_path("APPDATA").unwrap_or_else(|| home.join("AppData/Roaming"));
            let local = env_path("LOCALAPPDATA").unwrap_or_else(|| home.join("AppData/Local"));
            Self {
                config: roaming.join(APP_ID),
                data: local.join(APP_ID),
                state: local.join(APP_ID).join("state"),
                runtime: env::temp_dir().join(APP_ID),
            }
        } else if cfg!(target_os = "macos") {
            let support = home.join("Library/Application Support").join(APP_ID);
            Self {
                config: support.clone(),
                data: support,
                state: home.join("Library/Caches").join(APP_ID),
                runtime: env::temp_dir().join(APP_ID),
            }
        } else {
            let xdg = |var: &str, fallback: &str| env_path(var).unwrap_or_else(|| home.join(fallback)).join(APP_ID);
            Self {
                config: xdg("XDG_CONFIG_HOME", ".config"),
                data: xdg("XDG_DATA_HOME", ".local/share"),
                state: xdg("XDG_STATE_HOME", ".local/state"),
                runtime: match env_path("XDG_RUNTIME_DIR") {
                    Some(d) => d.join(APP_ID),
                    None => env::temp_dir().join(format!("{APP_ID}-{}", uid())),
                },
            }
        }
    }

    pub fn socket(&self) -> PathBuf {
        self.runtime.join("daemon.sock")
    }
    pub fn db(&self) -> PathBuf {
        self.data.join("state.db")
    }
    /// Program yang diperbarui dari dalam aplikasi. Folder aplikasinya sendiri bisa tidak boleh ditulis.
    pub fn bin(&self) -> PathBuf {
        self.data.join("bin")
    }
    pub fn logs(&self) -> PathBuf {
        self.state.join("logs")
    }

    pub fn create(&self) -> std::io::Result<()> {
        for d in [&self.config, &self.data, &self.state, &self.runtime, &self.logs()] {
            private_dir(d)?;
        }
        Ok(())
    }
}

#[cfg(unix)]
fn uid() -> u32 {
    // SAFETY: getuid tidak punya prasyarat dan tidak pernah gagal.
    unsafe { libc::getuid() }
}
#[cfg(not(unix))]
fn uid() -> u32 {
    0
}

fn env_path(name: &str) -> Option<PathBuf> {
    env::var_os(name).filter(|v| !v.is_empty()).map(PathBuf::from)
}

pub fn home() -> PathBuf {
    env_path(if cfg!(windows) { "USERPROFILE" } else { "HOME" }).unwrap_or_else(|| PathBuf::from("."))
}

/// Buat folder yang hanya bisa dibuka pemiliknya.
pub fn private_dir(dir: &Path) -> std::io::Result<()> {
    let mut b = std::fs::DirBuilder::new();
    b.recursive(true);
    #[cfg(unix)]
    std::os::unix::fs::DirBuilderExt::mode(&mut b, 0o700);
    b.create(dir)
}

/// Tulis file yang hanya bisa dibaca pemiliknya.
pub fn write_private(path: &Path, data: &[u8]) -> std::io::Result<()> {
    use std::io::Write;
    let mut o = std::fs::OpenOptions::new();
    o.write(true).create(true).truncate(true);
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::mode(&mut o, 0o600);
    o.open(path)?.write_all(data)
}

/// Folder Download pengguna dari user-dirs.dirs, atau ~/Downloads.
pub fn user_download_dir() -> PathBuf {
    let home = home();
    let cfg = env_path("XDG_CONFIG_HOME").unwrap_or_else(|| home.join(".config")).join("user-dirs.dirs");
    if let Ok(text) = std::fs::read_to_string(cfg) {
        let dir = text.lines().find_map(|l| l.strip_prefix("XDG_DOWNLOAD_DIR=\"")?.strip_suffix('"'));
        if let Some(dir) = dir.filter(|d| !d.is_empty()) {
            return match dir.strip_prefix("$HOME") {
                Some(rest) => home.join(rest.trim_start_matches('/')),
                None => PathBuf::from(dir),
            };
        }
    }
    home.join("Downloads")
}

/// Cari program pendamping: folder bawaan aplikasi, lokasi umum, lalu PATH.
/// Folder kerja sengaja tidak dicari, supaya program asing di sana tidak ikut dijalankan.
pub fn find_binary(name: &str) -> Option<PathBuf> {
    let file = format!("{name}{}", env::consts::EXE_SUFFIX);
    let mut dirs: Vec<PathBuf> = Vec::new();
    dirs.extend(env_path("DOWNNUX_BIN_DIR"));
    if let Some(exe_dir) = env::current_exe().ok().as_deref().and_then(Path::parent) {
        dirs.push(exe_dir.join("bin"));
        dirs.push(exe_dir.to_path_buf());
    }
    dirs.push(home().join(".local/bin"));
    if cfg!(unix) {
        dirs.extend(["/usr/bin", "/usr/local/bin", "/opt/homebrew/bin"].map(PathBuf::from));
    }
    if let Some(path) = env::var_os("PATH") {
        dirs.extend(env::split_paths(&path).filter(|p| p.is_absolute()));
    }
    dirs.into_iter().map(|d| d.join(&file)).find(|p| p.is_file())
}

//! Menjalankan program luar. Setiap proses engine punya grup sendiri, jadi menghentikannya ikut
//! menghentikan anak-anaknya (yt-dlp.exe adalah pembungkus; ffmpeg proses terpisah).
use std::ffi::OsStr;
use std::path::Path;
use std::process::Stdio;
use std::time::Duration;
use tokio::process::{Child, Command};

pub fn command(bin: impl AsRef<OsStr>) -> Command {
    let mut c = Command::new(bin);
    c.stdin(Stdio::null());
    #[cfg(windows)]
    c.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    c
}

pub use group::Group;

#[cfg(windows)]
mod group {
    use super::*;
    use std::ffi::c_void;
    use windows_sys::Win32::Foundation::{CloseHandle, HANDLE};
    use windows_sys::Win32::System::JobObjects::*;

    /// Job object: seluruh pohon proses mati saat handle ditutup, termasuk jika daemon dimatikan paksa.
    pub struct Group(HANDLE);

    // SAFETY: handle kernel boleh dipakai dari thread mana pun.
    unsafe impl Send for Group {}
    unsafe impl Sync for Group {}

    impl Group {
        pub fn spawn(cmd: &mut Command) -> std::io::Result<(Child, Group)> {
            // SAFETY: argumen null berarti job tanpa nama dengan keamanan default.
            let job = Group(unsafe { CreateJobObjectW(std::ptr::null(), std::ptr::null()) });
            if job.0.is_null() {
                return Err(std::io::Error::last_os_error());
            }
            // SAFETY: struct C yang boleh bernilai nol semua.
            let mut info: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = unsafe { std::mem::zeroed() };
            info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
            let mut child = cmd.kill_on_drop(true).spawn()?;
            // SAFETY: `info` hidup selama panggilan dan ukurannya sesuai kelas informasinya.
            let assigned = unsafe {
                SetInformationJobObject(
                    job.0,
                    JobObjectExtendedLimitInformation,
                    (&raw const info).cast::<c_void>(),
                    size_of_val(&info) as u32,
                ) != 0
                    && child.raw_handle().is_some_and(|h| AssignProcessToJobObject(job.0, h as HANDLE) != 0)
            };
            if !assigned {
                let err = std::io::Error::last_os_error();
                // Proses yang sangat singkat bisa sudah selesai sebelum dimasukkan ke job.
                if child.try_wait()?.is_none() {
                    let _ = child.start_kill();
                    return Err(err);
                }
            }
            Ok((child, job))
        }

        pub fn terminate(&self) {
            // SAFETY: handle job masih terbuka selama self hidup.
            unsafe { TerminateJobObject(self.0, 1) };
        }
        pub fn kill(&self) {
            self.terminate();
        }
    }

    impl Drop for Group {
        fn drop(&mut self) {
            if !self.0.is_null() {
                // SAFETY: handle dimiliki struct ini dan hanya ditutup sekali.
                unsafe { CloseHandle(self.0) };
            }
        }
    }
}

#[cfg(unix)]
mod group {
    use super::*;

    /// Grup proses POSIX; pgid sama dengan pid proses pertamanya.
    pub struct Group(i32);

    impl Group {
        pub fn spawn(cmd: &mut Command) -> std::io::Result<(Child, Group)> {
            // Ikut berhenti jika daemon mati mendadak, supaya tidak ada dua proses yang menulis file yang sama.
            // Proses selalu dibuat dari thread runtime, yang hidup selama daemon.
            #[cfg(target_os = "linux")]
            // SAFETY: prctl aman dipanggil di antara fork dan exec.
            unsafe {
                cmd.pre_exec(|| {
                    libc::prctl(libc::PR_SET_PDEATHSIG, libc::SIGTERM);
                    Ok(())
                });
            }
            let child = cmd.process_group(0).kill_on_drop(true).spawn()?;
            let pid = child.id().map_or(0, |p| p as i32);
            Ok((child, Group(pid)))
        }
        fn signal(&self, sig: i32) {
            if self.0 > 1 {
                // SAFETY: killpg hanya mengirim sinyal; grup yang sudah hilang menghasilkan ESRCH.
                unsafe { libc::killpg(self.0, sig) };
            }
        }
        pub fn terminate(&self) {
            self.signal(libc::SIGTERM);
        }
        pub fn kill(&self) {
            self.signal(libc::SIGKILL);
        }
    }
}

pub struct Output {
    pub ok: bool,
    pub stdout: String,
    pub stderr: String,
}

/// Jalankan sampai selesai dan tangkap keluarannya. Habis waktu = seluruh pohon proses dimatikan.
pub async fn output(cmd: &mut Command, timeout: Duration) -> std::io::Result<Output> {
    let (child, group) = Group::spawn(cmd.stdout(Stdio::piped()).stderr(Stdio::piped()))?;
    match tokio::time::timeout(timeout, child.wait_with_output()).await {
        Ok(out) => {
            let out = out?;
            Ok(Output {
                ok: out.status.success(),
                stdout: String::from_utf8_lossy(&out.stdout).into_owned(),
                stderr: String::from_utf8_lossy(&out.stderr).into_owned(),
            })
        }
        Err(_) => {
            group.kill();
            Err(std::io::Error::new(std::io::ErrorKind::TimedOut, "Waktu habis"))
        }
    }
}

/// Jalankan program di luar grup daemon dan biarkan.
pub fn detach(cmd: &mut Command) -> bool {
    match cmd.stdout(Stdio::null()).stderr(Stdio::null()).spawn() {
        Ok(_) => true,
        Err(e) => {
            crate::debug!("proc", "Gagal menjalankan program: {e}");
            false
        }
    }
}

#[cfg(target_os = "linux")]
fn desktop(bin: &str) -> Command {
    let mut c = command(bin);
    for (k, v) in [("DISPLAY", ":0"), ("WAYLAND_DISPLAY", "wayland-0")] {
        if std::env::var_os(k).is_none() {
            c.env(k, v);
        }
    }
    c
}

#[allow(unused_variables)]
pub fn notify(title: &str, body: &str) {
    #[cfg(target_os = "linux")]
    detach(desktop("notify-send").args(["-i", "downnux", "-a", "DownNux Manager", "--", title, body]));
    #[cfg(target_os = "macos")]
    detach(command("osascript").args([
        "-e",
        "on run argv",
        "-e",
        "display notification (item 2 of argv) with title (item 1 of argv)",
        "-e",
        "end run",
        title,
        body,
    ]));
}

/// Buka file atau folder dengan aplikasi bawaan. Tidak pernah lewat shell.
#[cfg(windows)]
pub fn open_path(path: &Path) {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL};
    let wide = |s: &OsStr| s.encode_wide().chain([0]).collect::<Vec<u16>>();
    let (verb, file) = (wide(OsStr::new("open")), wide(path.as_os_str()));
    // ShellExecute bisa menunggu aplikasi tujuan, jadi jangan menahan thread async.
    std::thread::spawn(move || {
        // SAFETY: kedua string diakhiri NUL dan hidup selama panggilan.
        let rc = unsafe {
            ShellExecuteW(std::ptr::null_mut(), verb.as_ptr(), file.as_ptr(), std::ptr::null(), std::ptr::null(), SW_SHOWNORMAL)
        };
        if rc as isize <= 32 {
            crate::warning!("proc", "Gagal membuka file (kode {})", rc as isize);
        }
    });
}
#[cfg(target_os = "macos")]
pub fn open_path(path: &Path) {
    detach(command("open").arg(path));
}
#[cfg(target_os = "linux")]
pub fn open_path(path: &Path) {
    detach(desktop("xdg-open").arg(path));
}

/// Tampilkan file di pengelola file.
pub fn reveal(path: &Path) {
    #[cfg(windows)]
    detach(command("explorer.exe").raw_arg(format!("/select,\"{}\"", path.display())));
    #[cfg(target_os = "macos")]
    detach(command("open").arg("-R").arg(path));
    #[cfg(target_os = "linux")]
    if !detach(desktop("nautilus").arg("--select").arg(path)) {
        open_path(path.parent().unwrap_or(path));
    }
}

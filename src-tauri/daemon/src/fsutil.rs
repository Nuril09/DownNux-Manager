use regex::Regex;
use std::path::{Component, Path, PathBuf};
use std::sync::LazyLock;

/// Pisahkan nama dan ekstensi (termasuk titiknya). ".bashrc" tidak punya ekstensi.
pub fn split_ext(name: &str) -> (&str, &str) {
    match name.rfind('.') {
        Some(i) if i > 0 => name.split_at(i),
        _ => (name, ""),
    }
}

/// Nama file dari path engine; aria2 memakai "/" juga di Windows.
pub fn base_name(path: &str) -> &str {
    path.rsplit(|c| c == '/' || (cfg!(windows) && c == '\\')).next().unwrap_or(path)
}

/// Bersihkan nama file dari luar (browser/URL) supaya tidak bisa keluar folder.
pub fn sanitize_filename(name: &str) -> String {
    let forbidden = |c: char| c.is_ascii_control() || "/\\".contains(c) || (cfg!(windows) && "<>:\"|?*".contains(c));
    let mut n: String = name.chars().map(|c| if forbidden(c) { '_' } else { c }).collect::<String>().trim().into();
    if cfg!(windows) {
        n.truncate(n.trim_end_matches(['.', ' ']).len());
    }
    if n.chars().all(|c| c == '.') {
        return String::new();
    }
    // Batasi 255 byte (bukan karakter) untuk ext4.
    while n.len() > 255 {
        n.pop();
    }
    n
}

/// Judul dari situs media menjadi nama file yang aman di semua sistem.
pub fn clean_title(title: &str) -> String {
    title.chars().map(|c| if c.is_control() || "/\\?%*:|\"<>".contains(c) { '_' } else { c }).collect::<String>().trim().into()
}

/// Pendekkan nama tanpa ekstensi supaya masih muat akhiran sementara yt-dlp (.f137.mp4.part-Frag12).
pub fn shorten_stem(name: &str) -> String {
    let (stem, ext) = split_ext(name);
    let mut stem = stem.to_owned();
    while stem.len() > 200 {
        stem.pop();
    }
    stem.trim_end().to_owned() + &ext.chars().take(10).collect::<String>()
}

/// Ruang yang bisa dipakai di disk tempat `dir` berada. Folder yang belum dibuat diwakili induknya.
pub fn free_bytes(dir: &Path) -> Option<u64> {
    let dir = dir.ancestors().find(|d| d.is_dir())?;
    #[cfg(windows)]
    {
        use std::os::windows::ffi::OsStrExt;
        let path: Vec<u16> = dir.as_os_str().encode_wide().chain([0]).collect();
        let mut free = 0;
        // SAFETY: path diakhiri NUL dan `free` hidup selama panggilan; dua keluaran lain boleh null.
        let ok = unsafe {
            windows_sys::Win32::Storage::FileSystem::GetDiskFreeSpaceExW(
                path.as_ptr(),
                &mut free,
                std::ptr::null_mut(),
                std::ptr::null_mut(),
            )
        };
        (ok != 0).then_some(free)
    }
    #[cfg(unix)]
    {
        use std::os::unix::ffi::OsStrExt;
        let path = std::ffi::CString::new(dir.as_os_str().as_bytes()).ok()?;
        // SAFETY: path diakhiri NUL dan struct diisi statvfs sebelum dibaca.
        let s = unsafe {
            let mut s: libc::statvfs = std::mem::zeroed();
            if libc::statvfs(path.as_ptr(), &mut s) != 0 {
                return None;
            }
            s
        };
        // Lebar tipenya berbeda antara Linux dan macOS.
        #[allow(clippy::unnecessary_cast)]
        Some(s.f_bavail as u64 * s.f_frsize as u64)
    }
}

/// Tambahkan " (2)", " (3)", ... sampai nama belum dipakai file atau unduhan lain.
pub fn unique_name(dir: &Path, name: &str, is_taken: impl Fn(&str) -> bool) -> String {
    let (stem, ext) = split_ext(name);
    let mut candidate = name.to_owned();
    let mut i = 2;
    while dir.join(&candidate).exists() || is_taken(&candidate) {
        candidate = format!("{stem} ({i}){ext}");
        i += 1;
    }
    candidate
}

/// Penanda sumber audio sebelum diubah ke MP3, supaya tidak menimpa atau menghapus video bernama sama.
pub const AUDIO_SOURCE_TAG: &str = ".downnux-audio";

/// Hapus file sementara yt-dlp untuk satu unduhan: .part, .ytdl, dan trek terpisah (.f137.mp4).
pub fn delete_ytdlp_partials(dir: &Path, filename: &str) {
    static PARTIAL: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(r"(?-u)^(\.f[\w-]+)?\.\w+(\.part(-Frag\d+(\.part)?)?|\.ytdl)$|^\.f\d[\w-]*\.\w+$|^\.temp\.\w+$").unwrap()
    });
    let (stem, _) = split_ext(filename);
    let Ok(entries) = std::fs::read_dir(dir) else { return };
    if stem.is_empty() {
        return;
    }
    for e in entries.flatten() {
        let name = e.file_name();
        let Some(rest) = name.to_str().and_then(|n| n.strip_prefix(stem)) else { continue };
        if rest.strip_prefix(AUDIO_SOURCE_TAG).is_some_and(|r| r.starts_with('.')) || PARTIAL.is_match(rest) {
            unlink_quiet(&e.path());
        }
    }
}

/// Folder tujuan harus absolut, lalu dibuat jika belum ada.
pub fn resolve_target_dir(dir: &Path) -> std::io::Result<PathBuf> {
    if !dir.is_absolute() {
        let msg = format!("Folder tujuan harus path absolut: {}", dir.display());
        return Err(std::io::Error::new(std::io::ErrorKind::InvalidInput, msg));
    }
    let dir = std::path::absolute(dir)?;
    std::fs::create_dir_all(&dir)?;
    Ok(dir)
}

/// Path file di dalam dir, dengan jaminan tidak keluar dari dir.
pub fn safe_join(dir: &str, filename: &str) -> Option<PathBuf> {
    let mut parts = Path::new(filename).components();
    match (parts.next(), parts.next()) {
        (Some(Component::Normal(_)), None) => Some(Path::new(dir).join(filename)),
        _ => None,
    }
}

pub fn unlink_quiet(p: &Path) {
    let _ = std::fs::remove_file(p);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cleans_only_its_own_partials() {
        let dir = std::env::temp_dir().join(format!("downnux-fs-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        let junk = ["A.mp4.part", "A.f137.mp4", "A.f140-drc.m4a.part", "A.mp4.ytdl", "A.mp4.part-Frag3.part", "A.temp.mp4", "A.downnux-audio.webm.part"];
        let mut keep = ["A.srt", "A.final.mp4", "A 2.mp4.part", "AB.mp4.part"];
        for f in junk.iter().chain(&keep) {
            std::fs::write(dir.join(f), "").unwrap();
        }
        delete_ytdlp_partials(&dir, "A.mp4");
        let mut left: Vec<_> = std::fs::read_dir(&dir).unwrap().map(|e| e.unwrap().file_name().into_string().unwrap()).collect();
        left.sort();
        keep.sort();
        assert_eq!(left, keep);
        std::fs::write(dir.join("v.mp4"), "").unwrap();
        assert_eq!(unique_name(&dir, "v.mp4", |n| n == "v (2).mp4"), "v (3).mp4");
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn names_cannot_escape_the_folder() {
        assert_eq!(sanitize_filename("../../etc/passwd"), ".._.._etc_passwd");
        assert_eq!(sanitize_filename(".."), "");
        for bad in ["", "..", "../x", "a/b"] {
            assert!(safe_join("/d", bad).is_none(), "{bad}");
        }
        let long = shorten_stem(&("日".repeat(100) + ".mp4"));
        assert!(long.len() <= 204 && long.ends_with("日.mp4"));
    }
}

//! Penyimpanan task di SQLite. Hanya sedikit fungsi yang dibutuhkan, jadi C API dipanggil langsung:
//! Windows memakai winsqlite3.dll bawaan sistem, yang lain memakai SQLite yang ikut dikompilasi.
use crate::model::StoredTask;
use serde::{de::DeserializeOwned, Serialize};
use std::ffi::{c_char, c_int, c_void, CStr, CString};
use std::path::Path;
use std::ptr;

#[cfg(not(windows))]
extern crate libsqlite3_sys;

#[cfg_attr(windows, link(name = "winsqlite3", kind = "raw-dylib"))]
extern "C" {
    fn sqlite3_open_v2(file: *const c_char, db: *mut *mut c_void, flags: c_int, vfs: *const c_char) -> c_int;
    fn sqlite3_close(db: *mut c_void) -> c_int;
    fn sqlite3_errmsg(db: *mut c_void) -> *const c_char;
    fn sqlite3_exec(db: *mut c_void, sql: *const c_char, cb: *const c_void, arg: *mut c_void, err: *mut *mut c_char) -> c_int;
    fn sqlite3_prepare_v2(db: *mut c_void, sql: *const c_char, len: c_int, stmt: *mut *mut c_void, tail: *mut *const c_char) -> c_int;
    fn sqlite3_finalize(stmt: *mut c_void) -> c_int;
    fn sqlite3_step(stmt: *mut c_void) -> c_int;
    fn sqlite3_bind_int64(stmt: *mut c_void, i: c_int, v: i64) -> c_int;
    fn sqlite3_bind_null(stmt: *mut c_void, i: c_int) -> c_int;
    fn sqlite3_bind_text(stmt: *mut c_void, i: c_int, v: *const c_char, len: c_int, free: *const c_void) -> c_int;
    fn sqlite3_column_int64(stmt: *mut c_void, i: c_int) -> i64;
    fn sqlite3_column_text(stmt: *mut c_void, i: c_int) -> *const u8;
    fn sqlite3_column_bytes(stmt: *mut c_void, i: c_int) -> c_int;
}

const OK: c_int = 0;
const ROW: c_int = 100;
const DONE: c_int = 101;
const OPEN_READWRITE_CREATE_FULLMUTEX: c_int = 0x2 | 0x4 | 0x10000;

type DbResult<T = ()> = Result<T, String>;

pub struct TaskStore(*mut c_void);

// SAFETY: dibuka dengan FULLMUTEX, dan hanya dipakai di balik Mutex milik manager.
unsafe impl Send for TaskStore {}

enum Val {
    Int(i64),
    Text(String),
    Null,
}

impl From<Option<String>> for Val {
    fn from(v: Option<String>) -> Self {
        v.map_or(Val::Null, Val::Text)
    }
}

/// Statement yang dibebaskan otomatis, termasuk saat terjadi error.
struct Stmt<'a>(*mut c_void, &'a TaskStore);

impl Drop for Stmt<'_> {
    fn drop(&mut self) {
        // SAFETY: pointer berasal dari sqlite3_prepare_v2 dan hanya dibebaskan di sini.
        unsafe { sqlite3_finalize(self.0) };
    }
}

impl Stmt<'_> {
    fn bind(&self, vals: &[Val]) -> DbResult {
        for (i, v) in vals.iter().enumerate() {
            let i = i as c_int + 1;
            // SAFETY: statement masih hidup. Teks tidak disalin SQLite (destruktor null), dan
            // pemanggil menjaga `vals` tetap hidup sampai step selesai.
            let rc = unsafe {
                match v {
                    Val::Int(n) => sqlite3_bind_int64(self.0, i, *n),
                    Val::Null => sqlite3_bind_null(self.0, i),
                    Val::Text(s) => sqlite3_bind_text(self.0, i, s.as_ptr().cast(), s.len() as c_int, ptr::null()),
                }
            };
            self.1.check(rc)?;
        }
        Ok(())
    }
    fn step(&self) -> DbResult<bool> {
        // SAFETY: statement masih hidup.
        match unsafe { sqlite3_step(self.0) } {
            ROW => Ok(true),
            DONE => Ok(false),
            _ => Err(self.1.error()),
        }
    }
    fn int(&self, i: c_int) -> i64 {
        // SAFETY: dipanggil setelah step() menghasilkan baris.
        unsafe { sqlite3_column_int64(self.0, i) }
    }
    fn text(&self, i: c_int) -> Option<String> {
        // SAFETY: pointer berlaku sampai step/finalize berikutnya, dan isinya langsung disalin.
        unsafe {
            let p = sqlite3_column_text(self.0, i);
            if p.is_null() {
                return None;
            }
            let len = sqlite3_column_bytes(self.0, i) as usize;
            Some(String::from_utf8_lossy(std::slice::from_raw_parts(p, len)).into_owned())
        }
    }
    fn parsed<T: DeserializeOwned>(&self, i: c_int) -> DbResult<T> {
        serde_json::from_value(self.text(i).into()).map_err(|e| e.to_string())
    }
    fn json<T: DeserializeOwned>(&self, i: c_int) -> Option<T> {
        self.text(i).and_then(|s| serde_json::from_str(&s).ok())
    }
}

const COLUMNS: &str = "id, url, dir, filename, status, total_bytes, completed_bytes, connections, source, \
                       headers_json, retry_count, error_json, created_at, updated_at, completed_at";

const SCHEMA: &str = "BEGIN;
CREATE TABLE tasks (
  id TEXT PRIMARY KEY, url TEXT NOT NULL, dir TEXT NOT NULL, filename TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL, total_bytes INTEGER NOT NULL DEFAULT 0, completed_bytes INTEGER NOT NULL DEFAULT 0,
  connections INTEGER NOT NULL, source TEXT NOT NULL, headers_json TEXT, retry_count INTEGER NOT NULL DEFAULT 0,
  error_json TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, completed_at INTEGER
);
CREATE INDEX tasks_status ON tasks(status);
CREATE INDEX tasks_created ON tasks(created_at);
PRAGMA user_version = 1;
COMMIT;";

impl TaskStore {
    pub fn open(path: &Path) -> DbResult<Self> {
        // Cookie disimpan di sini, jadi file dibuat lebih dulu dengan izin hanya-pemilik.
        if !path.exists() {
            crate::paths::write_private(path, b"").map_err(|e| e.to_string())?;
        }
        let file = CString::new(path.to_string_lossy().as_bytes()).map_err(|e| e.to_string())?;
        let mut db = ptr::null_mut();
        // SAFETY: `file` diakhiri NUL dan `db` menerima handle yang ditutup oleh Drop.
        let rc = unsafe { sqlite3_open_v2(file.as_ptr(), &mut db, OPEN_READWRITE_CREATE_FULLMUTEX, ptr::null()) };
        let store = TaskStore(db);
        store.check(rc)?;
        store.exec("PRAGMA busy_timeout = 2000; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;")?;
        let version = {
            let s = store.prepare("PRAGMA user_version")?;
            s.step()?;
            s.int(0)
        };
        if version == 0 {
            store.exec(SCHEMA)?;
        }
        Ok(store)
    }

    pub fn all(&self) -> DbResult<Vec<StoredTask>> {
        let s = self.prepare(&format!("SELECT {COLUMNS} FROM tasks ORDER BY created_at ASC"))?;
        let mut out = Vec::new();
        while s.step()? {
            let text = |i| s.text(i).unwrap_or_default();
            out.push(StoredTask {
                id: text(0),
                url: text(1),
                dir: text(2),
                filename: text(3),
                status: s.parsed(4)?,
                total_bytes: s.int(5).max(0) as u64,
                completed_bytes: s.int(6).max(0) as u64,
                connections: s.int(7).clamp(1, 16) as u32,
                source: s.parsed(8)?,
                headers: s.json(9),
                retry_count: s.int(10).max(0) as u32,
                error: s.json(11),
                created_at: s.int(12),
                updated_at: s.int(13),
                completed_at: Some(s.int(14)).filter(|v| *v > 0),
            });
        }
        Ok(out)
    }

    pub fn upsert(&self, t: &StoredTask) {
        let vals = [
            Val::Text(t.id.clone()),
            Val::Text(t.url.clone()),
            Val::Text(t.dir.clone()),
            Val::Text(t.filename.clone()),
            Val::Text(name(&t.status)),
            Val::Int(t.total_bytes as i64),
            Val::Int(t.completed_bytes as i64),
            Val::Int(t.connections.into()),
            Val::Text(name(&t.source)),
            json(&t.headers).into(),
            Val::Int(t.retry_count.into()),
            json(&t.error).into(),
            Val::Int(t.created_at),
            Val::Int(t.updated_at),
            t.completed_at.map_or(Val::Null, Val::Int),
        ];
        self.run(
            &format!("INSERT OR REPLACE INTO tasks ({COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"),
            &vals,
        );
    }

    pub fn delete(&self, id: &str) {
        self.run("DELETE FROM tasks WHERE id = ?", &[Val::Text(id.into())]);
    }

    fn run(&self, sql: &str, vals: &[Val]) {
        let result = self.prepare(sql).and_then(|s| {
            s.bind(vals)?;
            s.step()
        });
        if let Err(e) = result {
            crate::error!("db", "Gagal menyimpan: {e}");
        }
    }

    fn prepare(&self, sql: &str) -> DbResult<Stmt<'_>> {
        let mut stmt = ptr::null_mut();
        // SAFETY: panjang SQL diberikan eksplisit, dan stmt dibebaskan oleh Drop milik Stmt.
        let rc = unsafe { sqlite3_prepare_v2(self.0, sql.as_ptr().cast(), sql.len() as c_int, &mut stmt, ptr::null_mut()) };
        let stmt = Stmt(stmt, self);
        self.check(rc)?;
        Ok(stmt)
    }

    fn exec(&self, sql: &str) -> DbResult {
        let sql = CString::new(sql).map_err(|e| e.to_string())?;
        // SAFETY: string diakhiri NUL; callback dan penampung error boleh null.
        self.check(unsafe { sqlite3_exec(self.0, sql.as_ptr(), ptr::null(), ptr::null_mut(), ptr::null_mut()) })
    }

    fn check(&self, rc: c_int) -> DbResult {
        if rc == OK { Ok(()) } else { Err(self.error()) }
    }

    fn error(&self) -> String {
        if self.0.is_null() {
            return "SQLite kehabisan memori".into();
        }
        // SAFETY: errmsg selalu mengembalikan string yang diakhiri NUL untuk handle yang valid.
        unsafe { CStr::from_ptr(sqlite3_errmsg(self.0)) }.to_string_lossy().into_owned()
    }
}

impl Drop for TaskStore {
    fn drop(&mut self) {
        // SAFETY: semua Stmt meminjam TaskStore, jadi sudah dibebaskan sebelum ini.
        unsafe { sqlite3_close(self.0) };
    }
}

fn name<T: Serialize>(v: &T) -> String {
    serde_json::to_value(v).ok().and_then(|v| v.as_str().map(str::to_owned)).unwrap_or_default()
}

fn json<T: Serialize>(v: &Option<T>) -> Option<String> {
    v.as_ref().and_then(|v| serde_json::to_string(v).ok())
}

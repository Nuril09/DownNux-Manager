use std::sync::OnceLock;

fn min_level() -> u8 {
    static MIN: OnceLock<u8> = OnceLock::new();
    *MIN.get_or_init(|| match std::env::var("UNDUH_LOG_LEVEL").as_deref() {
        Ok("debug") => 10,
        Ok("warn") => 30,
        Ok("error") => 40,
        _ => 20,
    })
}

pub fn write(level: u8, name: &str, scope: &str, msg: std::fmt::Arguments) {
    if level >= min_level() {
        let now = chrono::Utc::now().format("%Y-%m-%dT%H:%M:%S%.3fZ");
        eprintln!("{now} {name:<5} [{scope}] {msg}");
    }
}

#[macro_export]
macro_rules! debug { ($s:expr, $($a:tt)*) => { $crate::log::write(10, "DEBUG", $s, format_args!($($a)*)) } }
#[macro_export]
macro_rules! info { ($s:expr, $($a:tt)*) => { $crate::log::write(20, "INFO", $s, format_args!($($a)*)) } }
#[macro_export]
macro_rules! warning { ($s:expr, $($a:tt)*) => { $crate::log::write(30, "WARN", $s, format_args!($($a)*)) } }
#[macro_export]
macro_rules! error { ($s:expr, $($a:tt)*) => { $crate::log::write(40, "ERROR", $s, format_args!($($a)*)) } }

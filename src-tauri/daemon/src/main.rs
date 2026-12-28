//! downnuxd: tanpa argumen menjadi daemon; dengan argumen menjadi CLI atau native host browser.
use downnux_daemon::{app, client};

#[tokio::main(flavor = "multi_thread", worker_threads = 2)]
async fn main() -> std::process::ExitCode {
    let mut args = std::env::args().skip(1);
    let result = match args.next() {
        None => app::run().await,
        Some(cmd) if cmd == "native-host" => client::native_host().await,
        Some(cmd) => client::cli(&cmd, args.collect()).await,
    };
    match result {
        Ok(()) => std::process::ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("Error: {e}");
            std::process::ExitCode::FAILURE
        }
    }
}

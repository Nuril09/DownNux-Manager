//! API lokal: HTTP + WebSocket di 127.0.0.1, dipakai GUI, ekstensi, CLI, dan native host.
use crate::access::{browser_seen_at, classify_origin, deny_reason, is_loopback_host, mark_browser_seen, Access};
use crate::app::App;
use crate::model::RpcError;
use axum::body::Bytes;
use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::{DefaultBodyLimit, FromRequestParts, Request, State};
use axum::http::{header, HeaderMap, HeaderValue, Method, StatusCode};
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Extension, Json, Router};
use serde::Deserialize;
use serde_json::{json, Value};
use std::sync::Arc;
use tokio::sync::{broadcast, mpsc};

/// Cukup untuk file .torrent besar dalam base64.
const MAX_BODY: usize = 32 * 1024 * 1024;

pub fn router(app: Arc<App>) -> Router {
    Router::new()
        .route("/api/health", get(health))
        .route("/api/sysinfo", get(sysinfo))
        .route("/api/rpc", post(rpc))
        .fallback(websocket)
        .layer(DefaultBodyLimit::max(MAX_BODY))
        .layer(middleware::from_fn(guard))
        .with_state(app)
}

fn failure(status: StatusCode, code: &'static str, message: impl Into<String>) -> Response {
    (status, Json(json!({"error": RpcError::new(code, message)}))).into_response()
}

/// Tolak situs web asing sebelum permintaan diproses, dan isi header CORS untuk yang diizinkan.
async fn guard(mut req: Request, next: Next) -> Response {
    let headers = req.headers();
    let text = |name| headers.get(name).map(|v: &HeaderValue| v.to_str().unwrap_or("?"));
    let origin = headers.get(header::ORIGIN).cloned();
    let access = classify_origin(text(header::ORIGIN));
    let mut res = if access == Access::Denied || !is_loopback_host(text(header::HOST)) {
        failure(StatusCode::FORBIDDEN, "FORBIDDEN", "Origin tidak diizinkan")
    } else {
        if access == Access::Extension {
            mark_browser_seen();
        }
        req.extensions_mut().insert(access);
        let mut res =
            if req.method() == Method::OPTIONS { StatusCode::NO_CONTENT.into_response() } else { next.run(req).await };
        if let Some(origin) = origin {
            let h = res.headers_mut();
            h.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, origin);
            h.insert(header::ACCESS_CONTROL_ALLOW_METHODS, HeaderValue::from_static("GET, POST, OPTIONS"));
            h.insert(header::ACCESS_CONTROL_ALLOW_HEADERS, HeaderValue::from_static("Content-Type"));
            h.insert("access-control-allow-private-network", HeaderValue::from_static("true"));
        }
        res
    };
    res.headers_mut().insert(header::VARY, HeaderValue::from_static("Origin"));
    res
}

async fn health(State(app): State<Arc<App>>) -> Json<Value> {
    let error = app.engine_error();
    Json(json!({
        "ok": true, "daemonReady": true, "engineReady": error.is_none(), "engineError": error,
        "version": crate::app::VERSION, "platform": platform(),
    }))
}

async fn sysinfo(State(app): State<Arc<App>>) -> Json<Value> {
    let error = app.engine_error();
    let (os, release) = os_info();
    Json(json!({
        "os": os, "platform": platform(), "release": release, "engineReady": error.is_none(), "engineError": error,
        "freeBytes": app.free_bytes().await, "browserSeenAt": browser_seen_at(),
    }))
}

/// Nama platform seperti di Node, karena GUI sudah memakainya.
fn platform() -> &'static str {
    match std::env::consts::OS {
        "windows" => "win32",
        "macos" => "darwin",
        other => other,
    }
}

#[cfg(windows)]
fn os_info() -> (String, String) {
    // SAFETY: struct C bernilai nol dengan ukuran yang diisi, sesuai dokumentasi RtlGetVersion.
    let v = unsafe {
        let mut v: windows_sys::Win32::System::SystemInformation::OSVERSIONINFOW = std::mem::zeroed();
        v.dwOSVersionInfoSize = size_of_val(&v) as u32;
        windows_sys::Wdk::System::SystemServices::RtlGetVersion(&mut v);
        v
    };
    let name = if v.dwBuildNumber >= 22000 { "Windows 11" } else { "Windows 10" };
    (name.into(), format!("{}.{}.{}", v.dwMajorVersion, v.dwMinorVersion, v.dwBuildNumber))
}
#[cfg(unix)]
fn os_info() -> (String, String) {
    // SAFETY: uname mengisi struct dengan string yang diakhiri NUL.
    let release = unsafe {
        let mut u: libc::utsname = std::mem::zeroed();
        libc::uname(&mut u);
        std::ffi::CStr::from_ptr(u.release.as_ptr()).to_string_lossy().into_owned()
    };
    if cfg!(target_os = "macos") {
        return ("macOS".into(), release);
    }
    let file = std::fs::read_to_string("/etc/os-release").unwrap_or_default();
    let name = file.lines().find_map(|l| l.strip_prefix("NAME=")).map(|n| n.trim_matches('"').to_owned());
    (name.unwrap_or_else(|| "Linux".into()), release)
}

#[derive(Deserialize)]
struct RpcRequest {
    #[serde(default)]
    id: Value,
    method: String,
    #[serde(default)]
    params: Option<Value>,
}

async fn call(app: &Arc<App>, access: Access, req: &mut RpcRequest) -> Result<Value, RpcError> {
    let params = req.params.take().unwrap_or_else(|| json!({}));
    if let Some(reason) = deny_reason(access, &req.method, &params) {
        return Err(RpcError::new("FORBIDDEN", reason));
    }
    app.dispatch(&req.method, params).await
}

async fn rpc(State(app): State<Arc<App>>, Extension(access): Extension<Access>, headers: HeaderMap, body: Bytes) -> Response {
    let content_type = headers.get(header::CONTENT_TYPE).and_then(|v| v.to_str().ok()).unwrap_or("");
    let mime = content_type.split(';').next().unwrap_or("").trim();
    if !mime.eq_ignore_ascii_case("application/json") {
        return failure(StatusCode::UNSUPPORTED_MEDIA_TYPE, "BAD_REQUEST", "Content-Type harus application/json");
    }
    let mut req: RpcRequest = match serde_json::from_slice(&body) {
        Ok(r) => r,
        Err(e) => return failure(StatusCode::BAD_REQUEST, "BAD_REQUEST", e.to_string()),
    };
    match call(&app, access, &mut req).await {
        Ok(result) => Json(json!({"result": result})).into_response(),
        Err(e) => {
            let status = if e.code == "FORBIDDEN" { StatusCode::FORBIDDEN } else { StatusCode::BAD_REQUEST };
            failure(status, e.code, e.message)
        }
    }
}

async fn websocket(State(app): State<Arc<App>>, Extension(access): Extension<Access>, req: Request) -> Response {
    let (mut parts, _) = req.into_parts();
    match WebSocketUpgrade::from_request_parts(&mut parts, &app).await {
        Ok(ws) => ws.max_message_size(MAX_BODY).on_upgrade(move |socket| client(app, access, socket)),
        Err(_) => (StatusCode::NOT_FOUND, "Not Found").into_response(),
    }
}

async fn client(app: Arc<App>, access: Access, mut socket: WebSocket) {
    let mut events = app.manager.subscribe();
    let (reply, mut replies) = mpsc::channel::<String>(16);
    loop {
        let out = tokio::select! {
            msg = socket.recv() => match msg {
                Some(Ok(Message::Text(text))) => {
                    // Permintaan lambat tidak boleh menahan yang lain.
                    let (app, reply) = (app.clone(), reply.clone());
                    tokio::spawn(async move {
                        let _ = reply.send(answer(&app, access, &text).await).await;
                    });
                    continue;
                }
                Some(Ok(Message::Close(_)) | Err(_)) | None => return,
                Some(Ok(_)) => continue,
            },
            Some(text) = replies.recv() => text.into(),
            event = events.recv() => match event {
                Ok(e) => e,
                // Klien lambat melewatkan event lama; pembaruan berikutnya tetap sampai.
                Err(broadcast::error::RecvError::Lagged(_)) => continue,
                Err(broadcast::error::RecvError::Closed) => return,
            },
        };
        if socket.send(Message::Text(out)).await.is_err() {
            return;
        }
    }
}

async fn answer(app: &Arc<App>, access: Access, text: &str) -> String {
    let mut req: RpcRequest = match serde_json::from_str(text) {
        Ok(r) => r,
        Err(e) => return json!({"id": null, "error": RpcError::bad(e.to_string())}).to_string(),
    };
    match call(app, access, &mut req).await {
        Ok(result) => json!({"id": req.id, "result": result}),
        Err(error) => json!({"id": req.id, "error": error}),
    }
    .to_string()
}

/** Kendali jendela tanpa bingkai: lewat Tauri, atau lewat pembungkus WebKitGTK (scripts/downnux-desktop.py). */
const w = window as any;
const bridge = w.webkit?.messageHandlers?.windowControl;
const invoke: ((cmd: string, args?: object) => Promise<unknown>) | undefined =
  w.__TAURI__?.core?.invoke ?? w.__TAURI_INTERNALS__?.invoke;

/** macOS tetap memakai bilah judul bawaan. */
export const hasOwnTitleBar = Boolean(bridge) || (Boolean(invoke) && !/Macintosh/.test(navigator.userAgent));

/** Hanya pembungkus WebKitGTK yang butuh pegangan ubah ukuran; Tauri menanganinya sendiri. */
export const needsResizeHandles = Boolean(bridge);

export function windowAction(action: string) {
  try {
    if (bridge) bridge.postMessage(action);
    else if (invoke && ["minimize", "maximize", "drag", "close"].includes(action)) {
      invoke("window_control", { action }).catch((err) => console.warn("window_control gagal:", err));
    }
  } catch (err) {
    console.warn("windowControl gagal:", err);
  }
}

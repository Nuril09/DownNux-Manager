# DownNux Manager

<p align="center">
  <img src="docs/assets/downnux-hero.png" alt="DownNux Manager Desktop Showcase" width="920" style="border-radius: 8px;" />
</p>

<p align="center">
  <strong>High-performance, multi-segmented download accelerator and media grabber.</strong><br>
  Built with a decoupled background daemon architecture, dynamic connection chunking, BitTorrent support, and a modern glassmorphism interface.
</p>

<p align="center">
  <a href="https://github.com/Nuril09/DownNux-Manager/releases/latest"><img src="https://img.shields.io/badge/Release-v0.1.0%20beta-6554c0?style=flat-square" alt="Version"></a>
  <a href="https://downnux-manager.vercel.app"><img src="https://img.shields.io/badge/Website-downnux--manager.vercel.app-10b981?style=flat-square" alt="Official Website"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-blue?style=flat-square" alt="License GPL-3.0"></a>
  <a href="#"><img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-informational?style=flat-square" alt="Platforms"></a>
  <a href="https://hoodtech.my.id/"><img src="https://img.shields.io/badge/Maintained%20by-HoodTech-8a2be2?style=flat-square" alt="HoodTech"></a>
</p>

---

## What's New in v0.1.0 (Beta)

* **New look**: a liquid glass theme in light and dark, with its own title bar on Windows and Linux.
* **Rust engine**: the background service, command line, and browser link are rewritten in Rust. Node.js no longer runs in the background; it is only bundled for yt-dlp.
* **More video sources**: HLS and DASH streams, Kick links, and sites that need your browser login.
* **Faster streams**: segments of a video stream download in parallel. Regular YouTube videos still use one connection.
* **Update yt-dlp from Settings** when a site stops working.
* **Real numbers on screen**: downloaded pieces, recorded speed, free disk space, and browser connection status.
* **Security**: websites can no longer send commands to DownNux through your browser.

> **Updating from 0.0.8**: install over the old version, then replace the browser extension with `downnux-extension_0.1.0.zip` and reload it. Your download list and settings are kept.

### Previous: v0.0.8

> **Audio & Browser Extension Update**: Adds Spotify Track/Episode, SoundCloud, and Bandcamp MP3 downloading with embedded ID3 metadata + album artwork, live format size estimation, and Browser Extension v0.0.8.

* **Spotify Track & Episode Audio Support**: Paste any Spotify track or episode URL (`open.spotify.com`, `intl-*`, `spotify.link`) to automatically resolve title, artist, duration, and cover art, match the closest non-DRM YouTube audio via `yt-dlp`, and export CBR MP3 (`320` / `192` / `128` kbps) with embedded ID3 tags and cover artwork.
* **SoundCloud & Bandcamp Support**: Automatically routes audio platforms to MP3 extraction into your `Music` category folder.
* **Browser Extension v0.0.8**: Adds a floating **DownNux · MP3** pill on Spotify Web Player (track pages and Now Playing bar), popup quick-download cards, and automatic `127.0.0.1:44990` HTTP RPC fallback across Windows, macOS, and Linux.
* **Live Format Size Estimation & Native Inspector**: Dynamically updates estimated file size when switching video resolutions or MP3 bitrates, with an async native Tauri standalone progress window.
* **Modernized Linux Packaging**: Updated `.deb` and Linux portable `.tar.gz` builders to bundle a standalone Node 22 daemon without external `node_modules` dependencies.

### Previous: v0.0.7

> **Windows Stability Release**: Resolves Windows NSIS `.exe` runtime failures with Edge WebView2 PNA CORS support, UNC path stripping, bundled VC++ runtime DLLs, and boot diagnostics.

* **Windows UNC Path & ESM Launch Fix**: Stripped `\\?\` extended-length path prefixes when launching bundled `node.exe` and `aria2c.exe` so the standalone engine starts reliably across Windows installations.
* **Bundled Visual C++ Runtime DLLs**: Includes `vcruntime140.dll`, `vcruntime140_1.dll`, and `msvcp140.dll` inside the Windows installer for clean Windows 10/11 systems.
* **WebView2 Private Network & Rendering Fixes**: Added `Access-Control-Allow-Private-Network: true` for `http://tauri.localhost` IPC and disabled forced transparent window rendering glitches on Windows.
* **Cross-Platform Process Hygiene & Diagnostics**: Guarded Linux-only `notify-send` / `chmod` calls, added `windowsHide` flags to all child processes, exposed `/api/health` readiness telemetry, and added `daemon-boot.log` startup logging.

### Previous: v0.0.6

> **Major Milestone**: DownNux Manager is now a **100% self-contained standalone application** across Windows, macOS, and Linux with zero external dependency setup.

* **Windows & macOS Zero-Setup Installer**:
  * Bundled standalone background engine (`engine/daemon.mjs`), embedded Node.js 22 runtime, `aria2c`, `yt-dlp`, and `FFmpeg` directly inside the installer packages.
  * No need to install Node, Python, or terminal tools manually. Double-click the installer and start downloading immediately.
* **Silent Engine Auto-Launcher**:
  * The Tauri desktop application now automatically detects whether the background daemon is alive on `127.0.0.1:44990`.
  * If inactive, it spawns the bundled engine in the background with `CREATE_NO_WINDOW` on Windows (no console/cmd window popup).
* **Native OS Shell Integrations**:
  * **Windows**: Implemented native file selection via `explorer.exe /select,"<file>"` and native folder browsing via PowerShell `FolderBrowserDialog`.
  * **macOS**: Implemented native Finder file reveal (`open -R`) and AppleScript folder chooser.
  * **Linux**: Dual support for `nautilus --select` and standard `xdg-open`.
* **Resilient IPC & Storage**:
  * Localhost HTTP & WebSocket server with automatic port contention fallback and reconnection logic.
  * Native storage directories: `%APPDATA%\downnux` on Windows, `~/Library/Application Support/downnux` on macOS, and XDG Base Directory on Linux.

---

## Overview

DownNux Manager brings the battle-tested multi-threaded acceleration workflow of Internet Download Manager (IDM) into a modern, cross-platform ecosystem. Instead of relying on a single HTTP stream, DownNux splits downloads into up to **16 parallel Range connections**, monitors chunk transfers in real time, and persists byte offsets in SQLite WAL storage so interrupted downloads resume instantly without losing data.

Official Website: [**downnux-manager.vercel.app**](https://downnux-manager.vercel.app/)  
Engineered and maintained by [**HoodTech**](https://hoodtech.my.id/).

---

## Key Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/feature-inspector.png" alt="Floating Chunk Visualizer" width="100%" style="border-radius: 6px;" />
      <br>
      <strong>Dynamic Chunk Allocation Visualizer</strong><br>
      A standalone floating progress window inspired by IDM. Displays a live map of the file's pieces, active connections, transfer speed, and remaining time.
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/feature-add-modal.png" alt="Smart Link Inspector" width="100%" style="border-radius: 6px;" />
      <br>
      <strong>Smart Pre-Download Inspection</strong><br>
      Validates file size, Range resume capability, and content type before starting. Automatically detects video links (YouTube, HLS, DASH) and provides format presets.
    </td>
  </tr>
</table>

### Core Capabilities

* **Multi-Connection Acceleration Engine**: Dynamic file splitting across 1 to 16 parallel connections via a hybrid `aria2` + `yt-dlp` core.
* **Independent Background Daemon**: Active downloads run inside a background system service. Closing the GUI window will **not** cancel active downloads.
* **Standalone Floating Inspector**: Each active download can be monitored in its own compact floating window with real-time transfer sparklines and segment blocks.
* **BitTorrent & Magnet Support**: Built-in support for `.torrent` file imports and Magnet URLs with automatic DHT peer discovery and high-speed public tracker integration.
* **Dedicated Paused Management**: Paused tasks stay accessible under the `Paused` library filter and `Active` subtab for quick one-click resume.
* **Browser Integration Extension**: Native Manifest V3 extensions for Chrome, Brave, Edge, and Firefox. Intercepts file downloads and injects floating video download badges.
* **Crash Resilience**: Embedded SQLite database with Write-Ahead Logging (WAL) ensures atomic progress saves and zero file corruption across system reboots.
* **Bilingual UI**: Toggle between English and Indonesian with instant localization.

---

## Quick Comparison

| Feature | Default Browser | Traditional Tools | DownNux Manager |
| :--- | :---: | :---: | :---: |
| **Multi-Threaded HTTP Chunking** | Single stream | 4 - 8 connections | **Up to 16 parallel connections** |
| **Crash / Reboot Recovery** | Fails / restarts | Basic | **SQLite WAL Atomic Recovery** |
| **Video Sniffer & Muxer** | No | Separate CLI | **Integrated extension + FFmpeg** |
| **Standalone Progress Window** | No | Window only | **Detached floating inspector** |
| **Background Daemon** | Closes with browser | Background tray | **Independent system daemon** |
| **BitTorrent Client** | No | External client | **Native .torrent & Magnet core** |
| **Zero-Setup Multiplatform** | N/A | Manual dependencies | **Embedded binaries in installer** |

---

## Installation Guide

### Windows (10 / 11 64-bit) — Standalone Installer

Download the official NSIS installer. All dependencies (`downnuxd.exe`, `aria2c.exe`, `yt-dlp.exe`, `ffmpeg.exe`, and the `node.exe` that yt-dlp needs for YouTube) are bundled automatically:

1. Download [**DownNux.Manager_0.1.0_x64-setup.exe**](https://github.com/Nuril09/DownNux-Manager/releases/download/v0.1.0/DownNux.Manager_0.1.0_x64-setup.exe).
2. Double-click the installer and complete the setup.
3. Launch DownNux Manager from the Start Menu or desktop shortcut.

---

### macOS (Apple Silicon) — Disk Image

1. Download [**DownNux.Manager_0.1.0_aarch64.dmg**](https://github.com/Nuril09/DownNux-Manager/releases/download/v0.1.0/DownNux.Manager_0.1.0_aarch64.dmg) (Apple Silicon).
2. Open the `.dmg` file and drag **DownNux Manager** into your `/Applications` folder.
3. Open DownNux Manager from Launchpad or Spotlight.

---

### Linux (Ubuntu, Debian, Fedora, Arch, openSUSE)

#### Option A: Debian / Ubuntu (`.deb` Package)

```bash
# 1. Download the latest .deb package
wget https://github.com/Nuril09/DownNux-Manager/releases/download/v0.1.0/DownNux.Manager_0.1.0_amd64.deb

# 2. Install using apt (resolves system dependencies automatically)
sudo apt install ./DownNux.Manager_0.1.0_amd64.deb
```

#### Option B: Standalone Linux AppImage

```bash
chmod +x DownNux.Manager_0.1.0_amd64.AppImage
./DownNux.Manager_0.1.0_amd64.AppImage
```

---

## Browser Integration Setup

The browser extension allows DownNux to intercept file downloads automatically and adds a floating download badge on video players (YouTube, Vimeo, Twitter/X, TikTok).

### Chromium Browsers (Google Chrome, Brave, Microsoft Edge, Opera)

1. Open `chrome://extensions` or `brave://extensions`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the folder:
   ```
   DownNux-Manager/apps/extension
   ```
4. The extension icon will appear in your toolbar and the DownNux sidebar will show `Browser connected`.

### Mozilla Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**
3. Select the file:
   ```
   DownNux-Manager/apps/extension/manifest.firefox.json
   ```

---

## How to Use

### 1. Adding a Download
* **Via GUI**: Click **+ Add URL** in the top toolbar. Paste any direct HTTP/HTTPS link, video URL, or Magnet link.
* **Via Torrent File**: Click **Select .torrent file** in the dialog or drag & drop `.torrent` files directly.
* **Via Browser**: Click any download link in your browser; the extension relays it directly to DownNux with session cookies and referrers intact.

### 2. Monitoring Progress
* When a download starts, the **Floating Inspector** opens automatically showing the file's pieces and real-time speed.
* To reopen the inspector at any time, click the **Inspect** button or the **Play** button on any active row.

### 3. Managing Downloads
* **3-Dots Action Menu**: Click the three dots (`⋮`) on any row to:
  * **Open File**: Launch the completed file directly with your default desktop app.
  * **Open Folder**: Open the destination directory in your file manager.
  * **Repair Download**: Download the file again from scratch. The existing file is kept until the new copy finishes.
  * **Delete**: Remove the task from the list and delete the downloaded file from disk.
* **Paused Library**: View all paused tasks under the `Paused` sidebar tab and resume them in batch.

### 4. Command Line Interface (CLI)

You can manage all downloads headlessly using the `downnux` CLI:

```bash
# Check daemon status
downnux ping

# List active downloads
downnux ls

# Start a download with 16 connections
downnux add "https://example.com/largefile.iso" -c 16

# Pause or resume a task
downnux pause <task-id>
downnux resume <task-id>
```

### 5. Sites Blocked by Your ISP

If a site such as Kick is blocked on your network, set **Settings → Connection → Network Proxy** to an HTTP or SOCKS proxy (for example `socks5://127.0.0.1:1080`), or use a VPN. Video sites always go through the proxy; regular file downloads use it only for `http://` proxies.

---

## Development

```bash
pnpm install
pnpm daemon          # run the background daemon (Rust)
pnpm gui             # run the GUI at http://localhost:1420
pnpm test            # Rust unit tests + end-to-end tests (needs aria2, yt-dlp, ffmpeg)
pnpm daemon:build    # release build into src-tauri/bin, required before `pnpm tauri build`
```

---

## Architecture

```
┌────────────────────────────────────────────────────────┐
│                   Web Browsers                         │
│  Chrome  ·  Brave  ·  Edge  ·  Chromium  ·  Firefox    │
│  (Manifest V3 Extension + Floating Video Sniffer)      │
└──────────────────────────┬─────────────────────────────┘
                           │ Native Messaging (stdio)
┌──────────────────────────▼─────────────────────────────┐
│               downnuxd native-host                     │
│    Native Messaging Bridge (Validates & Forwards)      │
└──────────────────────────┬─────────────────────────────┘
                           │ Localhost HTTP/WebSocket (Port 44990)
┌──────────────────────────▼─────────────────────────────┐
│          downnuxd (Rust, src-tauri/daemon)             │
│   Background Service (Auto-Launched by Tauri / systemd)│
│   Hybrid Engine: aria2c (Files/Torrents) + yt-dlp      │
│   SQLite Write-Ahead Logging (WAL) State Database      │
└──────────────┬──────────────────────────┬──────────────┘
               │                          │
┌──────────────▼────────────┐  ┌──────────▼──────────────┐
│        apps/gui           │  │      CLI (downnux)      │
│ Native Desktop Window / UI│  │ Terminal Control Client │
└───────────────────────────┘  └─────────────────────────┘
```

---

## Credits & License

DownNux Manager is engineered with ❤️ by the [**HoodTech**](https://hoodtech.my.id/) team.

* **Project Lead & Organization**: [HoodTech](https://hoodtech.my.id/) (<https://hoodtech.my.id/>)
* **Underlying Engines**: `aria2`, `yt-dlp`, `FFmpeg`, `Tauri`
* **License**: Released under the **GNU General Public License v3.0 (GPLv3)**. See [LICENSE](LICENSE) for details.

Copyright (C) 2026 [**HoodTech**](https://hoodtech.my.id/).

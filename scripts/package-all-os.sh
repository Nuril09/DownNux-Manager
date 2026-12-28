#!/usr/bin/env bash
# ==============================================================================
# DownNux Manager — Linux and Browser Extension Release Packager
# Windows and macOS installers are built by .github/workflows/release.yml
# Developed by HoodTech <https://github.com/Nuril09/DownNux-Manager>
# GNU General Public License v3.0
# ==============================================================================

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST_DIR="$ROOT_DIR/dist"
TMP_STAGE="$ROOT_DIR/build/stage"
VERSION="$(node -p "JSON.parse(require('fs').readFileSync('$ROOT_DIR/package.json', 'utf8')).version")"

echo "=== Packaging DownNux Manager Multiplatform Bundles v${VERSION} ==="
mkdir -p "$DIST_DIR"
rm -rf "$TMP_STAGE"
mkdir -p "$TMP_STAGE"

# 1. Build fresh Linux .deb package (also rebuilds standalone daemon & GUI)
echo "[*] Building Debian package..."
bash "$ROOT_DIR/scripts/build-deb.sh"

# 2. Package Linux Portable (.tar.gz)
echo "[*] Packaging Linux Portable bundle..."
LINUX_STAGE="$TMP_STAGE/downnux-manager_${VERSION}_linux_x64"
mkdir -p "$LINUX_STAGE/bin" "$LINUX_STAGE/apps/gui" "$LINUX_STAGE/apps/extension" "$LINUX_STAGE/scripts"
cp "$ROOT_DIR/src-tauri/bin/downnuxd" "$LINUX_STAGE/bin/"
cp -r "$ROOT_DIR/apps/gui/dist" "$LINUX_STAGE/apps/gui/"
cp -r "$ROOT_DIR/apps/gui/public" "$LINUX_STAGE/apps/gui/"
cp -r "$ROOT_DIR/apps/extension/"* "$LINUX_STAGE/apps/extension/"
cp "$ROOT_DIR/scripts/serve-gui.mjs" "$LINUX_STAGE/scripts/"
cp "$ROOT_DIR/scripts/downnux-desktop.py" "$LINUX_STAGE/scripts/"
cp "$ROOT_DIR/package.json" "$LINUX_STAGE/"
cp "$ROOT_DIR/README.md" "$LINUX_STAGE/"

cat > "$LINUX_STAGE/start-downnux.sh" << 'EOF'
#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

echo "=========================================================="
echo " Starting DownNux Manager (Linux Portable)"
echo "=========================================================="
node scripts/serve-gui.mjs >/dev/null 2>&1 &
GUI_PID=$!
./bin/downnuxd >/dev/null 2>&1 &
DAEMON_PID=$!

cleanup() {
  kill $GUI_PID $DAEMON_PID 2>/dev/null || true
}
trap cleanup EXIT INT TERM

sleep 1
if [ -f "scripts/downnux-desktop.py" ] && which python3 >/dev/null 2>&1; then
  python3 scripts/downnux-desktop.py
elif which xdg-open >/dev/null 2>&1; then
  xdg-open "http://localhost:1420"
  wait $DAEMON_PID
else
  echo "Open http://localhost:1420 in your browser."
  wait $DAEMON_PID
fi
EOF
chmod +x "$LINUX_STAGE/start-downnux.sh"

tar -czf "$DIST_DIR/downnux-manager_${VERSION}_linux_x64.tar.gz" -C "$TMP_STAGE" "downnux-manager_${VERSION}_linux_x64"
echo "[✓] Built: $DIST_DIR/downnux-manager_${VERSION}_linux_x64.tar.gz"

# 3. Package Browser Extension (.zip)
echo "[*] Packaging Browser Extension..."
rm -f "$DIST_DIR/downnux-extension_${VERSION}.zip"
(cd "$ROOT_DIR/apps/extension" && zip -r -q "$DIST_DIR/downnux-extension_${VERSION}.zip" .)
echo "[✓] Built: $DIST_DIR/downnux-extension_${VERSION}.zip"

# Clean temporary stage
rm -rf "$TMP_STAGE"

echo ""
echo "=== Summary of Multiplatform Release Files (v${VERSION}) ==="
ls -lh "$DIST_DIR"/*${VERSION}*

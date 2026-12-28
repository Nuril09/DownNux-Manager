import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, "../apps/gui/dist");

const mime = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};

/** File di dalam dist, atau index.html untuk path lain (termasuk upaya keluar folder lewat ".."). */
function resolveFile(url) {
  const index = path.join(dist, "index.html");
  try {
    const file = path.resolve(dist, "." + path.posix.join("/", decodeURIComponent(url.split("?")[0])));
    if (!file.startsWith(dist + path.sep)) return index;
    return fs.statSync(file).isFile() ? file : index;
  } catch {
    return index;
  }
}

const server = http.createServer((req, res) => {
  const file = resolveFile(req.url ?? "/");
  const ext = path.extname(file);
  res.writeHead(200, {
    "Content-Type": mime[ext] || "text/plain",
    "Cache-Control": "no-cache",
  });
  fs.createReadStream(file).on("error", () => res.destroy()).pipe(res);
});

// Hanya untuk komputer ini; jangan buka ke jaringan lokal.
server.listen(1420, "127.0.0.1", () => {
  console.log("DownNux GUI listening on http://localhost:1420");
});

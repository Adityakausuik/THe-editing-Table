import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const xmasRootDir = path.resolve(__dirname, "..");
const repoRootDir = path.resolve(xmasRootDir, "..");
const clientDistDir = path.join(repoRootDir, "client", "dist");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime"
};

function safeResolve(baseDir, urlPath) {
  const cleanRel = decodeURIComponent(urlPath.split("?")[0]).replace(/^\/+/, "");
  const resolved = path.resolve(baseDir, cleanRel);
  if (!resolved.startsWith(baseDir)) return null;
  return resolved;
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    "Cache-Control": "no-store"
  });
  fs.createReadStream(filePath).pipe(res);
}

export function createPreviewServer() {
  const pendingChunkResponses = new Set();

  const server = http.createServer((req, res) => {
    const reqUrl = req.url || "/";
    const urlPath = reqUrl.split("?")[0];
    const cookies = String(req.headers.cookie || "");

    // Demo-only endpoint to release any held HomePage lazy chunk immediately
    if (urlPath === "/__preview/release-home") {
      for (const timer of pendingChunkResponses) {
        clearTimeout(timer.id);
        timer.flush();
      }
      pendingChunkResponses.clear();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    // Serve Christmas Theme files cleanly under /christmas-theme/*
    if (urlPath.startsWith("/christmas-theme")) {
      const subPath = urlPath === "/christmas-theme" ? "/preview/index.html" : urlPath.slice("/christmas-theme".length);
      let filePath = safeResolve(xmasRootDir, subPath);
      if (filePath && fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      if (filePath && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        sendFile(res, filePath);
        return;
      }
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    // Serve Preview Studio shell cleanly under /preview
    if (urlPath === "/preview" || urlPath === "/preview/") {
      sendFile(res, path.join(__dirname, "index.html"));
      return;
    }
    if (urlPath.startsWith("/preview/")) {
      const filePath = safeResolve(xmasRootDir, urlPath);
      if (filePath && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        sendFile(res, filePath);
        return;
      }
    }

    // Demo fallback API response so client renders smoothly without live backend mutation
    if (urlPath.startsWith("/api/")) {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ success: true, data: [] }));
      return;
    }

    // Serve existing built website files (untouched client/dist)
    if (!fs.existsSync(clientDistDir)) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("client/dist not found. Run `npm run build -w client` first.");
      return;
    }

    const relPath = urlPath === "/" ? "/index.html" : urlPath;
    let targetFile = safeResolve(clientDistDir, relPath);
    if (!targetFile || !fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
      targetFile = path.join(clientDistDir, "index.html");
    }

    // When Preview Studio enables "Loading Screen" preview mode via cookie, hold the lazy HomePage chunk
    const isHomeChunk = /\/assets\/HomePage-[^/]+\.js$/.test(urlPath);
    if (isHomeChunk && cookies.includes("tet_hold_home=1")) {
      const entry = {
        id: null,
        flush: () => {
          if (!res.writableEnded) sendFile(res, targetFile);
        }
      };
      entry.id = setTimeout(() => {
        pendingChunkResponses.delete(entry);
        entry.flush();
      }, 60000);
      pendingChunkResponses.add(entry);
      req.on("close", () => {
        clearTimeout(entry.id);
        pendingChunkResponses.delete(entry);
      });
      return;
    }

    sendFile(res, targetFile);
  });

  return server;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const port = Number(process.env.PORT || 4185);
  const server = createPreviewServer();
  server.listen(port, "127.0.0.1", () => {
    const addr = server.address();
    console.log(`Christmas Theme Isolated Preview Studio running at:`);
    console.log(`  http://127.0.0.1:${addr.port}/preview/`);
  });
}

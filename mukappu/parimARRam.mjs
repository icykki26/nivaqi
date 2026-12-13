// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// Serves the built front end (out/) and passes /api and /healthz on to the eTamil API. No dependencies: Node's own http only.
// Usage: node parimARRam.mjs [port] [api-port]      (defaults 3000 and 8100)
import http from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "out");
const port = Number(process.argv[2] ?? 3000);
const apiPort = Number(process.argv[3] ?? 8100);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain", ".woff2": "font/woff2" };

function pass(req, res) {
  const up = http.request({ host: "127.0.0.1", port: apiPort, path: req.url, method: req.method, headers: { ...req.headers, host: `127.0.0.1:${apiPort}` } }, (r) => { res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res); });
  up.on("error", () => { res.writeHead(502, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: "The API is not running (start it with the launcher)" })); });
  req.pipe(up);
}

http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname.startsWith("/api/") || url.pathname === "/healthz") return pass(req, res);
  let file = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) file = join(root, "404.html");
  if (!existsSync(file)) { res.writeHead(404); return res.end("Not found"); }
  res.writeHead(file.endsWith("404.html") ? 404 : 200, { "Content-Type": types[extname(file)] ?? "application/octet-stream", "Cache-Control": file.includes("_next") ? "public, max-age=31536000, immutable" : "no-cache" });
  createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => console.log(`nivaqi on http://127.0.0.1:${port}  (API → ${apiPort})`));

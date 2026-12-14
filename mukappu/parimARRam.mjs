// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// Serves the built front end (out/) and passes /api and /healthz on to the eTamil API. No dependencies: Node's own http only.
// It is also the front door of the installation, so it does what a front door does: security headers, a body size limit, a rate limit on
// sign-in and password routes, an upstream timeout, and one log line per request without a query string or a body (they can hold personal data).
// Usage: node parimARRam.mjs [port] [api-port]      (defaults 3000 and 8100)
// Environment: NIVAQI_PRODUCTION=1       adds HSTS when the request came in over HTTPS (X-Forwarded-Proto)
//              NIVAQI_TRUST_PROXY=1      take the client address from X-Forwarded-For (only behind a proxy you control)
//              NIVAQI_DEMO=1             tells the sign-in screen (through /config.json) to show the demo users; without it the screen shows none
//              NIVAQI_RATE_AUTH=10       sign-in and password attempts per minute per client address (default 10)
//              NIVAQI_RATE_API=600       other API calls per minute per client address (default 600)
import http from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "out");
const port = Number(process.argv[2] ?? 3000);
const apiPort = Number(process.argv[3] ?? 8100);
const production = process.env.NIVAQI_PRODUCTION === "1";
const trustProxy = process.env.NIVAQI_TRUST_PROXY === "1";
const rateAuth = Number(process.env.NIVAQI_RATE_AUTH ?? 10);
const rateApi = Number(process.env.NIVAQI_RATE_API ?? 600);
const MAX_BODY = 1024 * 1024;
const UPSTREAM_MS = 60_000;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain", ".woff2": "font/woff2" };

// Next's static export writes small inline scripts for hydration, so script-src needs 'unsafe-inline'. Everything else is closed.
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; " +
  "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
function securityHeaders(req) {
  const h = {
    "Content-Security-Policy": CSP, "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()", "Cross-Origin-Opener-Policy": "same-origin",
  };
  if (production && req.headers["x-forwarded-proto"] === "https") h["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  return h;
}

// A fixed one-minute window per client address and bucket. Small and in memory: enough to slow a guesser, not a distributed attack.
const windows = new Map();
function limited(key, max) {
  const now = Date.now();
  let w = windows.get(key);
  if (!w || now - w.start >= 60_000) { w = { start: now, n: 0 }; windows.set(key, w); }
  w.n += 1;
  return w.n > max ? Math.ceil((60_000 - (now - w.start)) / 1000) : 0;
}
setInterval(() => { const cut = Date.now() - 120_000; for (const [k, w] of windows) if (w.start < cut) windows.delete(k); }, 60_000).unref();

function clientAddress(req) {
  if (trustProxy) { const f = req.headers["x-forwarded-for"]; if (typeof f === "string" && f) return f.split(",")[0].trim(); }
  return req.socket.remoteAddress ?? "unknown";
}
function send(req, res, status, body, extra = {}) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...securityHeaders(req), ...extra });
  res.end(JSON.stringify(body));
}

function pass(req, res) {
  const path = (req.url ?? "/").split("?")[0];
  const who = clientAddress(req);
  const isAuth = path.startsWith("/api/v1/auth/");
  const wait = isAuth ? limited(`auth:${who}`, rateAuth) : limited(`api:${who}`, rateApi);
  if (wait) return send(req, res, 429, { error: "Too many requests. Try again shortly." }, { "Retry-After": String(wait) });
  const declared = Number(req.headers["content-length"] ?? 0);
  if (declared > MAX_BODY) return send(req, res, 413, { error: "The request is too large." });
  const headers = { ...req.headers, host: `127.0.0.1:${apiPort}`, connection: "close" };
  delete headers["x-forwarded-for"]; delete headers["x-forwarded-proto"];
  const up = http.request({ host: "127.0.0.1", port: apiPort, path: req.url, method: req.method, headers, timeout: UPSTREAM_MS, agent: false }, (r) => {
    res.writeHead(r.statusCode ?? 502, { ...r.headers, "Cache-Control": "no-store", ...securityHeaders(req) });
    r.pipe(res);
  });
  up.on("timeout", () => { up.destroy(); if (!res.headersSent) send(req, res, 504, { error: "The API took too long to answer." }); });
  up.on("error", () => { if (!res.headersSent) send(req, res, 502, { error: "The API is not running." }); });
  let size = 0;
  req.on("data", (c) => { size += c.length; if (size > MAX_BODY) { up.destroy(); req.destroy(); } });
  req.pipe(up);
}

http.createServer((req, res) => {
  const started = Date.now();
  res.on("finish", () => console.log(`${new Date().toISOString()} ${clientAddress(req)} ${req.method} ${(req.url ?? "").split("?")[0]} ${res.statusCode} ${Date.now() - started}ms`));
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname.startsWith("/api/") || url.pathname === "/healthz") return pass(req, res);
  if (url.pathname === "/config.json" && req.method === "GET") return send(req, res, 200, { demo: process.env.NIVAQI_DEMO === "1" });
  if (req.method !== "GET" && req.method !== "HEAD") return send(req, res, 405, { error: "Method not allowed." }, { Allow: "GET, HEAD" });
  let file;
  try { file = normalize(join(root, decodeURIComponent(url.pathname))); } catch { return send(req, res, 400, { error: "Bad request." }); }
  if (file !== root && !file.startsWith(root + sep)) return send(req, res, 403, { error: "Forbidden." });
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) file = join(root, "404.html");
  if (!existsSync(file)) return send(req, res, 404, { error: "Not found." });
  res.writeHead(file.endsWith("404.html") ? 404 : 200, { "Content-Type": types[extname(file)] ?? "application/octet-stream", "Cache-Control": file.includes("_next") ? "public, max-age=31536000, immutable" : "no-cache", ...securityHeaders(req) });
  if (req.method === "HEAD") return res.end();
  createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => console.log(`nivaqi on http://127.0.0.1:${port}  (API → ${apiPort})${production ? "  [production]" : ""}`));

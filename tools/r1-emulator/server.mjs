/* R1 Emulator dev server — zero dependencies.
 *
 *   node tools/r1-emulator/server.mjs          (defaults to port 8787)
 *   PORT=9000 node tools/r1-emulator/server.mjs
 *
 * Serves the repo at the web root so each app's "../../shared/..." paths resolve exactly
 * as they do when hosted at a domain root on the device. Every app index.html is served
 * with the mock-bridge script injected as the first <head> child, so Creations run
 * unmodified. The emulator shell UI is at http://localhost:<port>/. */

import { createServer } from "node:http";
import { readFile, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, extname, normalize, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = normalize(join(HERE, "..", ".."));
const PORT = Number(process.env.PORT || process.argv[2] || 8787);

const MIME = {
  ".html": "text/html;charset=utf-8", ".js": "text/javascript;charset=utf-8",
  ".mjs": "text/javascript;charset=utf-8", ".css": "text/css;charset=utf-8",
  ".json": "application/json;charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".gif": "image/gif", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".webp": "image/webp", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf",
  ".wav": "audio/wav", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".txt": "text/plain;charset=utf-8",
};

const NON_APP = new Set([
  "node_modules", ".git", ".vscode", "tools", "backend", "docs", "clawhound",
  "shared", "r1-launcher", "memory", ".github",
]);

const BRIDGE_TAG = '<script src="/__r1emu/bridge.js"></script>';

async function listApps() {
  const out = [];
  const entries = await readdir(ROOT, { withFileTypes: true });
  for (const e of entries) {
    if (!e.isDirectory() || e.name.startsWith(".") || NON_APP.has(e.name)) continue;
    if (existsSync(join(ROOT, e.name, "index.html"))) out.push(e.name);
  }
  return out.sort();
}

function send(res, code, type, body) {
  res.writeHead(code, { "content-type": type, "cache-control": "no-store" });
  res.end(body);
}

async function serveFile(res, fsPath, inject) {
  const ext = extname(fsPath).toLowerCase();
  if (inject) {
    let html = await readFile(fsPath, "utf8");
    if (!html.includes("/__r1emu/bridge.js")) {
      html = /<head[^>]*>/i.test(html)
        ? html.replace(/<head[^>]*>/i, (m) => m + "\n" + BRIDGE_TAG)
        : BRIDGE_TAG + "\n" + html;
    }
    return send(res, 200, "text/html;charset=utf-8", html);
  }
  send(res, 200, MIME[ext] || "application/octet-stream", await readFile(fsPath));
}

const server = createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, "http://localhost").pathname);

    if (p === "/") return serveFile(res, join(HERE, "emulator.html"), false);
    if (p === "/__r1emu/bridge.js") return serveFile(res, join(HERE, "bridge.js"), false);
    if (p === "/__r1emu/apps")
      return send(res, 200, "application/json;charset=utf-8", JSON.stringify(await listApps()));

    let fsPath = normalize(join(ROOT, p));
    if (fsPath !== ROOT && !fsPath.startsWith(ROOT + sep)) return send(res, 403, "text/plain", "forbidden");
    if (existsSync(fsPath) && (await stat(fsPath)).isDirectory()) fsPath = join(fsPath, "index.html");
    if (!existsSync(fsPath)) return send(res, 404, "text/plain", "not found: " + p);

    return serveFile(res, fsPath, fsPath.toLowerCase().endsWith("index.html"));
  } catch (err) {
    send(res, 500, "text/plain", String(err && err.stack ? err.stack : err));
  }
});

server.listen(PORT, () => {
  console.log(`R1 emulator serving ${ROOT}`);
  console.log(`  open  http://localhost:${PORT}`);
});

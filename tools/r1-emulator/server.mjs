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

const LLM_URL   = process.env.EMULATOR_LLM_URL      || "http://localhost:11500/v1";
const LLM_MODEL = process.env.EMULATOR_LLM_MODEL    || process.env.DEFAULT_LLM_MODEL || "qwen3:14b";
const VIS_MODEL = process.env.EMULATOR_VISION_MODEL || LLM_MODEL;

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", c => { data += c; });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

async function handleLLM(req, res) {
  res.setHeader("access-control-allow-origin", "*");
  let payload;
  try {
    payload = JSON.parse(await readBody(req));
  } catch (e) {
    return send(res, 400, "application/json", JSON.stringify({ error: "bad json: " + e.message }));
  }
  const prompt   = payload.prompt || payload.message || "";
  const model    = payload.image ? VIS_MODEL : LLM_MODEL;
  const messages = [];
  if (payload.system) messages.push({ role: "system", content: payload.system });
  if (payload.image) {
    messages.push({ role: "user", content: [
      { type: "text", text: prompt || "What do you see in this image?" },
      { type: "image_url", image_url: { url: payload.image } },
    ]});
  } else {
    messages.push({ role: "user", content: prompt });
  }
  try {
    const r = await fetch(`${LLM_URL}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model, messages, max_tokens: payload.max_tokens || 500, temperature: 0.7 }),
    });
    const data   = await r.json();
    const result = data.choices?.[0]?.message?.content ?? data.error?.message ?? "(no response)";
    return send(res, 200, "application/json;charset=utf-8", JSON.stringify({ result }));
  } catch (err) {
    return send(res, 503, "application/json", JSON.stringify({ error: String(err.message) }));
  }
}

async function handleStatic(res, p) {
  let fsPath = normalize(join(ROOT, p));
  if (fsPath !== ROOT && !fsPath.startsWith(ROOT + sep)) return send(res, 403, "text/plain", "forbidden");
  if (existsSync(fsPath) && (await stat(fsPath)).isDirectory()) fsPath = join(fsPath, "index.html");
  if (!existsSync(fsPath)) return send(res, 404, "text/plain", "not found: " + p);
  return serveFile(res, fsPath, fsPath.toLowerCase().endsWith("index.html"));
}

const server = createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (p === "/")                return serveFile(res, join(HERE, "emulator.html"), false);
    if (p === "/__r1emu/bridge.js") return serveFile(res, join(HERE, "bridge.js"), false);
    if (p === "/__r1emu/apps")    return send(res, 200, "application/json;charset=utf-8", JSON.stringify(await listApps()));
    if (p === "/__r1emu/llm" && req.method === "POST")    return handleLLM(req, res);
    if (p === "/__r1emu/llm" && req.method === "OPTIONS") {
      res.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" });
      return res.end();
    }
    return handleStatic(res, p);
  } catch (err) {
    send(res, 500, "text/plain", String(err && err.stack ? err.stack : err));
  }
});

server.listen(PORT, () => {
  console.log(`R1 emulator serving ${ROOT}`);
  console.log(`  open  http://localhost:${PORT}`);
});

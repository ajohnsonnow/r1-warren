/* Phase A0 + infra/routing oracle — deterministic, no browser.
 * Enumerates the canonical app set (same rule as server.mjs listApps), reads each index.html,
 * and emits app-index.json: census + static signals (LOC, canvas, llm, infra deps, sensors,
 * screens, buttons) merged with warren-apps.js metadata (category/title/description/featured).
 *
 *   node audit-2026-06-29/classify-apps.mjs
 */
import { readdirSync, existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");           // audit-2026-06-29 -> r1-emulator -> tools -> repo root
const OUT = HERE;

const NON_APP = new Set([
  "node_modules", ".git", ".vscode", "tools", "backend", "docs", "clawhound",
  "shared", "r1-launcher", "memory", ".github",
]);

function listApps() {
  return readdirSync(ROOT, { withFileTypes: true })
    .filter(e => e.isDirectory() && !e.name.startsWith(".") && !NON_APP.has(e.name))
    .filter(e => existsSync(join(ROOT, e.name, "index.html")))
    .map(e => e.name).sort();
}

// parse warren-apps.js (plain script: const WARREN_APPS = [...]) without executing the gallery
function loadRegistry() {
  const txt = readFileSync(join(ROOT, "shared", "warren-apps.js"), "utf8");
  try {
    const apps = new Function(txt + "\n;return (typeof WARREN_APPS!=='undefined'?WARREN_APPS:[]);")();
    const map = {};
    for (const a of apps) if (a && a.id) map[a.id] = a;
    return map;
  } catch (e) { console.error("registry parse failed:", e.message); return {}; }
}

const count = (re, s) => (s.match(re) || []).length;

function classify(slug) {
  const html = readFileSync(join(ROOT, slug, "index.html"), "utf8");
  const loc = html.split(/\r?\n/).length;
  const needs_openclaw = /\bocSend\b|\bocReceive\b|openclaw/i.test(html);
  const needs_gateway = /midnight-1|tail3299b7|sendToBackend|r1-backend-client|backendClient/i.test(html);
  const calls_llm = /sendMessage\s*\(|PluginMessageHandler|sendToLLM|wantsR1Response|creation\.sendMessage/i.test(html);
  const uses_stt = /CreationVoiceHandler|sttEnded/i.test(html);
  const uses_camera = /captureImage|getUserMedia/i.test(html);
  const uses_accel = /devicemotion|accelerometer|startAccel|onShake|onTilt|deviceorientation|startCompass/i.test(html);
  const has_canvas = /<canvas[\s>]/i.test(html);
  const imports_sdk = /r1-sdk-helpers/i.test(html);
  const buttons = count(/<button[\s>]/gi, html);
  // crude screen count: distinct elements carrying a "screen" class/id (the repo's multi-screen idiom)
  const screenClass = count(/class="[^"]*\bscreen\b[^"]*"/gi, html);
  const screenId = count(/id="[^"]*screen[^"]*"/gi, html);
  const screens_declared = Math.max(screenClass, screenId);
  const infra = needs_openclaw ? "NEEDS_OPENCLAW" : needs_gateway ? "NEEDS_GATEWAY" : "STANDALONE";
  return {
    loc, infra, needs_openclaw, needs_gateway,
    calls_llm, uses_stt, uses_camera, uses_accel, has_canvas, imports_sdk,
    buttons, screens_declared,
  };
}

const reg = loadRegistry();
const slugs = listApps();
const out = {};
let regHit = 0;
for (const slug of slugs) {
  const meta = reg[slug] || null;
  if (meta) regHit++;
  out[slug] = {
    slug,
    category: meta?.category || "uncategorized",
    title: meta?.title || slug,
    description: meta?.description || "",
    longDescription: meta?.longDescription || "",
    tags: meta?.tags || [],
    featured: !!meta?.featured,
    in_registry: !!meta,
    ...classify(slug),
  };
}

const agg = {
  generated: "2026-06-29",
  total_apps: slugs.length,
  in_registry: regHit,
  not_in_registry: slugs.length - regHit,
  registry_entries: Object.keys(reg).length,
  counts: {
    needs_openclaw: slugs.filter(s => out[s].needs_openclaw).length,
    needs_gateway: slugs.filter(s => out[s].needs_gateway).length,
    standalone: slugs.filter(s => out[s].infra === "STANDALONE").length,
    calls_llm: slugs.filter(s => out[s].calls_llm).length,
    uses_stt: slugs.filter(s => out[s].uses_stt).length,
    uses_camera: slugs.filter(s => out[s].uses_camera).length,
    uses_accel: slugs.filter(s => out[s].uses_accel).length,
    has_canvas: slugs.filter(s => out[s].has_canvas).length,
    imports_sdk: slugs.filter(s => out[s].imports_sdk).length,
  },
  by_category: {},
};
for (const s of slugs) agg.by_category[out[s].category] = (agg.by_category[out[s].category] || 0) + 1;

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "app-index.json"), JSON.stringify({ agg, apps: out }, null, 2));
console.log(JSON.stringify(agg, null, 2));
console.log(`\napp-index.json written for ${slugs.length} apps (${regHit} in registry).`);

/* Context-aware WCAG contrast fixer (deterministic — no LLM). Unlike fix-contrast.mjs (which replaced
 * color literals GLOBALLY and so could never touch a value used as BOTH text and background), this:
 *   1. reads the FULL per-node contrast-fail list from the bridge (report().contrast),
 *   2. for each failing (fg,bg) pair, either LIGHTENS the text (dark background) or DARKENS the
 *      background (light background) to meet the AA target,
 *   3. replaces the literal ONLY in the matching CSS context — `color:`/`fill:`/`fillStyle`/`strokeStyle`
 *      for text, `background`/`background-color`/`border` for fills — so a shared literal is SPLIT, not
 *      clobbered. Gradients/url() are left alone (the literal isn't immediately after `background:`).
 *
 *   node fix-contrast-ctx.mjs               # all apps
 *   node fix-contrast-ctx.mjs --dry retro   # report only, filter by slug substring
 */

import { chromium } from "playwright";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { startServer, listApps, runPool, openApp, report, HERE } from "./harness.mjs";

const ROOT = join(HERE, "..", "..");
const PORT = Number(process.env.PORT || 8787);
const CONCURRENCY = Number(process.env.CONCURRENCY || 8);
const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const filter = args.find(a => !a.startsWith("--")) || null;

const lum = ([r, g, b]) => { const a = [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
const contrast = (c1, c2) => { const l1 = lum(c1), l2 = lum(c2); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
const parseRGB = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(",").map(x => parseFloat(x)); return [p[0], p[1], p[2]]; };
const toHex = (c) => "#" + c.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");

function hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}

function resolveColor(tok) {
  let m;
  const named = { white: [255, 255, 255], black: [0, 0, 0], silver: [192, 192, 192], gray: [128, 128, 128], grey: [128, 128, 128] };
  const lc = tok.toLowerCase();
  if (named[lc]) return named[lc];
  if ((m = tok.match(/^#([0-9a-f]{3})$/i))) return [0, 1, 2].map(i => parseInt(m[1][i] + m[1][i], 16));
  if ((m = tok.match(/^#([0-9a-f]{6})$/i))) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  if ((m = tok.match(/^rgba?\(([^)]+)\)$/i))) { const p = m[1].split(",").map(x => parseFloat(x)); return [p[0], p[1], p[2]]; }
  if ((m = tok.match(/^hsla?\(([^)]+)\)$/i))) { const p = m[1].split(/[, ]+/).map(x => parseFloat(x)); return hslToRgb(p[0], p[1], p[2]); }
  return null;
}
const COLOR_RE = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:white|black|silver|gray|grey)\b/gi;
const near = (a, b) => Math.abs(a[0] - b[0]) <= 4 && Math.abs(a[1] - b[1]) <= 4 && Math.abs(a[2] - b[2]) <= 4;

// move `from` toward/away to reach `target` contrast against `against`; lighten if `against` is dark.
function raise(from, against, target) {
  const dark = lum(against) < 0.5;
  for (let t = 0; t <= 1.0001; t += 0.02) {
    const nf = dark ? from.map(c => c + (255 - c) * t) : from.map(c => c * (1 - t));
    if (contrast(nf.map(Math.round), against) >= target) return nf.map(Math.round);
  }
  return dark ? [255, 255, 255] : [0, 0, 0];
}

const TEXT_BEFORE = /(?:color|fill)\s*:\s*$|(?:fillStyle|strokeStyle)\s*=\s*['"]$/i;
const BG_BEFORE = /background(?:-color)?\s*:\s*$|border[a-z-]*\s*:\s*[^;{}]*$/i;

function applyFixes(html, targets) {
  let changed = 0;
  const out = html.replace(COLOR_RE, (tok, offset, str) => {
    const rgb = resolveColor(tok);
    if (!rgb) return tok;
    const t = targets.find(x => near(x.rgb, rgb));
    if (!t) return tok;
    const before = str.slice(Math.max(0, offset - 40), offset);
    if (t.textHex && TEXT_BEFORE.test(before) && t.textHex.toLowerCase() !== tok.toLowerCase()) { changed++; return t.textHex; }
    if (t.bgHex && BG_BEFORE.test(before) && t.bgHex.toLowerCase() !== tok.toLowerCase()) { changed++; return t.bgHex; }
    return tok;
  });
  return { out, changed };
}

const srv = await startServer(PORT);
const base = `http://localhost:${PORT}`;
let apps = await listApps(base);
if (filter) apps = apps.filter(a => a.includes(filter));
const browser = await chromium.launch();
console.log(`Context-aware contrast pass: ${apps.length} apps @ ${CONCURRENCY} …`);

const data = await runPool(apps, CONCURRENCY, async (slug) => {
  const a = await openApp(browser, base, slug);
  let fails = [];
  try { await a.page.waitForTimeout(140); const r = await report(a.page); fails = (r && r.contrast) || []; } catch (_) {}
  await a.dispose();
  return { slug, fails };
});
await browser.close(); srv.kill();

let appsWithFails = 0, patched = 0, literals = 0, skipped = 0;
for (const { slug, fails } of data) {
  if (!fails.length) continue;
  appsWithFails++;
  const file = join(ROOT, slug, "index.html");
  if (!existsSync(file)) continue;
  const html = readFileSync(file, "utf8");

  // Build per-color targets: dark bg → raise the TEXT; light bg → darken the BACKGROUND.
  const byColor = new Map();
  for (const f of fails) {
    const fg = parseRGB(f.fg), bg = parseRGB(f.bg);
    if (!fg || !bg) { skipped++; continue; }
    const target = f.min || 4.5;
    if (lum(bg) < 0.5) {
      const raised = raise(fg, bg, target);
      const k = toHex(fg), prev = byColor.get(k) || { rgb: fg.map(Math.round) };
      if (!prev.textHex || lum(raised) > lum(resolveColor(prev.textHex))) prev.textHex = toHex(raised);
      byColor.set(k, prev);
    } else {
      const raised = raise(bg, fg, target);
      const k = toHex(bg), prev = byColor.get(k) || { rgb: bg.map(Math.round) };
      if (!prev.bgHex || Math.abs(lum(resolveColor(prev.bgHex)) - lum(fg)) < Math.abs(lum(raised) - lum(fg))) prev.bgHex = toHex(raised);
      byColor.set(k, prev);
    }
  }
  const targets = [...byColor.values()];
  const { out, changed } = applyFixes(html, targets);
  if (changed) { if (!DRY) writeFileSync(file, out); patched++; literals += changed; }
}

console.log(`\n${DRY ? "[dry] " : ""}apps with fails: ${appsWithFails} · files ${DRY ? "would patch" : "patched"}: ${patched} · literals: ${literals}` + (skipped ? ` · ${skipped} non-rgb skipped` : ""));
console.log(`Re-audit: node tools/r1-emulator/audit.mjs ${filter || ""}`.trim());

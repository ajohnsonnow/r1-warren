/* Automated WCAG contrast raiser (deterministic — no LLM). Loads each app in the emulator, reads the
 * bridge's contrast audit (failing text nodes with computed fg/bg/ratio), computes a raised text color
 * (minimal lighten/darken toward the AA target on the ACTUAL background, preserving hue), then patches
 * the source: it RESOLVES every color literal in the file (hex / rgb / rgba / hsl / hsla) to RGB and
 * replaces any that matches a failing color — so it catches every color format, not just hex.
 *
 *   node fix-contrast.mjs                  # all apps (idempotent — already-raised apps get 0 fails)
 *   node fix-contrast.mjs metronome        # filter by slug substring
 *   node fix-contrast.mjs --dry metronome  # report only, no writes
 */

import { chromium } from "playwright";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { startServer, listApps, runPool, openApp, report, HERE } from "./harness.mjs";

const ROOT = join(HERE, "..", "..");
const PORT = Number(process.env.PORT || 8799);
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

// resolve any CSS color literal token to [r,g,b]; null if not a color we handle
function resolveColor(tok) {
  let m;
  if ((m = tok.match(/^#([0-9a-f]{3})$/i))) return [0, 1, 2].map(i => parseInt(m[1][i] + m[1][i], 16));
  if ((m = tok.match(/^#([0-9a-f]{6})$/i))) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  if ((m = tok.match(/^rgba?\(([^)]+)\)$/i))) { const p = m[1].split(",").map(x => parseFloat(x)); return [p[0], p[1], p[2]]; }
  if ((m = tok.match(/^hsla?\(([^)]+)\)$/i))) { const p = m[1].split(/[, ]+/).map(x => parseFloat(x)); return hslToRgb(p[0], p[1], p[2]); }
  return null;
}
const COLOR_RE = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g;
const near = (a, b) => Math.abs(a[0] - b[0]) <= 3 && Math.abs(a[1] - b[1]) <= 3 && Math.abs(a[2] - b[2]) <= 3;

function raise(fg, bg, target) {
  const dark = lum(bg) < 0.5;
  for (let t = 0; t <= 1.0001; t += 0.02) {
    const nf = dark ? fg.map(c => c + (255 - c) * t) : fg.map(c => c * (1 - t));
    if (contrast(nf.map(Math.round), bg) >= target) return nf.map(Math.round);
  }
  return dark ? [255, 255, 255] : [0, 0, 0];
}

const srv = await startServer(PORT);
const base = `http://localhost:${PORT}`;
let apps = await listApps(base);
if (filter) apps = apps.filter(a => a.includes(filter));
const browser = await chromium.launch();
console.log(`Contrast pass: scanning ${apps.length} apps @ ${CONCURRENCY} …`);

const data = await runPool(apps, CONCURRENCY, async (slug) => {
  const a = await openApp(browser, base, slug);
  let fails = [];
  try { await a.page.waitForTimeout(120); const r = await report(a.page); fails = (r && r.contrast) || []; } catch (_) {}
  await a.dispose();
  return { slug, fails };
});
await browser.close(); srv.kill();

let appsWithFails = 0, patched = 0, colorsRaised = 0, skipped = 0;
for (const { slug, fails } of data) {
  if (!fails.length) continue;
  appsWithFails++;
  const file = join(ROOT, slug, "index.html");
  if (!existsSync(file)) continue;
  let html = readFileSync(file, "utf8");

  // Try to raise the TEXT; if the text is already extreme (e.g. white on a mid-tone button) and can't
  // be raised enough, darken/lighten the BACKGROUND color instead so the text meets contrast.
  const fgT = new Map(), bgT = new Map();
  for (const f of fails) {
    const fg = parseRGB(f.fg), bg = parseRGB(f.bg);
    if (!fg || !bg) { skipped++; continue; }
    const target = f.min || 4.5;
    const rFg = raise(fg, bg, target);
    if (contrast(rFg, bg) >= target && toHex(rFg) !== toHex(fg)) {
      const k = toHex(fg), prev = fgT.get(k);
      if (!prev || lum(rFg) > lum(prev.raised)) fgT.set(k, { rgb: fg.map(Math.round), hex: toHex(rFg), raised: rFg });
    } else {
      const rBg = raise(bg, fg, target);
      if (toHex(rBg) !== toHex(bg)) {
        const k = toHex(bg), prev = bgT.get(k);
        if (!prev || Math.abs(lum(rBg) - lum(fg)) > Math.abs(lum(prev.raised) - lum(fg))) bgT.set(k, { rgb: bg.map(Math.round), hex: toHex(rBg), raised: rBg });
      }
    }
  }
  const targets = [...fgT.values()].map(t => ({ rgb: t.rgb, hex: t.hex }));
  for (const [k, t] of bgT) if (!fgT.has(k)) targets.push({ rgb: t.rgb, hex: t.hex });

  let changed = 0;
  const out = html.replace(COLOR_RE, (tok) => {
    const rgb = resolveColor(tok);
    if (!rgb) return tok;
    const t = targets.find(t => near(t.rgb, rgb));
    if (t && t.hex.toLowerCase() !== tok.toLowerCase()) { changed++; return t.hex; }
    return tok;
  });
  if (changed) {
    if (!DRY) writeFileSync(file, out);
    patched++; colorsRaised += changed;
  }
}

console.log(`\n${DRY ? "[dry] " : ""}apps with contrast fails: ${appsWithFails} · files ${DRY ? "would patch" : "patched"}: ${patched} · literals raised: ${colorsRaised}` + (skipped ? ` · ${skipped} non-rgb fails skipped` : ""));
console.log(`Re-audit: node tools/r1-emulator/audit.mjs ${filter || ""}`.trim());

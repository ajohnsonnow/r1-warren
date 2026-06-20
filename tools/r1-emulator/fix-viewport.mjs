/* Border-clip fix: convert fixed-px Creations to the fluid device-width pattern that fills the
 * real (OS-chrome-inset) R1 render area, matching app-template / label-lens.
 *   1. viewport meta            -> width=device-width, initial-scale=1, viewport-fit=cover
 *   2. CSS width:240px          -> width:100%   (240px == full screen width; min/max-width left alone)
 *   3. CSS height:282px         -> height:100vh (282px == full screen height)
 * Only edits inside <style> blocks (never JS numeric literals or <canvas width="240"> buffers).
 * Flags residual fixed px outside <style> for manual review. Usage:
 *   node fix-viewport.mjs --dry            preview all BROKEN
 *   node fix-viewport.mjs --only <slug>    one app
 *   node fix-viewport.mjs                  apply to all BROKEN
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HERE } from "./harness.mjs";

const ROOT = "e:/VS_Studio/rabbit-r1-skillz";
const CANON_VP = "width=device-width, initial-scale=1, viewport-fit=cover";
const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const onlyIdx = args.indexOf("--only");
const ONLY = onlyIdx >= 0 ? args[onlyIdx + 1] : null;

const base = (s) => s.split(/[\\/]/).pop();
const manifest = JSON.parse(readFileSync(join(HERE, "viewport-audit.json"), "utf8"));
let targets = manifest.filter(r => r.cls === "BROKEN");
if (ONLY) targets = manifest.filter(r => base(r.slug) === ONLY);

const W240 = /((?<![-a-z])width\s*:\s*)240px/gi;
const H282 = /((?<![-a-z])height\s*:\s*)282px/gi;

function fixStyleBlocks(html) {
  let wCount = 0, hCount = 0;
  const out = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, (block) => {
    return block
      .replace(W240, (_m, p1) => { wCount++; return p1 + "100%"; })
      .replace(H282, (_m, p1) => { hCount++; return p1 + "100vh"; });
  });
  return { out, wCount, hCount };
}

function fixViewport(html) {
  let changed = 0;
  const out = html.replace(/<meta\b[^>]*\bname=["']viewport["'][^>]*>/gi, (tag) => {
    const nt = tag.replace(/(\bcontent=["'])([^"']*)(["'])/i, (_m, a, val, c) => {
      if (val.trim() === CANON_VP) return a + val + c;
      changed++; return a + CANON_VP + c;
    });
    return nt;
  });
  return { out, changed };
}

// residual fixed-px outside <style> (JS cssText / inline style / canvas CSS we should eyeball)
function residual(html) {
  const noStyle = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "");
  const w = (noStyle.match(/(?<![-a-z])width\s*:\s*240px/gi) || []).length;
  const h = (noStyle.match(/(?<![-a-z])height\s*:\s*282px/gi) || []).length;
  return { w, h };
}

let filesChanged = 0, totalW = 0, totalH = 0, totalVp = 0;
const flags = [];
for (const r of targets) {
  const file = r.slug.replace(/\\/g, "/") + "/index.html";
  let html;
  try { html = readFileSync(file, "utf8"); } catch { console.log("MISS " + r.slug); continue; }
  const a = fixViewport(html);
  const b = fixStyleBlocks(a.out);
  const res = residual(b.out);
  const slug = base(r.slug);
  if (res.w || res.h) flags.push(`${slug} (residual outside <style>: w${res.w} h${res.h}${r.fullscreenCanvas ? " +FULLSCREEN-CANVAS" : ""})`);
  if (b.out !== html) {
    filesChanged++; totalW += b.wCount; totalH += b.hCount; totalVp += a.changed;
    if (!DRY) writeFileSync(file, b.out);
    if (ONLY || DRY) console.log(`${DRY ? "[dry] " : ""}${slug.padEnd(22)} vp:${a.changed} w240:${b.wCount} h282:${b.hCount}`);
  }
}
console.log(`\n${DRY ? "[DRY RUN] " : ""}files changed: ${filesChanged} | viewport:${totalVp} width240->100%:${totalW} height282->100vh:${totalH}`);
if (flags.length) {
  console.log(`\n${flags.length} apps with residual fixed-px outside <style> (manual review — likely canvas/JS):`);
  for (const f of flags) console.log("  " + f);
}

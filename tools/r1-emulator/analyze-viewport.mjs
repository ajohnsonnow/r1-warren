/* One-off audit: classify every Creation index.html by viewport + html/body sizing pattern,
 * so the border-clip fix can be designed against ground truth instead of guesswork. */
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.argv[2] || "e:/VS_Studio/rabbit-r1-skillz";
const SKIP = new Set([".git", ".claude", "node_modules", "tools", "backend", "docs", "shared", "r1-launcher"]);

function findIndexHtml(dir, depth = 0, out = []) {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.name.startsWith(".")) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      if (depth === 0 && SKIP.has(e.name)) continue;
      if (depth > 2) continue;
      findIndexHtml(full, depth + 1, out);
    } else if (e.name === "index.html") {
      out.push(full);
    }
  }
  return out;
}

const files = findIndexHtml(ROOT);
const rows = [];
for (const f of files) {
  let html;
  try { html = readFileSync(f, "utf8"); } catch { continue; }
  const slug = f.replace(ROOT + "\\", "").replace(/\\index\.html$/, "").replace(/\//g, "\\");

  // viewport meta content
  const vp = html.match(/<meta[^>]*name=["']viewport["'][^>]*content=["']([^"']*)["']/i);
  const vpContent = vp ? vp[1].trim() : null;
  const vpHas240 = vpContent ? /width\s*=\s*240/i.test(vpContent) : false;
  const vpDeviceWidth = vpContent ? /width\s*=\s*device-width/i.test(vpContent) : false;

  // html/body sizing — look at the first style block's html/body rule
  const styleMatch = html.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
  const css = styleMatch ? styleMatch[1] : "";
  // find the html/body rule (covers `html, body {`, `html,body{`, `body {` near top)
  const rule = css.match(/(html\s*,\s*body|body\s*,\s*html|html|body)\s*\{([^}]*)\}/i);
  const ruleBody = rule ? rule[2] : "";
  const w240 = /width\s*:\s*240px/i.test(ruleBody);
  const h282 = /height\s*:\s*282px/i.test(ruleBody);
  // any width:240px / height:282px anywhere in css (inner elements)
  const anyW240 = (css.match(/width\s*:\s*240px/gi) || []).length;
  const anyH282 = (css.match(/height\s*:\s*282px/gi) || []).length;
  const has100vh = /height\s*:\s*100vh/i.test(ruleBody);
  const has100pct = /width\s*:\s*100%/i.test(ruleBody);
  const hasBorderOnFrame = /border\s*:\s*\d+px/i.test(ruleBody);

  // full-screen canvas? <canvas ... width="2xx" or canvas{width:2xxpx}
  const canvasAttr = [...html.matchAll(/<canvas[^>]*\bwidth=["']?(\d+)["']?[^>]*\bheight=["']?(\d+)["']?/gi)]
    .map(m => `${m[1]}x${m[2]}`);
  const fullscreenCanvas = canvasAttr.some(s => {
    const [w, h] = s.split("x").map(Number);
    return w >= 220 && w <= 260 && h >= 250 && h <= 320;
  });

  // classify
  let cls;
  if (vpHas240 || w240 || h282) cls = "BROKEN";
  else if (vpDeviceWidth && (has100vh || has100pct)) cls = "GOOD";
  else cls = "REVIEW";

  rows.push({ slug, cls, vpContent, vpHas240, vpDeviceWidth, w240, h282, anyW240, anyH282,
    has100vh, has100pct, hasBorderOnFrame, fullscreenCanvas, canvasAttr: canvasAttr.join(",") });
}

const by = (c) => rows.filter(r => r.cls === c);
console.log(`Total index.html scanned: ${rows.length}`);
console.log(`  BROKEN (width=240 / 240px / 282px): ${by("BROKEN").length}`);
console.log(`  GOOD   (device-width + 100%/100vh) : ${by("GOOD").length}`);
console.log(`  REVIEW (neither clearly)           : ${by("REVIEW").length}`);
console.log("");
console.log(`BROKEN with a full-screen canvas (need canvas-responsive care): ${by("BROKEN").filter(r=>r.fullscreenCanvas).length}`);
console.log(`BROKEN with inner width:240px beyond html/body (anyW240>1): ${by("BROKEN").filter(r=>r.anyW240>1).length}`);
console.log(`BROKEN missing a border on the frame rule: ${by("BROKEN").filter(r=>!r.hasBorderOnFrame).length}`);
console.log("");

// distinct viewport strings among BROKEN
const vpCounts = {};
for (const r of by("BROKEN")) { const k = r.vpContent || "(none)"; vpCounts[k] = (vpCounts[k]||0)+1; }
console.log("Distinct viewport strings among BROKEN:");
for (const [k,v] of Object.entries(vpCounts).sort((a,b)=>b[1]-a[1])) console.log(`  ${v}×  ${k}`);
console.log("");

console.log("REVIEW list (manual look):");
for (const r of by("REVIEW")) console.log(`  ${r.slug}  vp="${r.vpContent}" w240=${r.w240} h282=${r.h282} 100vh=${r.has100vh} 100%=${r.has100pct}`);
console.log("");

console.log("BROKEN + fullscreenCanvas list:");
for (const r of by("BROKEN").filter(r=>r.fullscreenCanvas)) console.log(`  ${r.slug}  canvas=${r.canvasAttr}`);

// emit JSON manifest of broken slugs for the fixer
const fs = await import("node:fs");
fs.writeFileSync(join(ROOT, "tools/r1-emulator/viewport-audit.json"),
  JSON.stringify(rows, null, 0));
console.log(`\nManifest written: tools/r1-emulator/viewport-audit.json (${rows.length} rows)`);

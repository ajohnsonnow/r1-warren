/* Batch regression check for the border-clip fix: render every changed app at a sub-240 viewport
 * (the worst case for clipping) and flag any with horizontal overflow or a load failure. */
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { startServer, HERE, runPool } from "./harness.mjs";
import { join } from "node:path";

const PORT = 8801;
const BASE = `http://localhost:${PORT}`;
const SIZE = { width: 220, height: 260 }; // simulate OS-chrome-inset real render area
const slugs = readFileSync(join(HERE, "changed-slugs.txt"), "utf8")
  .split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  .filter(s => !s.includes("/")); // top-level apps only (skip nested-dup paths)

const srv = await startServer(PORT);
const browser = await chromium.launch();

const results = await runPool(slugs, 8, async (slug) => {
  const ctx = await browser.newContext({ viewport: SIZE });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message || String(e)));
  let m = null, navOk = true;
  try {
    await page.goto(`${BASE}/${slug}/index.html`, { waitUntil: "domcontentloaded", timeout: 8000 });
    await page.waitForTimeout(700);
    m = await page.evaluate(() => {
      const de = document.documentElement, b = document.body;
      const r = b ? b.getBoundingClientRect() : { right: 0, width: 0 };
      return { innerW: window.innerWidth, scrollW: de.scrollWidth, bodyRight: Math.round(r.right), bodyW: Math.round(r.width) };
    });
  } catch { navOk = false; }
  await ctx.close();
  if (!m) return { slug, navOk, overflowX: null };
  const overflowX = (m.scrollW > m.innerW + 1) || (m.bodyRight > m.innerW + 1);
  return { slug, navOk, overflowX, ...m, err: errs[0] || null };
});

await browser.close();
srv.kill();

const clip = results.filter(r => r.overflowX === true);
const failed = results.filter(r => r.navOk === false || r.overflowX === null);
const errored = results.filter(r => r.err);
console.log(`Verified ${results.length} apps at ${SIZE.width}x${SIZE.height}`);
console.log(`  FITS (no horizontal overflow): ${results.filter(r => r.overflowX === false).length}`);
console.log(`  CLIP (horizontal overflow)   : ${clip.length}`);
console.log(`  load-failed / no-body        : ${failed.length}`);
console.log(`  pageerror during load        : ${errored.length}`);
if (clip.length) { console.log("\nHORIZONTAL OVERFLOW (still clipping):"); for (const r of clip) console.log(`  ${r.slug}  body=${r.bodyW} bodyRight=${r.bodyRight} innerW=${r.innerW} scrollW=${r.scrollW}`); }
if (failed.length) { console.log("\nLOAD FAILED:"); for (const r of failed) console.log(`  ${r.slug}`); }
if (errored.length) { console.log("\nPAGEERRORS (sample, may be pre-existing/network):"); for (const r of errored.slice(0, 25)) console.log(`  ${r.slug}: ${String(r.err).slice(0, 90)}`); }

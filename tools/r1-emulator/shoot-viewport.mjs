/* Verification: render apps at a sub-240 viewport (simulating the OS-chrome-inset real device
 * render area) and measure horizontal/vertical overflow + screenshot. Proves the border-clip bug
 * and the fix. Usage: node shoot-viewport.mjs slug1 slug2 ... */
import { chromium } from "playwright";
import { startServer, HERE } from "./harness.mjs";
import { join } from "node:path";

const PORT = Number(process.env.SHOOT_PORT) || 8799;
const BASE = `http://localhost:${PORT}`;
// Simulate a device whose usable CSS area is smaller than the nominal 240x282 (OS chrome inset).
const SIZES = [
  { label: "inset-220x260", w: 220, h: 260 },
  { label: "nominal-240x282", w: 240, h: 282 },
];
const slugs = process.argv.slice(2);
if (!slugs.length) { console.error("pass slugs"); process.exit(1); }

const srv = await startServer(PORT);
const browser = await chromium.launch();
const outDir = join(HERE, "viewport-proof");
import("node:fs").then(fs => fs.mkdirSync(outDir, { recursive: true }));

for (const slug of slugs) {
  for (const sz of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: sz.w, height: sz.h } });
    const page = await ctx.newPage();
    try {
      await page.goto(`${BASE}/${slug}/index.html`, { waitUntil: "load", timeout: 12000 });
      await page.waitForTimeout(400);
      const m = await page.evaluate(() => {
        const de = document.documentElement, b = document.body;
        const br = b.getBoundingClientRect();
        return {
          innerW: window.innerWidth, innerH: window.innerHeight,
          scrollW: de.scrollWidth, scrollH: de.scrollHeight,
          bodyW: Math.round(br.width), bodyH: Math.round(br.height),
          bodyRight: Math.round(br.right), bodyBottom: Math.round(br.bottom),
        };
      });
      const overflowX = m.scrollW > m.innerW + 1 || m.bodyRight > m.innerW + 1;
      const overflowY = m.scrollH > m.innerH + 1 || m.bodyBottom > m.innerH + 1;
      const verdict = (overflowX || overflowY) ? "CLIP" : "FITS";
      console.log(
        `${verdict.padEnd(5)} ${slug.padEnd(18)} ${sz.label.padEnd(16)} ` +
        `viewport=${m.innerW}x${m.innerH} body=${m.bodyW}x${m.bodyH} ` +
        `bodyRight=${m.bodyRight} bodyBottom=${m.bodyBottom} ` +
        `${overflowX ? "OVERFLOW-X " : ""}${overflowY ? "OVERFLOW-Y" : ""}`
      );
      await page.screenshot({ path: join(outDir, `${slug}__${sz.label}.png`) });
    } catch (e) {
      console.log(`ERROR ${slug} ${sz.label}: ${e.message}`);
    }
    await ctx.close();
  }
}

await browser.close();
srv.kill();
console.log(`\nScreenshots: ${outDir}`);

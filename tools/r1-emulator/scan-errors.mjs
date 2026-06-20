/* Capture ALL pageerrors per app (with stack/location) so the latent JS bugs can be triaged + fixed. */
import { readdirSync, existsSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { startServer, HERE, runPool } from "./harness.mjs";

const PORT = 8861, BASE = `http://localhost:${PORT}`;
const ROOT = "e:/VS_Studio/rabbit-r1-skillz";
const SKIP = new Set([".git", ".claude", "node_modules", "tools", "backend", "docs", "shared", "r1-launcher"]);
const apps = readdirSync(ROOT, { withFileTypes: true })
  .filter(d => d.isDirectory() && !SKIP.has(d.name) && !d.name.startsWith(".") && existsSync(`${ROOT}/${d.name}/index.html`))
  .map(d => d.name);

const srv = await startServer(PORT);
const browser = await chromium.launch();
const rows = await runPool(apps, 8, async (slug) => {
  const ctx = await browser.newContext({ viewport: { width: 240, height: 282 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push({ msg: e.message || String(e), stack: (e.stack || "").split("\n").slice(0, 4).join(" | ") }));
  try { await page.goto(`${BASE}/${slug}/index.html`, { waitUntil: "domcontentloaded", timeout: 9000 }); await page.waitForTimeout(900); }
  catch {}
  await ctx.close();
  return { slug, errs };
});
await browser.close(); srv.kill();

const bad = rows.filter(r => r.errs.length);
writeFileSync(`${HERE}/error-scan.json`, JSON.stringify(bad, null, 1));
console.log(`apps with pageerrors: ${bad.length} / ${rows.length}\n`);
// group by normalized message
const groups = {};
for (const r of bad) for (const e of r.errs) {
  const key = e.msg.replace(/['"`][^'"`]*['"`]/g, "'X'").replace(/\d+/g, "N").slice(0, 70);
  (groups[key] ||= []).push(r.slug);
}
for (const [k, v] of Object.entries(groups).sort((a, b) => b[1].length - a[1].length))
  console.log(`${String(v.length).padStart(3)}×  ${k}\n       ${[...new Set(v)].join(", ")}\n`);

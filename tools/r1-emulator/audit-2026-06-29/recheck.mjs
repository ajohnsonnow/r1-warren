/* Surgically re-run the operability check on a few slugs and patch their entries in
 * operability-report.json (keeps the report current after a targeted fix without a full re-run).
 *   node audit-2026-06-29/recheck.mjs slug1 slug2 ...
 */
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startServer, runPool, HERE } from "../harness.mjs";
import { checkApp } from "../operability.mjs";

const slugs = process.argv.slice(2);
if (!slugs.length) { console.error("usage: recheck.mjs <slug>..."); process.exit(1); }
const REPORT = join(HERE, "operability-report.json");
const rep = JSON.parse(readFileSync(REPORT, "utf8"));
const bySlug = Object.fromEntries(rep.results.map((r, i) => [r.slug, i]));

const PORT = Number(process.env.PORT || 8828);
const srv = await startServer(PORT);
const base = `http://localhost:${PORT}`;
const browser = await chromium.launch();
const fresh = await runPool(slugs, 3, async (slug) => {
  const r = await checkApp(browser, base, slug);
  console.log(`  ${(r.grade || "?").padEnd(5)} ${slug}`);
  return r;
});
await browser.close(); srv.kill();

for (const r of fresh) {
  if (bySlug[r.slug] != null) rep.results[bySlug[r.slug]] = r;
  else rep.results.push(r);
}
// recompute summary
const by = (g) => rep.results.filter(r => r.grade === g).length;
rep.summary = { total: rep.results.length, fatal: by("FATAL"), blank: by("BLANK"), warn: by("WARN"), ok: by("OK") };
writeFileSync(REPORT, JSON.stringify(rep, null, 2));
console.log(`Patched ${fresh.length} entries. New summary:`, JSON.stringify(rep.summary));

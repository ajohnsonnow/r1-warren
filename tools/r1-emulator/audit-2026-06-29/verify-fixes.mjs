/* Phase D verify — re-run the operability check over an explicit list of changed slugs.
 *   node audit-2026-06-29/verify-fixes.mjs slug1 slug2 ...
 *   node audit-2026-06-29/verify-fixes.mjs --file changed.txt   (one slug per line)
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { startServer, runPool } from "../harness.mjs";
import { checkApp } from "../operability.mjs";

const PORT = Number(process.env.PORT || 8821);
const args = process.argv.slice(2);
let slugs;
const fi = args.indexOf("--file");
if (fi >= 0) slugs = readFileSync(args[fi + 1], "utf8").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
else slugs = args;

const srv = await startServer(PORT);
const base = `http://localhost:${PORT}`;
const browser = await chromium.launch();
const results = await runPool(slugs, 3, async (slug) => {
  const r = await checkApp(browser, base, slug);
  console.log(`  ${(r.grade || "?").padEnd(5)} ${slug}` + (r.errors?.length ? " :: " + r.errors[0].message.replace(/\s+/g, " ").slice(0, 70) : ` :: dead=${r.deadInputs?.length} contrast=${r.contrastFails}`));
  return r;
});
await browser.close(); srv.kill();
const by = (g) => results.filter(r => r.grade === g).length;
console.log(`\n${results.length} apps · OK ${by("OK")} · WARN ${by("WARN")} · BLANK ${by("BLANK")} · FATAL ${by("FATAL")}`);

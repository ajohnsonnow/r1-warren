/* Load ONE app in the emulator and print any pageerrors. Exit 0 = clean, 1 = errors.
 * Usage: SHOOT_PORT=88xx node tools/r1-emulator/check-app-errors.mjs <slug> */
import { chromium } from "playwright";
import { startServer } from "./harness.mjs";

const PORT = Number(process.env.SHOOT_PORT) || 8861;
const slug = process.argv[2];
if (!slug) { console.error("pass a slug"); process.exit(2); }

const srv = await startServer(PORT);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 240, height: 282 } });
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push({ msg: e.message || String(e), stack: (e.stack || "").split("\n").slice(0, 5).join("\n") }));
try { await page.goto(`${PORT && `http://localhost:${PORT}`}/${slug}/index.html`, { waitUntil: "domcontentloaded", timeout: 9000 }); }
catch (e) { console.log("NAV-ERROR:", e.message); }
await page.waitForTimeout(1000);
await browser.close(); srv.kill();

if (!errs.length) { console.log(`${slug}: CLEAN (no pageerrors)`); process.exit(0); }
console.log(`${slug}: ${errs.length} pageerror(s):`);
for (const e of errs) console.log(`  ${e.msg}\n    ${e.stack}`);
process.exit(1);

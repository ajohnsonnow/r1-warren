import { chromium } from "playwright";
import { startServer, openApp } from "./harness.mjs";
const PORT = 8798;
const slugs = process.argv.slice(2);
const srv = await startServer(PORT);
const base = `http://localhost:${PORT}`;
const b = await chromium.launch();
let bad = 0;
for (const slug of slugs) {
  const a = await openApp(b, base, slug);
  await a.page.waitForTimeout(200);
  await a.page.evaluate(() => {
    const e = window.__r1emu; if (!e) return;
    ["scrollDown", "scrollUp", "sideClick", "longPressStart", "longPressEnd", "backHome", "rotate"].forEach(n => { try { e.fire(n); } catch (_) {} });
    try { e.shake(); } catch (_) {}
    try { e.doublePTT(); } catch (_) {}
  });
  await a.page.waitForTimeout(350);
  const errs = a.errors;
  if (errs.length) bad++;
  console.log((errs.length ? "✖" : "✓") + " " + slug + (errs.length ? " :: " + errs[0].message.replace(/\s+/g, " ").slice(0, 90) : ""));
  await a.dispose();
}
await b.close(); srv.kill();
console.log(`\n${slugs.length - bad}/${slugs.length} boot clean.`);

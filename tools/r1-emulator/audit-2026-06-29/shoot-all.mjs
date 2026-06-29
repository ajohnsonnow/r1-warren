/* Phase A7 — capture a home + advanced screenshot for every app. Resumable (skips existing).
 * Uses harness primitives; throttle OFF (screenshots don't need perf fidelity).
 *   R1_CPU_THROTTLE=1 PORT=8799 CONCURRENCY=2 node audit-2026-06-29/shoot-all.mjs [filter]
 */
import { chromium } from "playwright";
import { mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer, listApps, runPool, openApp } from "../harness.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SHOTS = join(HERE, "shots");
const PORT = Number(process.env.PORT || 8799);
const CONCURRENCY = Number(process.env.CONCURRENCY || 2);
const FILTER = process.argv[2] || null;

mkdirSync(SHOTS, { recursive: true });

async function advanceIntro(page) {
  const clicked = await page.evaluate(() => {
    const re = /\b(start|play|begin|continue|new game|enter|go|tap|next)\b/i;
    const els = [...document.querySelectorAll("button, .btn, .title-btn, [role=button], a")];
    const el = els.find(b => b.offsetParent !== null && re.test((b.textContent || "").trim()));
    if (el) { el.click(); return true; }
    return false;
  });
  if (!clicked) { try { await page.evaluate(() => window.__r1emu && window.__r1emu.fire("sideClick")); } catch (_) {} }
  await page.waitForTimeout(250);
}

const srv = await startServer(PORT);
const base = `http://localhost:${PORT}`;
let apps = await listApps(base);
if (FILTER) apps = apps.filter(a => a.includes(FILTER));
const browser = await chromium.launch();
console.log(`Screenshots: ${apps.length} apps @ concurrency ${CONCURRENCY} (throttle ${process.env.R1_CPU_THROTTLE || 4}x) …`);

const results = await runPool(apps, CONCURRENCY, async (slug, n, total) => {
  const home = join(SHOTS, `${slug}.home.png`);
  const play = join(SHOTS, `${slug}.play.png`);
  if (existsSync(home) && existsSync(play)) { if (n % 100 === 0) console.log(`  … ${n}/${total} (skip-existing)`); return { slug, skipped: true }; }
  const a = await openApp(browser, base, slug);
  try {
    await a.page.waitForTimeout(150);
    await a.page.screenshot({ path: home });
    await advanceIntro(a.page);
    await a.page.screenshot({ path: play });
  } catch (e) { return { slug, error: String(e?.message ?? e) }; }
  finally { await a.dispose(); }
  if (n % 50 === 0) console.log(`  … ${n}/${total}`);
  return { slug, ok: true };
});

await browser.close(); srv.kill();
const ok = results.filter(r => r.ok).length, sk = results.filter(r => r.skipped).length, err = results.filter(r => r.error);
console.log(`\nDone. shot ${ok} · skipped ${sk} · errors ${err.length} → shots/<slug>.{home,play}.png`);
for (const e of err.slice(0, 20)) console.log(`  ✖ ${e.slug}: ${e.error}`);

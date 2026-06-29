/* Phase A6 — fast live LLM round-trip probe. Wires the emulator's sendMessage proxy to a REAL local
 * model (ollama OpenAI-compatible) and, per LLM app, triggers the primary action and checks the bridge
 * actually issued an LLM call that returned. Proves the call->model->response->render round-trip.
 *
 * llm_called=true is strong proof the wiring works. llm_called=false is INCONCLUSIVE (the generic
 * trigger may not have hit this app's action) — not a defect signal on its own.
 *
 *   EMULATOR_LLM_URL=http://localhost:11434/v1 EMULATOR_LLM_MODEL=llama3.2:3b \
 *   PORT=8812 CONCURRENCY=2 node audit-2026-06-29/llm-live.mjs [filter]
 */
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer, listApps, runPool, openApp, report, snapshot } from "../harness.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8812);
const CONCURRENCY = Number(process.env.CONCURRENCY || 2);
const FILTER = process.argv[2] || null;
const TRIGGER = /\b(generate|ask|send|go|create|new|roll|tell|get|start|begin|next|reveal|analy|brew|mix|suggest|advice|story|play)\b/i;

const idx = JSON.parse(readFileSync(join(HERE, "app-index.json"), "utf8"));
let llmSlugs = Object.values(idx.apps).filter(a => a.calls_llm).map(a => a.slug).sort();
if (FILTER) llmSlugs = llmSlugs.filter(s => s.includes(FILTER));

async function llmCalls(page) { const r = await report(page); return r ? (r.llmCalls || 0) : 0; }

async function probe(browser, base, slug) {
  const a = await openApp(browser, base, slug);
  const { page, errors } = a;
  try {
    await page.waitForTimeout(200);
    const before = await llmCalls(page);
    const t0 = (await snapshot(page))?.textLen || 0;
    // trigger broadly: click up to 3 action-matching buttons, fire PTT tap, and a PTT long-press
    // (many apps are voice/PTT-hold driven; the bridge mocks a transcript on longPress).
    await page.evaluate((reSrc) => {
      const re = new RegExp(reSrc, "i");
      const els = [...document.querySelectorAll("button,.btn,[role=button],a")].filter(b => b.offsetParent !== null);
      const matches = els.filter(b => re.test((b.textContent || "").trim()));
      (matches.length ? matches : els).slice(0, 3).forEach(b => { try { b.click(); } catch (_) {} });
    }, TRIGGER.source);
    await page.waitForTimeout(150);
    await page.evaluate(() => { const e = window.__r1emu; if (!e) return; e.fire("sideClick"); });
    await page.waitForTimeout(150);
    await page.evaluate(() => { const e = window.__r1emu; if (!e) return; e.fire("longPressStart"); });
    await page.waitForTimeout(400);
    await page.evaluate(() => { const e = window.__r1emu; if (!e) return; e.fire("longPressEnd"); });
    // poll up to 14s for an LLM call to register + a response to land
    let called = false, responded = false;
    for (let i = 0; i < 28; i++) {
      await page.waitForTimeout(500);
      if ((await llmCalls(page)) > before) called = true;
      const tn = (await snapshot(page))?.textLen || 0;
      if (called && tn !== t0) { responded = true; break; }
      if (called && i > 10) break; // called but no visible text change after ~5s post-call
    }
    return { slug, llm_called: called, got_response: responded, errors: errors.slice(0, 2).map(e => e.message.slice(0, 80)) };
  } catch (e) { return { slug, llm_called: false, got_response: false, error: String(e?.message ?? e).slice(0, 100) }; }
  finally { await a.dispose(); }
}

const srv = await startServer(PORT);
const base = `http://localhost:${PORT}`;
const browser = await chromium.launch();
console.log(`LLM live probe: ${llmSlugs.length} LLM apps @ conc ${CONCURRENCY}, model ${process.env.EMULATOR_LLM_MODEL} …`);
const results = await runPool(llmSlugs, CONCURRENCY, async (slug, n, total) => {
  const r = await probe(browser, base, slug);
  if (n % 25 === 0) console.log(`  … ${n}/${total}`);
  if (r.llm_called) console.log(`  ok  ${slug} called=${r.llm_called} responded=${r.got_response}`);
  return r;
});
await browser.close(); srv.kill();

const confirmed = results.filter(r => r.llm_called).length;
const responded = results.filter(r => r.got_response).length;
writeFileSync(join(HERE, "llm-live-report.json"), JSON.stringify({
  generated: "2026-06-29", model: process.env.EMULATOR_LLM_MODEL, endpoint: process.env.EMULATOR_LLM_URL,
  total_llm_apps: llmSlugs.length, round_trip_confirmed: confirmed, response_rendered: responded,
  note: "llm_called=true proves the live call->model->response round-trip; false is inconclusive (generic trigger may miss an app's action).",
  results,
}, null, 2));
console.log(`\nDone. round-trip confirmed on ${confirmed}/${llmSlugs.length} LLM apps (response rendered: ${responded}). → llm-live-report.json`);

/* Tier 3 — playthrough/function tests.
 *   node playthrough.mjs --crawl [filter]          generic screen-graph crawler
 *   node playthrough.mjs --scenario [slug]         run scenarios/*.json scripted tests
 *   node playthrough.mjs --ai [filter]             local-model AI playthrough (needs R1_AI_BASE)
 *
 * AI backend is a pluggable local OpenAI-compatible endpoint:
 *   R1_AI_BASE=http://localhost:11500/v1  R1_AI_MODEL=qwen2.5-coder:14b  [R1_AI_KEY=...] [R1_AI_VISION=1] */

import { chromium } from "playwright";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startServer, listApps, runPool, openApp, report, snapshot, fire, call, HERE } from "./harness.mjs";

const PORT = Number(process.env.PORT || 8796);
const CONCURRENCY = Number(process.env.CONCURRENCY || 4);
const sig = (s) => (s ? `${s.active}|${s.textLen}|${s.canvas}` : "?");

/* ---- generic screen-graph crawler: how much of the app is reachable, any errors triggered ---- */
export async function crawlApp(browser, base, slug, { maxSteps = 18 } = {}) {
  const a = await openApp(browser, base, slug);
  const { page, errors } = a;
  const visited = new Set();
  const states = [];
  try {
    for (let step = 0; step < maxSteps; step++) {
      const snap = await snapshot(page);
      const cur = sig(snap);
      if (!visited.has(cur)) { visited.add(cur); states.push({ active: snap && snap.active, text: snap && snap.text }); }
      let advanced = false;
      const btns = await page.$$("button >> visible=true");
      for (const b of btns) {
        try { await b.click({ timeout: 400 }); } catch (_) { continue; }
        await page.waitForTimeout(140);
        const s2 = sig(await snapshot(page));
        if (s2 !== cur && !visited.has(s2)) { advanced = true; break; }
      }
      if (!advanced) { await fire(page, "scrollDown"); await fire(page, "sideClick"); await call(page, "touch", "tap", 120, 141); await page.waitForTimeout(140); }
    }
  } catch (e) { errors.push({ type: "crawl", message: String(e && e.message ? e.message : e) }); }
  finally { await a.dispose(); }
  return { slug, statesReached: visited.size, states: states.slice(0, 12), ok: errors.length === 0, errors: errors.slice(0, 5) };
}

/* ---- scenario DSL runner (scripted end-to-end) ---- */
export async function runScenario(browser, base, scenario) {
  const a = await openApp(browser, base, scenario.slug);
  const { page, errors } = a;
  const log = [];
  try {
    for (const step of scenario.steps) {
      if (step.click) await page.click(step.click, { timeout: 1500 }).catch(() => { errors.push({ type: "step", message: "click " + step.click + " failed" }); });
      else if (step.key) await page.keyboard.press(step.key);
      else if (step.fire) await fire(page, step.fire);
      else if (step.touch) await call(page, "touch", step.touch[0] || "tap", step.touch[1], step.touch[2]);
      else if (step.swipe) await call(page, "swipe", ...step.swipe);
      else if (step.wait) await page.waitForTimeout(step.wait);
      else if (step.assertScreen) { const s = await snapshot(page); if (!(s && s.active.includes(step.assertScreen))) { errors.push({ type: "assert", message: "expected screen " + step.assertScreen + ", got " + (s && s.active) }); } else log.push("ok screen=" + step.assertScreen); }
      else if (step.assertText) { const s = await snapshot(page); if (!(s && s.text.includes(step.assertText))) { errors.push({ type: "assert", message: "expected text " + step.assertText }); } else log.push("ok text~" + step.assertText); }
      await page.waitForTimeout(step.settle || 100);
    }
  } catch (e) { errors.push({ type: "scenario", message: String(e && e.message ? e.message : e) }); }
  finally { await a.dispose(); }
  return { slug: scenario.slug, name: scenario.name, passed: errors.length === 0, log, errors: errors.slice(0, 6) };
}

/* ---- AI-driven playthrough (pluggable local OpenAI-compatible model) ---- */
function aiConfig() {
  if (!process.env.R1_AI_BASE) return null;
  return { base: process.env.R1_AI_BASE.replace(/\/$/, ""), model: process.env.R1_AI_MODEL || "qwen2.5-coder:14b", key: process.env.R1_AI_KEY || null, vision: !!process.env.R1_AI_VISION };
}
async function ai(cfg, messages, maxTokens = 220) {
  const res = await fetch(`${cfg.base}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(cfg.key ? { authorization: "Bearer " + cfg.key } : {}) },
    body: JSON.stringify({ model: cfg.model, messages, temperature: 0.3, max_tokens: maxTokens }),
  });
  const j = await res.json();
  return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "";
}
function parseJSON(txt) { try { const m = txt.match(/\{[\s\S]*\}/); return JSON.parse(m ? m[0] : txt); } catch (_) { return null; } }

export async function aiPlaythrough(browser, base, slug, cfg, { maxSteps = 8 } = {}) {
  const a = await openApp(browser, base, slug);
  const { page, errors } = a;
  const history = [];
  try {
    for (let i = 0; i < maxSteps; i++) {
      const rep = await report(page);
      const aff = { screens: rep && rep.screens, active: rep && rep.snapshot.active, text: rep && rep.snapshot.text,
        inputs: rep ? Object.keys(rep.listeners).filter(k => /side|scroll|long|pointer|touch/.test(k)) : [], buttons: rep && rep.buttons };
      const sys = 'You QA-test a 240x282 R1 app (controls: scroll wheel, PTT button, touch). Pick ONE next action to exercise it. Reply ONLY JSON: {"action":"scrollDown|scrollUp|sideClick|longPress|tap|none","reason":"..."}';
      const msg = [{ role: "system", content: sys }];
      if (cfg.vision) { const shot = (await page.screenshot()).toString("base64"); msg.push({ role: "user", content: [{ type: "text", text: `Affordances ${JSON.stringify(aff)}. History: ${history.join("; ")}.` }, { type: "image_url", image_url: { url: "data:image/png;base64," + shot } }] }); }
      else msg.push({ role: "user", content: `Affordances ${JSON.stringify(aff)}. History: ${history.join("; ")}. Next action?` });
      const act = parseJSON(await ai(cfg, msg)) || { action: "none" };
      history.push(act.action + (act.reason ? ":" + String(act.reason).slice(0, 40) : ""));
      if (act.action === "none") break;
      if (act.action === "tap") await call(page, "touch", "tap", 120, 141);
      else if (act.action === "longPress") { await fire(page, "longPressStart"); await page.waitForTimeout(300); await fire(page, "longPressEnd"); }
      else await fire(page, act.action);
      await page.waitForTimeout(250);
    }
    const rep = await report(page);
    const verdict = parseJSON(await ai(cfg, [
      { role: "system", content: 'You judge if an R1 app worked during a test. Reply ONLY JSON: {"working":true|false,"issues":["..."]}' },
      { role: "user", content: `Actions: ${history.join("; ")}. JS errors: ${errors.map(e => e.message).join(" | ") || "none"}. Final screen text: ${rep && rep.snapshot.text}` },
    ])) || { working: errors.length === 0, issues: [] };
    return { slug, history, errors: errors.slice(0, 5), verdict, ok: errors.length === 0 && verdict.working !== false };
  } catch (e) { return { slug, history, error: String(e && e.message ? e.message : e) }; }
  finally { await a.dispose(); }
}

/* ---- main ---- */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const mode = args.find(a => a.startsWith("--")) || "--crawl";
  const filter = args.find(a => !a.startsWith("--")) || null;
  const srv = await startServer(PORT);
  const base = `http://localhost:${PORT}`;
  const browser = await chromium.launch();
  try {
    if (mode === "--scenario") {
      const dir = join(HERE, "scenarios");
      const files = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith(".json") && (!filter || f.includes(filter))) : [];
      for (const f of files) {
        const sc = JSON.parse(readFileSync(join(dir, f), "utf8"));
        const r = await runScenario(browser, base, sc);
        console.log(`${r.passed ? "PASS" : "FAIL"} ${r.slug} — ${r.name}` + (r.errors.length ? "\n   " + r.errors.map(e => e.message).join("\n   ") : ""));
      }
    } else if (mode === "--ai") {
      const cfg = aiConfig();
      if (!cfg) { console.log("AI playthrough needs R1_AI_BASE (OpenAI-compatible local endpoint)."); }
      else {
        let apps = await listApps(base); if (filter) apps = apps.filter(a => a.includes(filter));
        for (const slug of apps.slice(0, 20)) {
          const r = await aiPlaythrough(browser, base, slug, cfg);
          console.log(`${r.ok ? "ok" : "??"} ${slug} — ${r.verdict ? JSON.stringify(r.verdict) : r.error}`);
        }
      }
    } else { // --crawl
      let apps = await listApps(base); if (filter) apps = apps.filter(a => a.includes(filter));
      console.log(`Crawling ${apps.length} apps …`);
      const results = await runPool(apps, CONCURRENCY, async (slug) => {
        const r = await crawlApp(browser, base, slug);
        if (!r.ok) console.log(`  ✖ ${slug} — ${r.errors[0].message.slice(0, 80)}`);
        return r;
      });
      const broken = results.filter(r => !r.ok);
      console.log(`\nCrawl done. ${broken.length}/${results.length} hit errors. avg states reached: ${(results.reduce((s, r) => s + (r.statesReached || 0), 0) / results.length).toFixed(1)}`);
    }
  } finally { await browser.close(); srv.kill(); }
}

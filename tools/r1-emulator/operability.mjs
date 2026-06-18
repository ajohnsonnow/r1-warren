/* Tier 2 — operability scorecard. For every app: boots clean? renders something? does every
 * subscribed hardware control actually change state? any low-contrast text or fidelity warnings?
 *   node operability.mjs            # all apps
 *   node operability.mjs snake      # filter by slug substring
 * Writes operability-report.{json,md}; also exported for audit.mjs. */

import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startServer, listApps, runPool, openApp, report, snapshot, fire, call, sigEq, HERE } from "./harness.mjs";

const PORT = Number(process.env.PORT || 8795);
const CONCURRENCY = Number(process.env.CONCURRENCY || 6);
const INPUT_RE = /^(sideClick|longPress(Start|End)|scroll(Up|Down)|pointer(down|up|move)|touch(start|end)|devicemotion|rotate|keydown)$/;

function gradeOf(r) {
  if (!r.boots) return "FATAL";
  if (r.blank) return "BLANK";
  if (r.deadInputs.length || r.contrastFails > 0 || r.fidelity.length) return "WARN";
  return "OK";
}

// Many apps boot to a title/home screen where the hardware controls are inert until you advance
// (press START, or sideClick from home → main). Testing controls there flags them dead falsely.
// Advance once before the dead-control probe: click a START-like button if present, else sideClick.
async function advanceIntro(page) {
  const clicked = await page.evaluate(() => {
    const re = /\b(start|play|begin|continue|new game|enter|go|tap)\b/i;
    const els = [...document.querySelectorAll("button, .btn, .title-btn, [role=button], a")];
    const el = els.find(b => b.offsetParent !== null && re.test((b.textContent || "").trim()));
    if (el) { el.click(); return true; }
    return false;
  });
  if (!clicked) await fire(page, "sideClick"); // fire() is null-safe; nothing to catch
  await page.waitForTimeout(150);
}

async function fireInput(page, ev, x, y) {
  if (/^pointer|^touch/.test(ev)) await call(page, "touch", "tap", x, y);
  else if (ev === "devicemotion") await call(page, "shake");
  else await fire(page, ev);
}

const reactCount = (page) => page.evaluate(() => (globalThis.__r1emu ? globalThis.__r1emu._react : 0));

// A control is "live" if firing it changes the snapshot OR triggers an app output (speak/LLM/voice —
// the bridge's reaction counter). It's "dead" only if neither happens after two attempts.
async function probeDeadInputs(page, inputs) {
  const dead = [];
  for (const ev of inputs) {
    const s0 = await snapshot(page), r0 = await reactCount(page);
    const reacted = async () => !sigEq(s0, await snapshot(page)) || (await reactCount(page)) > r0;
    await fireInput(page, ev, 120, 141);
    await page.waitForTimeout(110);
    if (await reacted()) continue;
    await fireInput(page, ev, 60, 90);
    await page.waitForTimeout(110);
    if (!(await reacted())) dead.push(ev);
  }
  return dead;
}

function buildResult({ slug, errors, notices, rep, inputs, dead, animated, snap }) {
  const blank = !!snap && snap.textLen < 3 && snap.canvas === 0 && snap.els < 12;
  return {
    slug, boots: errors.length === 0, blank, animated,
    screens: rep ? rep.screens.length : 0,
    buttons: rep ? rep.buttons : 0,
    inputs, deadInputs: dead,
    contrastFails: rep ? rep.contrast.length : 0,
    contrastSample: rep ? rep.contrast.slice(0, 4).map(c => ({ text: c.text, ratio: c.ratio, fg: c.fg, bg: c.bg })) : [],
    fidelity: rep ? rep.fidelity : [],
    hasAI: rep ? (rep.hasPluginMessage || rep.llmCalls > 0) : false,
    errors: errors.slice(0, 3), notices: notices.slice(0, 2),
  };
}

export async function checkApp(browser, base, slug) {
  const a = await openApp(browser, base, slug);
  const { page, errors, notices, navError } = a;
  let r;
  try {
    if (navError) errors.push({ type: "navigation", message: navError });
    await page.waitForTimeout(120);
    const rep = await report(page);
    const inputs = rep ? Object.keys(rep.listeners).filter(k => INPUT_RE.test(k)) : [];
    const dead = [];
    let animated = false;
    if (errors.length === 0 && rep) {
      await advanceIntro(page);
      // If the app redraws on its own (animation/timer), a snapshot diff can't attribute a change to
      // an input — the canvas pixel-hash churns every frame. Detect that and skip the dead-control
      // probe rather than claim a false result; animated apps are covered by Tier-3 scenarios instead.
      const n0 = await snapshot(page);
      await page.waitForTimeout(130);
      animated = !sigEq(n0, await snapshot(page));
      if (!animated) dead.push(...await probeDeadInputs(page, inputs));
    }
    const snap = rep ? rep.snapshot : await snapshot(page);
    r = buildResult({ slug, errors, notices, rep, inputs, dead, animated, snap });
  } catch (e) {
    r = { slug, boots: false, blank: false, screens: 0, buttons: 0, inputs: [], deadInputs: [], contrastFails: 0, fidelity: [], errors: [{ type: "harness", message: String(e?.message ?? e) }] };
  } finally { await a.dispose(); }
  r.grade = gradeOf(r);
  return r;
}

export async function runOperability({ filter = null, port = PORT, concurrency = CONCURRENCY } = {}) {
  const srv = await startServer(port);
  const base = `http://localhost:${port}`;
  let apps = await listApps(base);
  if (filter) apps = apps.filter(a => a.includes(filter));
  const browser = await chromium.launch();
  console.log(`Operability: ${apps.length} apps @ concurrency ${concurrency} …`);
  const results = await runPool(apps, concurrency, async (slug, n, total) => {
    const r = await checkApp(browser, base, slug);
    if (r.grade !== "OK") {
      const detail = r.errors && r.errors.length ? " :: " + r.errors[0].message.replace(/\s+/g, " ").slice(0, 80)
        : ` :: dead=${r.deadInputs.length} contrast=${r.contrastFails} fid=${r.fidelity.length}`;
      console.log(`  ${r.grade.padEnd(5)} [${n}/${total}] ${slug}${detail}`);
    } else if (n % 50 === 0) console.log(`  … ${n}/${total}`);
    return r;
  });
  await browser.close(); srv.kill();
  results.sort((a, b) => a.slug.localeCompare(b.slug));
  return results;
}

function bitsFor(r) {
  const bits = [];
  if (r.errors?.length) bits.push(r.errors[0].message.replace(/\s+/g, " ").slice(0, 110));
  if (r.deadInputs?.length) bits.push("dead inputs: " + r.deadInputs.join("/"));
  if (r.contrastFails) bits.push(r.contrastFails + " contrast fails");
  if (r.fidelity?.length) bits.push("fidelity: " + r.fidelity[0].slice(0, 70));
  return bits.join(" · ") || "issue";
}

export function writeReports(results) {
  const by = (g) => results.filter(r => r.grade === g);
  const summary = { total: results.length, fatal: by("FATAL").length, blank: by("BLANK").length, warn: by("WARN").length, ok: by("OK").length };
  writeFileSync(join(HERE, "operability-report.json"), JSON.stringify({ summary, results }, null, 2));
  let md = `# R1 operability report\n\n${results.length} apps · ${summary.ok} OK · ${summary.warn} WARN · ${summary.blank} BLANK · ${summary.fatal} FATAL\n\n`;
  for (const g of ["FATAL", "BLANK", "WARN"]) {
    const list = by(g); if (!list.length) continue;
    md += `## ${g} — ${list.length}\n\n`;
    for (const r of list) md += `- \`${r.slug}\` — ${bitsFor(r)}\n`;
    md += `\n`;
  }
  writeFileSync(join(HERE, "operability-report.md"), md);
  return summary;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = await runOperability({ filter: process.argv[2] || null });
  const s = writeReports(results);
  console.log(`\nDone. OK ${s.ok} · WARN ${s.warn} · BLANK ${s.blank} · FATAL ${s.fatal} → operability-report.{json,md}`);
}

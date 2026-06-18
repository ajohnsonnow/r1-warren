/* Playwright sweep — loads every Creation through the emulator, exercises the hardware
 * controls, and records every console/page error. Writes sweep-report.{json,md}.
 *
 *   npm install && npx playwright install chromium      (one-time)
 *   node sweep.mjs                 # sweep all apps
 *   node sweep.mjs snake           # only apps whose slug contains "snake"
 *
 * Env: PORT, CONCURRENCY. */

import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8793);
const BASE = `http://localhost:${PORT}`;
const CONCURRENCY = Number(process.env.CONCURRENCY || 6);
const PAGE_TIMEOUT = 12000;
const ONLY = process.argv[2] || null;

function startServer() {
  return new Promise((resolve, reject) => {
    const srv = spawn(process.execPath, [join(HERE, "server.mjs")], {
      env: { ...process.env, PORT: String(PORT) }, stdio: ["ignore", "pipe", "pipe"],
    });
    const to = setTimeout(() => reject(new Error("server start timeout")), 8000);
    srv.stdout.on("data", (d) => { if (String(d).includes("open ")) { clearTimeout(to); resolve(srv); } });
    srv.stderr.on("data", (d) => process.stderr.write("[srv] " + d));
  });
}

// Group an error message into a known bug class. Add new classes here as they surface.
function classify(msg) {
  if (/has already been declared/i.test(msg)) return "global-redeclaration";
  if (/Cannot read properties of null/i.test(msg)) return "null-element (getElementById/querySelector miss)";
  if (/Cannot read properties of undefined/i.test(msg)) return "undefined-property";
  if (/\bis not defined\b/i.test(msg)) return "reference-error (undeclared global)";
  if (/is not a function/i.test(msg)) return "not-a-function";
  if (/SyntaxError|Unexpected (token|identifier|end|string)/i.test(msg)) return "syntax-error";
  if (/Failed to (fetch|load)|net::|ERR_/i.test(msg)) return "network/asset";
  return "other";
}

// Browser network-layer resource failures (missing asset, unreachable/blocked
// endpoint). These are emitted as console "error" messages by the network stack,
// NOT by the app's own console.error. If the app handles the failure gracefully
// (try/catch, .catch, ok-check) there is no pageerror — so we track these as
// non-fatal notices instead of failures. An app only fails on a thrown pageerror
// or an app-emitted console.error.
const NETWORK_LOG = /^Failed to load resource:|net::ERR_|the server responded with a status of \d{3}/;

async function testApp(browser, slug) {
  const ctx = await browser.newContext({ viewport: { width: 240, height: 282 } });
  const page = await ctx.newPage();
  const seen = new Set();
  const errors = [];
  const notices = [];
  const add = (type, message) => {
    if (!message) return;
    const k = type + "|" + message;
    if (!seen.has(k)) { seen.add(k); errors.push({ type, message }); }
  };
  const addNotice = (message) => {
    const k = "network|" + message;
    if (!seen.has(k)) { seen.add(k); notices.push({ type: "network", message }); }
  };
  page.on("pageerror", (e) => add("pageerror", e.message || String(e)));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (NETWORK_LOG.test(text)) { addNotice(text); return; }
    add("console", text);
  });
  try {
    await page.goto(`${BASE}/${slug}/index.html`, { waitUntil: "load", timeout: PAGE_TIMEOUT });
    await page.waitForTimeout(250);
    // poke the hardware bridges to trip handler-level errors
    await page.evaluate(() => {
      const e = window.__r1emu;
      if (!e) return;
      ["scrollDown", "scrollUp", "sideClick", "longPressStart", "longPressEnd", "backHome"]
        .forEach((n) => { try { e.fire(n); } catch (_) {} });
      try { e.shake(); } catch (_) {}
    });
    const btn = await page.$("button");
    if (btn) { try { await btn.click({ timeout: 600 }); } catch (_) {} }
    await page.waitForTimeout(400);
  } catch (e) {
    add("navigation", String(e && e.message ? e.message : e));
  }
  await ctx.close();
  return {
    slug, ok: errors.length === 0, errors,
    notices, class: errors.length ? classify(errors[0].message) : null,
  };
}

const srv = await startServer();
let apps = await (await fetch(`${BASE}/__r1emu/apps`)).json();
if (ONLY) apps = apps.filter((a) => a.includes(ONLY));
console.log(`Sweeping ${apps.length} apps @ concurrency ${CONCURRENCY} …`);

const browser = await chromium.launch();
const results = [];
const queue = apps.slice();
let done = 0;
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (queue.length) {
    const slug = queue.shift();
    let r;
    try { r = await testApp(browser, slug); }
    catch (e) { r = { slug, ok: false, errors: [{ type: "harness", message: String(e && e.message ? e.message : e) }], class: "harness" }; }
    results.push(r);
    done++;
    if (!r.ok) console.log(`  ✖ [${done}/${apps.length}] ${slug} :: ${r.class} :: ${r.errors[0].message.replace(/\s+/g, " ").slice(0, 90)}`);
    else if (done % 50 === 0) console.log(`  … ${done}/${apps.length}`);
  }
}));
await browser.close();
srv.kill();

results.sort((a, b) => a.slug.localeCompare(b.slug));
const failed = results.filter((r) => !r.ok);
const withNotices = results.filter((r) => r.notices && r.notices.length);
const byClass = {};
for (const r of failed) (byClass[r.class] ||= []).push(r);
const ordered = Object.entries(byClass).sort((a, b) => b[1].length - a[1].length);

writeFileSync(join(HERE, "sweep-report.json"), JSON.stringify({
  total: results.length, failed: failed.length,
  byClass: Object.fromEntries(ordered.map(([k, v]) => [k, v.map((r) => r.slug)])),
  notices: withNotices.map((r) => ({ slug: r.slug, notices: r.notices })),
  results,
}, null, 2));

let md = `# R1 Emulator sweep report\n\n**${failed.length} of ${results.length}** apps threw a console/page error on load + control-poke.\n\n`;
for (const [c, list] of ordered) {
  md += `## ${c} — ${list.length}\n\n`;
  for (const r of list) md += `- \`${r.slug}\` — ${r.errors[0].message.replace(/\s+/g, " ").slice(0, 160)}\n`;
  md += `\n`;
}
if (withNotices.length) {
  md += `## non-fatal network notices — ${withNotices.length}\n\n`;
  md += `_Apps that fetched a missing/unreachable resource but handled it gracefully (no thrown pageerror). Not counted as failures._\n\n`;
  for (const r of withNotices) md += `- \`${r.slug}\` — ${r.notices[0].message.replace(/\s+/g, " ").slice(0, 160)}\n`;
  md += `\n`;
}
writeFileSync(join(HERE, "sweep-report.md"), md);

console.log(`\nDone. ${failed.length}/${results.length} failed.`);
for (const [c, list] of ordered) console.log(`  ${c}: ${list.length}`);
if (withNotices.length) console.log(`  (plus ${withNotices.length} non-fatal network notices)`);
console.log(`Reports → tools/r1-emulator/sweep-report.{json,md}`);

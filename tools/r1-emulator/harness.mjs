/* Shared core for the R1 automated test framework. Spawns the emulator server, drives apps
 * through Playwright, and exposes helpers to read the bridge instrumentation (window.__r1emu).
 * Reused by operability.mjs, playthrough.mjs, audit.mjs. */

import { spawn } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = dirname(fileURLToPath(import.meta.url));

export function startServer(port) {
  return new Promise((resolve, reject) => {
    const srv = spawn(process.execPath, [join(HERE, "server.mjs")], {
      env: { ...process.env, PORT: String(port) }, stdio: ["ignore", "pipe", "pipe"],
    });
    const to = setTimeout(() => reject(new Error("server start timeout")), 8000);
    srv.stdout.on("data", (d) => { if (String(d).includes("open ")) { clearTimeout(to); resolve(srv); } });
    srv.stderr.on("data", (d) => process.stderr.write("[srv] " + d));
  });
}

export async function listApps(base) {
  return await (await fetch(`${base}/__r1emu/apps`)).json();
}

export async function runPool(items, concurrency, worker) {
  const queue = items.map((it, i) => [it, i]);
  const results = [];
  let done = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (queue.length) {
      const [item] = queue.shift();
      try { results.push(await worker(item, ++done, items.length)); }
      catch (e) { results.push({ slug: item, harnessError: String(e && e.message ? e.message : e) }); done++; }
    }
  }));
  return results;
}

// network-layer resource failures are notices (non-fatal if the app handles them), not errors
const NETWORK_LOG = /^Failed to load resource:|net::ERR_|the server responded with a status of \d{3}/;

// Model the R1's modest MediaTek P35 by CPU-throttling headless runs (default 4x). Override/disable
// with R1_CPU_THROTTLE (1 = off). So a perf problem on-device shows up as a perf problem here.
const CPU_THROTTLE = Number(process.env.R1_CPU_THROTTLE || 4);

export async function openApp(browser, base, slug, { viewport = { width: 240, height: 282 }, timeout = 12000 } = {}) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  if (CPU_THROTTLE > 1) {
    try { const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_THROTTLE }); } catch (_) {}
  }
  const errors = [], notices = [], seen = new Set();
  const add = (type, message) => { if (!message) return; const k = type + "|" + message; if (!seen.has(k)) { seen.add(k); errors.push({ type, message }); } };
  page.on("pageerror", (e) => add("pageerror", e.message || String(e)));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (NETWORK_LOG.test(t)) { if (!seen.has("net|" + t)) { seen.add("net|" + t); notices.push(t); } }
    else add("console", t);
  });
  let navError = null;
  try { await page.goto(`${base}/${slug}/index.html`, { waitUntil: "load", timeout }); }
  catch (e) { navError = String(e && e.message ? e.message : e); }
  await page.waitForTimeout(250);
  return { ctx, page, errors, notices, navError, dispose: () => ctx.close() };
}

// bridge accessors
export const report = (page) => page.evaluate(() => (window.__r1emu ? window.__r1emu.report() : null));
export const snapshot = (page) => page.evaluate(() => (window.__r1emu ? window.__r1emu.snapshot() : null));
export const fire = (page, name) => page.evaluate((n) => { const e = window.__r1emu; if (e) e.fire(n); }, name);
export const call = (page, method, ...args) =>
  page.evaluate(({ m, a }) => { const e = window.__r1emu; return e && typeof e[m] === "function" ? e[m].apply(e, a) : null; }, { m: method, a: args });

export function sigEq(a, b) {
  return !!a && !!b && a.active === b.active && a.textLen === b.textLen && a.canvas === b.canvas && a.els === b.els;
}

export const R1_INPUTS = ["sideClick", "longPressStart", "longPressEnd", "scrollUp", "scrollDown",
  "pointerdown", "pointerup", "pointermove", "touchstart", "touchend", "devicemotion", "rotate", "keydown"];

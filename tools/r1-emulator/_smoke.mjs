import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const PORT = 8794;
const srv = spawn(process.execPath, [join(HERE, "server.mjs")], { env: { ...process.env, PORT: String(PORT) }, stdio: ["ignore", "pipe", "pipe"] });
await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("server timeout")), 8000); srv.stdout.on("data", d => { if (String(d).includes("open ")) { clearTimeout(t); res(); } }); });
const b = await chromium.launch();

// shell check — catches syntax errors in emulator.html itself (loaded at "/")
const shell = await b.newPage();
const shellErrs = [];
shell.on("pageerror", e => shellErrs.push("pageerror: " + e.message));
shell.on("console", m => { if (m.type() === "error") shellErrs.push("console: " + m.text()); });
await shell.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
await shell.waitForTimeout(500);
console.log("SHELL ERRORS:", shellErrs.length, JSON.stringify(shellErrs.slice(0, 5)));
await shell.close();

const pg = await b.newPage();
const errs = [];
pg.on("pageerror", e => errs.push("pageerror: " + e.message));
pg.on("console", m => { if (m.type() === "error") errs.push("console: " + m.text()); });
await pg.goto(`http://localhost:${PORT}/r1-legend/index.html`, { waitUntil: "load" });
await pg.waitForTimeout(400);
const api = await pg.evaluate(() => {
  const e = window.__r1emu; if (!e) return { ok: false };
  const methods = ["fire", "doublePTT", "tilt", "orient", "shake", "setOrientation", "touch", "swipe", "report", "contrastAudit", "snapshot"];
  const missing = methods.filter(m => typeof e[m] !== "function");
  e.setOrientation(1); e.touch("tap", 120, 141); e.swipe(120, 180, 120, 90); e.tilt(2, 9, 0); e.orient(90, 0, 0); e.doublePTT();
  const r = e.report();
  return { ok: true, missing, hasHw: !!r.hw, soc: r.hw && r.hw.soc, perf: r.perf, contrastFails: r.contrast.length, screens: r.screens.length };
});
console.log("API:", JSON.stringify(api, null, 1));
console.log("ERRORS:", errs.length, JSON.stringify(errs.slice(0, 8)));
await b.close(); srv.kill();

/* Comprehensive visual + behavioral audit for all R1 game Creations.
 * Tests: boot, blank, title screen, start button, gameplay, hardware controls,
 * screen overflow, contrast, fidelity warnings, long-task perf.
 * Saves a screenshot of every game at: title and gameplay phases.
 *
 *   node game-audit.mjs              # all games
 *   node game-audit.mjs flappy       # slug-substring filter
 *   node game-audit.mjs --screenshots-only   # skip re-running logic, re-screenshot only
 *
 * Output: tools/r1-emulator/game-audit-report.{json,md}
 *         tools/r1-emulator/screenshots/<slug>-title.png
 *         tools/r1-emulator/screenshots/<slug>-play.png  */

import { chromium } from "playwright";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { startServer, listApps, HERE } from "./harness.mjs";

const PORT = Number(process.env.PORT || 8798);
const BASE = `http://localhost:${PORT}`;
const CONCURRENCY = Number(process.env.CONCURRENCY || 4);
const VIEWPORT = { width: 240, height: 282 };
const CPU_THROTTLE = 4; // model the MediaTek P35

const SCREENSHOT_DIR = join(HERE, "screenshots");
mkdirSync(SCREENSHOT_DIR, { recursive: true });

// Canonical game slug list — all Creations that are interactive games/toys
const GAME_SLUGS = new Set([
  "2048-r1","asteroids-r1","balance-beam","battleship-r1","boardgame-shelf",
  "breakout-r1","burrow-knight","carrot-defense","centipede-r1","checkers-r1",
  "chess-coach","color-quest","connect-four-r1","dice-blackjack-duo",
  "dice-roller-advanced","dice-tower","dodger-r1","doom-r1","emoji-memory-game",
  "flappy-r1","frogger-r1","game-bridge","hangman-offline","hobby-plant-grow-game",
  "hop-kart","infinite-runner-r1","letter-blast-word","lunar-lander-r1",
  "memory-match-r1","memory-strength-test","minesweep-r1","minesweeper-r1",
  "missile-command-r1","number-span","puzzle-block-rotation","puzzle-light-switch",
  "puzzle-match-trio","puzzle-pipe-connect","puzzle-sequence-logic","puzzle-slider-shift",
  "r1-legend","r1-rogue-cards","rabbitemon","reaction-race","rhythm-tap-game",
  "riddle-master-r1","shape-sort-puzzle","simon-says-r1","snake-r1",
  "space-invaders-r1","sudoku-daily","tamagotchi-r1","tetris-r1",
  "tilt-dodge","tilt-maze","tower-stacker-r1","typing-speed-test",
  "vocab-quiz","warren-keep","whack-a-mole-r1","word-gun","word-ladder-solver",
  "zzt-r1",
]);

const NETWORK_LOG = /^Failed to load resource:|net::ERR_|the server responded with a status of \d{3}/;

function classify(msg) {
  if (/has already been declared/i.test(msg)) return "global-redeclaration";
  if (/Cannot read properties of null/i.test(msg)) return "null-element";
  if (/Cannot read properties of undefined/i.test(msg)) return "undefined-property";
  if (/\bis not defined\b/i.test(msg)) return "reference-error";
  if (/is not a function/i.test(msg)) return "not-a-function";
  if (/SyntaxError|Unexpected (token|identifier|end|string)/i.test(msg)) return "syntax-error";
  if (/Failed to (fetch|load)|net::|ERR_/i.test(msg)) return "network";
  return "other";
}

// Attempt to advance past the title screen: click a START-like button, or sideClick.
async function advanceIntro(page) {
  const clicked = await page.evaluate(() => {
    const re = /\b(start|play|begin|continue|new game|enter|go|tap|press)\b/i;
    const els = [...document.querySelectorAll("button, .btn, .title-btn, [role=button], .start-btn, .play-btn")];
    const el = els.find(b => b.offsetParent !== null && re.test((b.textContent || b.innerText || "").trim()));
    if (el) { el.click(); return true; }
    // try any visible button
    const anyBtn = els.find(b => b.offsetParent !== null);
    if (anyBtn) { anyBtn.click(); return true; }
    return false;
  });
  if (!clicked) {
    await page.evaluate(() => {
      const e = window.__r1emu; if (e) e.fire("sideClick");
    });
  }
  await page.waitForTimeout(300);
}

// Check if the game canvas or body content overflows the R1 viewport (240×282).
async function checkOverflow(page) {
  return page.evaluate(() => {
    const body = document.body;
    const overflows = [];
    // Check all significant elements
    const els = document.querySelectorAll("canvas, .screen, #gameContainer, [class*=container], [class*=game]");
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        if (r.right > 240 + 2) overflows.push({ el: el.tagName + (el.id ? "#" + el.id : "") + (el.className ? "." + el.className.split(" ")[0] : ""), issue: `right=${Math.round(r.right)} > 240` });
        if (r.bottom > 282 + 2) overflows.push({ el: el.tagName + (el.id ? "#" + el.id : "") + (el.className ? "." + el.className.split(" ")[0] : ""), issue: `bottom=${Math.round(r.bottom)} > 282` });
      }
    }
    // Also check body scrollWidth/scrollHeight
    const sw = body.scrollWidth, sh = body.scrollHeight;
    if (sw > 242) overflows.push({ el: "body", issue: `scrollWidth=${sw}` });
    if (sh > 284) overflows.push({ el: "body", issue: `scrollHeight=${sh}` });
    return overflows;
  });
}

// Get the active screen name and key text content.
async function getScreenInfo(page) {
  return page.evaluate(() => {
    const active = document.querySelector(".screen.active, .game-screen.active, [class*=screen][class*=active]");
    const canvas = document.querySelector("canvas");
    const buttons = [...document.querySelectorAll("button")].filter(b => b.offsetParent !== null);
    const text = document.body.innerText.slice(0, 200).replace(/\s+/g, " ").trim();
    return {
      activeScreen: active ? (active.id || active.className.split(" ").find(c => c !== "screen" && c !== "active") || "screen") : null,
      hasCanvas: !!canvas,
      canvasSize: canvas ? { w: canvas.width, h: canvas.height } : null,
      visibleButtons: buttons.slice(0, 6).map(b => b.textContent.trim().slice(0, 30)),
      textPreview: text.slice(0, 120),
    };
  });
}

// Fire each hardware event and see if anything reacts (DOM change, canvas redraw, or bridge output).
async function probeControls(page, inputs) {
  const results = {};
  // Snapshot before
  const snap0 = await page.evaluate(() => {
    const e = window.__r1emu; if (!e) return null;
    const s = e.snapshot();
    return { text: s && s.textLen, canvas: s && s.canvas, els: s && s.els, react: e._react };
  });
  for (const ev of inputs) {
    const before = await page.evaluate(() => {
      const e = window.__r1emu; if (!e) return {};
      const s = e.snapshot();
      return { textLen: s && s.textLen, canvas: s && s.canvas, els: s && s.els, react: e._react };
    });
    // Fire the event. For pointer/touch events fire a 40px downward swipe so that
    // R1.onSwipe callbacks (which need down+up with > 24px delta) can be detected.
    if (/^pointer|^touch/.test(ev)) {
      await page.evaluate(() => {
        const e = window.__r1emu; if (!e) return;
        e.touch("down", 100, 141);  // rightward swipe: 40px delta, avoids reverse-dir blocks
      });
      await page.waitForTimeout(40);
      await page.evaluate(() => {
        const e = window.__r1emu; if (!e) return;
        e.touch("up", 140, 141);
      });
    } else {
      await page.evaluate((n) => {
        const e = window.__r1emu; if (!e) return;
        if (n === "devicemotion") e.shake();
        else if (n === "rotate") e.setOrientation(1);
        else e.fire(n);
      }, ev);
    }
    await page.waitForTimeout(200);
    const after = await page.evaluate(() => {
      const e = window.__r1emu; if (!e) return {};
      const s = e.snapshot();
      return { textLen: s && s.textLen, canvas: s && s.canvas, els: s && s.els, react: e._react };
    });
    const changed = after.textLen !== before.textLen || after.canvas !== before.canvas
      || after.els !== before.els || after.react !== before.react;
    results[ev] = changed ? "live" : "dead";
  }
  return results;
}

async function auditGame(browser, slug) {
  const ctx = await browser.newContext({ viewport: VIEWPORT });
  const page = await ctx.newPage();
  // CPU throttle to simulate P35
  try {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_THROTTLE });
  } catch (_) {}

  const errors = [], notices = [], seen = new Set();
  const addErr = (type, msg) => {
    if (!msg) return; const k = type + "|" + msg;
    if (!seen.has(k)) { seen.add(k); errors.push({ type, message: msg }); }
  };
  page.on("pageerror", e => addErr("pageerror", e.message || String(e)));
  page.on("console", m => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (NETWORK_LOG.test(t)) notices.push(t);
    else addErr("console", t);
  });

  let navErr = null;
  try { await page.goto(`${BASE}/${slug}/index.html`, { waitUntil: "load", timeout: 12000 }); }
  catch (e) { navErr = String(e && e.message ? e.message : e); }
  await page.waitForTimeout(400);

  const result = {
    slug,
    boots: !navErr && errors.length === 0,
    navError: navErr,
    errors: errors.slice(0, 4),
    notices: notices.slice(0, 2),
  };

  if (result.boots) {
    // Title screen snapshot + screenshot
    result.titleScreen = await getScreenInfo(page);
    result.overflowTitle = await checkOverflow(page);
    try { await page.screenshot({ path: join(SCREENSHOT_DIR, slug + "-title.png") }); } catch (_) {}

    // Advance to gameplay
    await advanceIntro(page);
    await page.waitForTimeout(500);

    result.gameScreen = await getScreenInfo(page);
    result.overflowGame = await checkOverflow(page);
    try { await page.screenshot({ path: join(SCREENSHOT_DIR, slug + "-play.png") }); } catch (_) {}

    // Detect animation (canvas game loop)
    const snap0 = await page.evaluate(() => window.__r1emu ? window.__r1emu.snapshot() : null);
    await page.waitForTimeout(200);
    const snap1 = await page.evaluate(() => window.__r1emu ? window.__r1emu.snapshot() : null);
    result.animated = snap0 && snap1 && snap0.canvas !== snap1.canvas;

    // Get subscribed input events
    const allInputs = await page.evaluate(() => {
      const e = window.__r1emu;
      if (!e) return [];
      const INPUT_RE = /^(sideClick|longPress(Start|End)|scroll(Up|Down)|pointer(down|up|move)|touch(start|end)|devicemotion|rotate|keydown)$/;
      return Object.keys(e._listeners || {}).filter(k => INPUT_RE.test(k));
    });
    result.registeredInputs = allInputs;

    // Probe controls (skip if purely animated — snapshot changes mask control attribution)
    if (!result.animated && allInputs.length) {
      result.controlProbe = await probeControls(page, allInputs);
      result.deadInputs = Object.entries(result.controlProbe).filter(([, v]) => v === "dead").map(([k]) => k);
    } else if (result.animated) {
      result.controlProbe = "skipped-animated";
      result.deadInputs = [];
    } else {
      result.deadInputs = [];
    }

    // Fidelity and perf from bridge
    const bridgeReport = await page.evaluate(() => {
      const e = window.__r1emu; if (!e) return null;
      return { fidelity: e._fidelity, perf: e._perf };
    });
    result.fidelity = bridgeReport ? bridgeReport.fidelity : [];
    result.perf = bridgeReport ? bridgeReport.perf : null;

    // Contrast audit
    const contrastData = await page.evaluate(() => {
      const e = window.__r1emu; if (!e) return null;
      const r = e.report ? e.report() : null;
      return r ? { fails: r.contrast.length, sample: r.contrast.slice(0, 3).map(c => ({ text: c.text, ratio: c.ratio, fg: c.fg, bg: c.bg })) } : null;
    });
    result.contrast = contrastData;
  }

  // Grade
  const hasOverflow = (result.overflowTitle && result.overflowTitle.length > 0)
    || (result.overflowGame && result.overflowGame.length > 0);
  const hasFidelity = result.fidelity && result.fidelity.length > 0;
  const hasDeadInputs = result.deadInputs && result.deadInputs.length > 0;
  const contrastFails = result.contrast && result.contrast.fails > 0;
  const isBlank = result.gameScreen && !result.gameScreen.hasCanvas
    && (result.gameScreen.textPreview || "").length < 10
    && (result.gameScreen.visibleButtons || []).length === 0;
  const slowPerf = result.perf && result.perf.longTasks > 5;

  if (!result.boots) result.grade = "FATAL";
  else if (isBlank) result.grade = "BLANK";
  else if (result.errors.length > 0) result.grade = "FATAL";
  else if (hasFidelity) result.grade = "FIDELITY";
  else if (hasOverflow) result.grade = "OVERFLOW";
  else if (hasDeadInputs || contrastFails || slowPerf) result.grade = "WARN";
  else result.grade = "OK";

  await ctx.close();
  return result;
}

// Run a pool with concurrency limit
async function runPool(items, concurrency, fn) {
  const queue = [...items];
  const results = [];
  let done = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (queue.length) {
      const slug = queue.shift();
      try { results.push(await fn(slug, ++done, items.length)); }
      catch (e) { results.push({ slug, grade: "FATAL", boots: false, errors: [{ type: "harness", message: String(e && e.message ? e.message : e) }] }); done++; }
    }
  }));
  return results;
}

// Main
const filter = process.argv.slice(2).find(a => !a.startsWith("--")) || null;
const srv = await startServer(PORT);
const allApps = await listApps(BASE);

// Only test game apps; further filter if slug argument given
let games = allApps.filter(s => GAME_SLUGS.has(s));
if (filter) games = games.filter(s => s.includes(filter));

console.log(`\nGame audit: ${games.length} games @ concurrency ${CONCURRENCY} …`);
console.log(`Viewport: ${VIEWPORT.width}×${VIEWPORT.height} · CPU throttle: ${CPU_THROTTLE}×\n`);

const browser = await chromium.launch();
const results = await runPool(games, CONCURRENCY, async (slug, n, total) => {
  const r = await auditGame(browser, slug);
  const icon = { OK: "✔", WARN: "⚠", FATAL: "✖", BLANK: "▢", FIDELITY: "⚑", OVERFLOW: "⇔" }[r.grade] || "?";
  const detail = r.errors && r.errors.length
    ? " — " + r.errors[0].message.replace(/\s+/g, " ").slice(0, 80)
    : r.deadInputs && r.deadInputs.length ? " — dead: " + r.deadInputs.join("/")
    : r.fidelity && r.fidelity.length ? " — " + r.fidelity[0].slice(0, 70)
    : r.overflowGame && r.overflowGame.length ? " — overflow: " + r.overflowGame[0].issue
    : "";
  console.log(`  ${icon} [${n}/${total}] ${slug}${detail}`);
  return r;
});

await browser.close();
srv.kill();

results.sort((a, b) => a.slug.localeCompare(b.slug));

// Summary counts
const byGrade = {};
for (const r of results) (byGrade[r.grade] ||= []).push(r.slug);
const grades = ["FATAL", "BLANK", "FIDELITY", "OVERFLOW", "WARN", "OK"];

// Write JSON
writeFileSync(join(HERE, "game-audit-report.json"), JSON.stringify({ results, byGrade }, null, 2));

// Write Markdown
let md = `# R1 Game Audit Report\n\n`;
md += `**${results.length} games** · `;
md += grades.map(g => `${g}: ${(byGrade[g] || []).length}`).join(" · ") + "\n\n";
md += `Viewport: ${VIEWPORT.width}×${VIEWPORT.height} (R1 native) · CPU throttle: ${CPU_THROTTLE}× (MediaTek P35 model)\n\n`;
md += `Screenshots: \`tools/r1-emulator/screenshots/\`\n\n`;

for (const grade of grades) {
  const list = byGrade[grade] || [];
  if (!list.length) continue;
  md += `## ${grade} — ${list.length}\n\n`;
  for (const slug of list) {
    const r = results.find(x => x.slug === slug);
    md += `### \`${slug}\`\n\n`;
    if (r.errors && r.errors.length) {
      for (const e of r.errors) md += `- **${e.type}**: ${e.message.slice(0, 200)}\n`;
    }
    if (r.fidelity && r.fidelity.length) {
      for (const f of r.fidelity) md += `- **fidelity**: ${f}\n`;
    }
    if (r.overflowTitle && r.overflowTitle.length) {
      md += `- **overflow (title)**: ${r.overflowTitle.map(o => o.el + " " + o.issue).join("; ")}\n`;
    }
    if (r.overflowGame && r.overflowGame.length) {
      md += `- **overflow (game)**: ${r.overflowGame.map(o => o.el + " " + o.issue).join("; ")}\n`;
    }
    if (r.deadInputs && r.deadInputs.length) {
      md += `- **dead inputs**: ${r.deadInputs.join(", ")}\n`;
    }
    if (r.contrast && r.contrast.fails > 0) {
      md += `- **contrast failures**: ${r.contrast.fails}`;
      if (r.contrast.sample && r.contrast.sample.length) {
        md += ` (e.g., "${r.contrast.sample[0].text}" ratio ${r.contrast.sample[0].ratio})`;
      }
      md += "\n";
    }
    if (r.perf && r.perf.longTasks > 5) {
      md += `- **perf**: ${r.perf.longTasks} long tasks, max ${r.perf.maxTask}ms (on P35-throttled CPU)\n`;
    }
    if (r.titleScreen) {
      md += `- title screen: \`${r.titleScreen.activeScreen || "?"}\` · buttons: ${(r.titleScreen.visibleButtons || []).join(", ") || "none"}\n`;
      if (r.titleScreen.textPreview) md += `  > "${r.titleScreen.textPreview.slice(0, 100)}"\n`;
    }
    if (r.gameScreen) {
      md += `- game screen: \`${r.gameScreen.activeScreen || "?"}\` · canvas: ${r.gameScreen.hasCanvas ? `${r.gameScreen.canvasSize && (r.gameScreen.canvasSize.w + "×" + r.gameScreen.canvasSize.h)}` : "none"} · animated: ${r.animated || false}\n`;
    }
    if (r.registeredInputs && r.registeredInputs.length) {
      md += `- registered inputs: ${r.registeredInputs.join(", ")}\n`;
    }
    if (r.notices && r.notices.length) {
      md += `- network notices: ${r.notices[0].slice(0, 120)}\n`;
    }
    md += "\n";
  }
}

writeFileSync(join(HERE, "game-audit-report.md"), md);

console.log("\n=== GAME AUDIT COMPLETE ===");
for (const g of grades) {
  const list = byGrade[g] || [];
  if (list.length) console.log(`  ${g}: ${list.length} — ${list.join(", ")}`);
}
console.log(`\nReports → tools/r1-emulator/game-audit-report.{json,md}`);
console.log(`Screenshots → tools/r1-emulator/screenshots/`);

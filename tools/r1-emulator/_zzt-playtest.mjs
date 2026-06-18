// End-to-end playtest of the REAL zzt-r1 app in the emulator: an auto-player BFS-paths each
// board to its objective (key -> ammo -> exit), shoots blocking lions, and asserts it reaches
// the WIN screen. Requires the temporary window.__zzt handle in the app.
import { chromium } from "playwright";
import { startServer, openApp } from "./harness.mjs";

const PORT = 8799, SLUG = "zzt-r1", COLS = 16, ROWS = 13;
const SOLID = new Set(["█", "▓", "~", "O"]);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const srv = await startServer(PORT);
const b = await chromium.launch();
const a = await openApp(b, `http://localhost:${PORT}`, SLUG);
const page = a.page;
await page.goto(`http://localhost:${PORT}/${SLUG}/index.html?zzttest=1`, { waitUntil: "load" });  // enable the test handle
await page.waitForTimeout(400);

const read = () => page.evaluate(() => {
  const z = window.__zzt; if (!z) return null;
  const G = z.G;
  return { px: G.px, py: G.py, board: G.board, screen: G.screen, health: G.health,
           ammo: G.ammo, gems: G.gems, score: G.score, keys: { ...G.keys }, grid: z.getBoards()[G.board] };
});
const fire = (n) => page.evaluate((name) => window.__r1emu && window.__r1emu.fire(name), n);
const move = (d) => page.evaluate(([dx, dy]) => {
  const key = dx === 1 ? "ArrowRight" : dx === -1 ? "ArrowLeft" : dy === 1 ? "ArrowDown" : "ArrowUp";
  window.dispatchEvent(new KeyboardEvent("keydown", { key }));
}, d);

// BFS first-step toward the nearest cell matching isTarget. lionsBlocked=true treats Ω as a wall.
function bfsStep(grid, sx, sy, isTarget, hasKey, lionsBlocked) {
  const blocked = (ch, tgt) => !tgt && (SOLID.has(ch) || (lionsBlocked && ch === "Ω") || (ch === "╬" && !hasKey));
  const seen = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  const prev = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const q = [[sx, sy]]; seen[sy][sx] = true;
  let goal = null;
  while (q.length) {
    const [x, y] = q.shift();
    if ((x !== sx || y !== sy) && isTarget(grid[y][x])) { goal = [x, y]; break; }
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS || seen[ny][nx]) continue;
      if (blocked(grid[ny][nx], isTarget(grid[ny][nx]))) continue;
      seen[ny][nx] = true; prev[ny][nx] = [x, y]; q.push([nx, ny]);
    }
  }
  if (!goal) return null;
  let [cx, cy] = goal;
  while (prev[cy][cx] && !(prev[cy][cx][0] === sx && prev[cy][cx][1] === sy)) [cx, cy] = prev[cy][cx];
  return [cx - sx, cy - sy];
}

function objective(s) {
  const flat = s.grid.join("");
  const hasKey = s.keys.red > 0;
  if (s.board === 1 && !hasKey && flat.includes("▲")) return (ch) => ch === "▲";
  if (s.board === 2 && s.ammo === 0 && flat.includes("§")) return (ch) => ch === "§";
  return (ch) => ch === "☼";
}

const log = [];
let result = "no-progress";
let lastBoard = -1, stuck = 0;

for (let i = 0; i < 600; i++) {
  const s = await read();
  if (!s) { result = "no-test-handle"; break; }
  if (s.board !== lastBoard) { log.push(`board ${s.board + 1}: enter @hp${s.health}`); lastBoard = s.board; }
  if (s.screen === "title") { await fire("sideClick"); await page.waitForTimeout(250); continue; }
  if (s.screen === "win") { result = "WIN"; log.push(`WIN @score ${s.score}`); break; }
  if (s.screen === "over") { result = `DIED board ${s.board + 1}`; log.push(`DIED board ${s.board + 1} @score ${s.score}`); break; }

  const isTgt = objective(s);
  const hasKey = s.keys.red > 0;
  let d = bfsStep(s.grid, s.px, s.py, isTgt, hasKey, true);   // avoid lions

  if (!d) {
    // lion likely blocking the only route — find a path that ignores lions, shoot the one ahead
    d = bfsStep(s.grid, s.px, s.py, isTgt, hasKey, false);
    if (d) {
      const tx = s.px + d[0], ty = s.py + d[1];
      if (s.grid[ty][tx] === "Ω") {
        await move(d);                       // bump: faces the lion (costs 10 hp, no move)
        await page.waitForTimeout(60);
        if (s.ammo > 0) { await fire("sideClick"); await page.waitForTimeout(160); }  // shoot it
        continue;
      }
    }
  }

  if (!d) { stuck++; if (stuck > 10) { result = `STUCK board ${s.board + 1} @(${s.px},${s.py})`; break; } await page.waitForTimeout(220); continue; }
  stuck = 0;
  await move(d);
  await page.waitForTimeout(130);
}

console.log("PLAYTEST: " + result);
console.log(log.join("\n"));
const final = await read();
if (final) console.log(`final: board ${final.board + 1} screen=${final.screen} hp=${final.health} gems=${final.gems} score=${final.score}`);
console.log("page errors: " + (a.errors.length ? a.errors[0].message.slice(0, 120) : "none"));

await a.dispose(); await b.close(); srv.kill();
process.exit(result === "WIN" ? 0 : 1);

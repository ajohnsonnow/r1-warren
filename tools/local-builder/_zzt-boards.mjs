// Builds 3 valid ZZT-R1 boards (16x13, walled border) from coordinate specs so row widths
// can't drift. Prints the BOARDS + START JS literal to paste into zzt-r1/index.html, and
// asserts every row is exactly 16 chars and each board has exactly one exit reachable-ish.
const W = 16, H = 13;
const mk = (items) => {
  const g = Array.from({ length: H }, () => Array(W).fill(' '));
  for (let x = 0; x < W; x++) { g[0][x] = '█'; g[H - 1][x] = '█'; }
  for (let y = 0; y < H; y++) { g[y][0] = '█'; g[y][W - 1] = '█'; }
  for (const [x, y, c] of items) g[y][x] = c;
  return g.map((r) => r.join(''));
};

// helpers to place a run of tiles
const rowRun = (y, x0, x1, c) => { const a = []; for (let x = x0; x <= x1; x++) a.push([x, y, c]); return a; };
const colRun = (x, y0, y1, c) => { const a = []; for (let y = y0; y <= y1; y++) a.push([x, y, c]); return a; };

// Board 1 — INTRO: open room, gems to collect, ammo, exit bottom-right. No enemies.
const b1 = mk([
  ...rowRun(3, 3, 6, '▓'), ...rowRun(3, 9, 12, '▓'),
  ...rowRun(9, 3, 6, '▓'), ...rowRun(9, 9, 12, '▓'),
  [3, 2, '♦'], [7, 2, '♦'], [11, 2, '♦'],
  [3, 6, '♦'], [12, 6, '♦'], [8, 6, '♦'],
  [3, 8, '♦'], [7, 10, '♦'], [11, 8, '♦'],
  [2, 11, '§'], [14, 11, '☼'],
]);

// Board 2 — KEY & PUZZLE: grab the key, push a boulder, open the door guarding the exit, one lion.
const b2 = mk([
  ...rowRun(9, 1, 14, '▓'),            // wall band across; gap punched by the door
  [7, 9, '╬'],                         // door in the band (needs key)
  [7, 11, '☼'],                        // exit below the door
  [2, 2, '▲'],                         // key
  [12, 2, '§'],                        // ammo
  [10, 3, 'Ω'],                        // lion
  [9, 6, 'O'],                         // boulder (pushable)
  [3, 3, '♦'], [12, 6, '♦'], [4, 7, '♦'], [11, 7, '♦'], [2, 6, '♦'],
  ...colRun(11, 3, 5, '▓'),
]);

// Board 3 — LAIR: water moat with a crossing, three lions, gems, ammo, exit top-center.
const b3 = mk([
  ...rowRun(6, 1, 14, '~'), [7, 6, ' '], [8, 6, ' '],   // moat with a 2-wide crossing
  [4, 3, 'Ω'], [11, 3, 'Ω'], [7, 9, 'Ω'],
  [2, 2, '§'], [13, 2, '§'], [2, 10, '§'],
  [3, 2, '♦'], [12, 2, '♦'], [3, 10, '♦'], [12, 10, '♦'], [7, 11, '♦'], [8, 11, '♦'],
  [7, 1, '☼'],
]);

const BOARDS = [b1, b2, b3];
const START = [[1, 1], [1, 1], [1, 11]];   // board 3 starts at bottom-left, below the moat

// --- validate ---
let ok = true;
BOARDS.forEach((b, i) => {
  if (b.length !== H) { ok = false; console.error(`board ${i}: ${b.length} rows`); }
  b.forEach((r, y) => { if (r.length !== W) { ok = false; console.error(`board ${i} row ${y}: width ${r.length} -> "${r}"`); } });
  const exits = b.join('').split('☼').length - 1;
  if (exits !== 1) { ok = false; console.error(`board ${i}: ${exits} exits`); }
  const [sx, sy] = START[i];
  if (b[sy][sx] !== ' ') { ok = false; console.error(`board ${i}: start (${sx},${sy}) not empty -> "${b[sy][sx]}"`); }
});
// --- reachability BFS (prove the game is winnable) ---
function reach(board, start, blocked) {
  const seen = new Set(), q = [start];
  const key = (x, y) => x + ',' + y;
  seen.add(key(start[0], start[1]));
  const found = {};
  while (q.length) {
    const [x, y] = q.shift();
    found[board[y][x]] = true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      if (seen.has(key(nx, ny))) continue;
      if (blocked.has(board[ny][nx])) continue;
      seen.add(key(nx, ny)); q.push([nx, ny]);
    }
  }
  return found;
}
BOARDS.forEach((b, i) => {
  const SOLID = new Set(['█', '▓', '~', 'O']);             // walls/breakable/water/boulder block
  // door closed: ╬ also blocks -> can we reach the key & is the exit gated?
  const closed = reach(b, START[i], new Set([...SOLID, '╬']));
  const open = reach(b, START[i], SOLID);                   // assume any door opened
  const exitReachable = !!open['☼'];
  const needsKey = b.join('').includes('╬');
  const keyReachableClosed = !needsKey || !!closed['▲'];
  if (!exitReachable) { ok = false; console.error(`board ${i}: EXIT NOT REACHABLE`); }
  if (!keyReachableClosed) { ok = false; console.error(`board ${i}: key not reachable before the door`); }
  console.log(`// board ${i + 1}: exit-reachable=${exitReachable} keyBeforeDoor=${keyReachableClosed}`);
});
console.log(ok ? '\n// ALL BOARDS VALID + WINNABLE (16x13, 1 exit, exit reachable, key before door)\n' : '\n// !!! INVALID — fix above\n');

// --- print as paste-ready JS ---
const fmt = (b) => '        [\n' + b.map((r) => `            ${JSON.stringify(r)}`).join(',\n') + '\n        ]';
console.log('    const BOARDS = [\n' + BOARDS.map(fmt).join(',\n') + '\n    ];');
console.log('    const START = ' + JSON.stringify(START) + ';');
for (let i = 0; i < BOARDS.length; i++) { console.log(`\n// --- board ${i + 1} preview ---`); BOARDS[i].forEach((r) => console.log('// ' + r)); }

/* Compute the r1-prefix rename mapping for all r1-token apps and validate (no collisions). */
import { readdirSync, existsSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
const NON_APP = new Set(["node_modules", ".git", ".vscode", "tools", "backend", "docs", "clawhound", "shared", "r1-launcher", "memory", ".github", "gallery-index", "admin", "assets", "terms", "devnotes"]);

const dirs = readdirSync(ROOT, { withFileTypes: true })
  .filter(e => e.isDirectory() && !e.name.startsWith(".") && !NON_APP.has(e.name) && existsSync(join(ROOT, e.name, "index.html")))
  .map(e => e.name);

const isR1 = s => /(^|[-_])r1([-_]|$)/.test(s) && !s.startsWith("r1-");
const targets = dirs.filter(isR1);

function newName(s) {
  let m;
  if ((m = s.match(/^(.*)-dm-r1$/))) return `r1-dm-${m[1]}`;
  if ((m = s.match(/^(.*)-r1$/))) return `r1-${m[1]}`;
  return null; // unexpected (r1 not a suffix)
}

const map = {};
const problems = [];
const existing = new Set(dirs);
const newSet = new Set();
for (const s of targets) {
  const n = newName(s);
  if (!n) { problems.push(`${s}: r1 not a suffix — manual review`); continue; }
  if (existing.has(n)) problems.push(`${s} -> ${n}: TARGET ALREADY EXISTS`);
  if (newSet.has(n)) problems.push(`${s} -> ${n}: DUPLICATE TARGET`);
  newSet.add(n);
  map[s] = n;
}

writeFileSync(join(HERE, "_rename-map.json"), JSON.stringify(map, null, 2));
console.log(`mapping: ${Object.keys(map).length} apps`);
for (const [o, n] of Object.entries(map)) console.log(`  ${o.padEnd(26)} -> ${n}`);
console.log(problems.length ? `\nPROBLEMS:\n  ${problems.join("\n  ")}` : "\nNo collisions. OK.");

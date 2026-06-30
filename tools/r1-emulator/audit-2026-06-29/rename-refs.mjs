/* Stage 2 — update slug references in reference files (boundary-safe, single pass). */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
const map = JSON.parse(readFileSync(join(HERE, "_rename-map.json"), "utf8"));

// longest-first alternation so overlapping prefixes resolve to the longest match; whole-token only
const olds = Object.keys(map).sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const re = new RegExp(`(?<![A-Za-z0-9-])(${olds.join("|")})(?![A-Za-z0-9-])`, "g");

const FILES = [
  "shared/warren-apps.js",
  "r1-launcher/apps.json",
  "gallery-index/index.html",
  "tools/icon-gen/apps.json",
];

for (const rel of FILES) {
  const p = join(ROOT, rel);
  if (!existsSync(p)) { console.log(`skip (missing): ${rel}`); continue; }
  const src = readFileSync(p, "utf8");
  let n = 0;
  const out = src.replace(re, (m) => { n++; return map[m]; });
  if (n) writeFileSync(p, out);
  console.log(`${rel}: ${n} replacements`);
}

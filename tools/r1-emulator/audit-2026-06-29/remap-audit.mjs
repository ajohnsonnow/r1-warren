/* Remap audit artifacts from old slugs to new (post-rename) so the scorecard matches current folders.
 * Updates operability-report.json + llm-live-report.json slug fields, and renames verdicts/<old>.json
 * -> <new>.json (with internal slug). Then re-run: classify-apps -> join -> synthesize.
 */
import { readFileSync, writeFileSync, existsSync, renameSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const EMU = join(HERE, "..");
const map = JSON.parse(readFileSync(join(HERE, "_rename-map.json"), "utf8"));

// 1) operability-report.json (lives in EMU parent)
for (const rel of [join(EMU, "operability-report.json")]) {
  if (!existsSync(rel)) continue;
  const o = JSON.parse(readFileSync(rel, "utf8"));
  let n = 0;
  for (const r of o.results) if (map[r.slug]) { r.slug = map[r.slug]; n++; }
  writeFileSync(rel, JSON.stringify(o, null, 2));
  console.log(`operability-report.json: remapped ${n} slugs`);
}

// 2) llm-live-report.json
const llm = join(HERE, "llm-live-report.json");
if (existsSync(llm)) {
  const o = JSON.parse(readFileSync(llm, "utf8"));
  let n = 0;
  for (const r of (o.results || [])) if (map[r.slug]) { r.slug = map[r.slug]; n++; }
  writeFileSync(llm, JSON.stringify(o, null, 2));
  console.log(`llm-live-report.json: remapped ${n} slugs`);
}

// 3) verdicts/<old>.json -> <new>.json (+ internal slug)
const VDIR = join(HERE, "verdicts");
let renamed = 0;
for (const [oldS, newS] of Object.entries(map)) {
  const oldP = join(VDIR, `${oldS}.json`);
  const newP = join(VDIR, `${newS}.json`);
  if (!existsSync(oldP)) continue;
  try {
    const v = JSON.parse(readFileSync(oldP, "utf8"));
    v.slug = newS;
    writeFileSync(oldP, JSON.stringify(v));
  } catch (_) { /* leave malformed; still rename */ }
  renameSync(oldP, newP);
  renamed++;
}
console.log(`verdicts: renamed ${renamed} files`);

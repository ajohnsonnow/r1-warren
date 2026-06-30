import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
const map = JSON.parse(readFileSync(join(HERE, "_rename-map.json"), "utf8"));
const olds = Object.keys(map);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const files = ["shared/warren-apps.js", "CATALOG.md", "gallery-index/index.html", "r1-launcher/apps.json", "r1-launcher/index.html", "tools/icon-gen/apps.json"];
let total = 0;
for (const f of files) {
  const p = join(ROOT, f);
  if (!existsSync(p)) continue;
  const t = readFileSync(p, "utf8");
  let c = 0;
  for (const o of olds) {
    const re = new RegExp(`(?<![A-Za-z0-9-])${esc(o)}(?![A-Za-z0-9-])`, "g");
    c += (t.match(re) || []).length;
  }
  if (c) console.log(`  ${f}: ${c} old refs`);
  total += c;
}
console.log(total === 0 ? "CLEAN — no old slugs in live reference files" : `TOTAL old refs: ${total}`);

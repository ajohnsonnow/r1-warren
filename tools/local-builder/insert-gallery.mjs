// Inserts a generated CREATIONS block just before the closing }; of the CREATIONS object.
import { readFileSync, writeFileSync } from 'node:fs';
const ROOT = 'e:/VS_Studio/rabbit-r1-skillz';
const gi = `${ROOT}/gallery-index/index.html`;
const block = readFileSync(process.argv[2], 'utf8').replace(/\s+$/, '');
const blockLines = block.split('\n').filter((l) => l.length);
const lines = readFileSync(gi, 'utf8').split('\n');
const start = lines.findIndex((l) => l.includes('const CREATIONS'));
if (start < 0) { console.error('no CREATIONS object found'); process.exit(1); }
let close = -1;
for (let i = start + 1; i < lines.length; i++) { if (/^};\s*$/.test(lines[i])) { close = i; break; } }
if (close < 0) { console.error('no CREATIONS close found'); process.exit(1); }
const firstCat = (blockLines[0].match(/'([^']+)'/) || [])[1];
if (firstCat && lines.slice(start, close).some((l) => l.includes(`'${firstCat}'`))) {
  console.error(`already inserted (found '${firstCat}') — aborting to avoid duplicates`); process.exit(2);
}
lines.splice(close, 0, ...blockLines);
writeFileSync(gi, lines.join('\n'));
console.log(`inserted ${blockLines.length} lines before CREATIONS close (was line ${close + 1})`);

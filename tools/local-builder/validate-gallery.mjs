import { readFileSync } from 'node:fs';
const gi = readFileSync('e:/VS_Studio/rabbit-r1-skillz/gallery-index/index.html', 'utf8');
const m = gi.match(/const CREATIONS\s*=\s*\{[\s\S]*?\n\};/);
if (!m) { console.error('NO CREATIONS BLOCK'); process.exit(1); }
const lit = m[0].replace(/^const CREATIONS\s*=\s*/, '').replace(/;\s*$/, '');
const C = new Function('return (' + lit + ')')();   // throws if invalid JS → catches corruption
const cats = Object.keys(C);
const all = Object.values(C).flat();
const names = all.map((a) => a.name);
const dupCats = cats.filter((k, i) => cats.indexOf(k) !== i);
const dupNames = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
console.log(`parses OK: ${cats.length} categories, ${all.length} app entries`);
console.log(`duplicate category keys: ${dupCats.length ? dupCats.join(', ') : 'none'}`);
console.log(`duplicate app entries: ${dupNames.length}${dupNames.length ? ' -> ' + dupNames.slice(0, 10).join(', ') : ''}`);
console.log(`new apps present: ${['collector', 'r1-legend', 'rabbitemon', 'figure-archive', 'book-catalog', 'pantry-keeper'].filter((x) => names.includes(x)).length}/6`);

// Fix the getElementById('#id') bug class: make a `$ = getElementById` helper tolerant of a
// leading '#', and rewrite any literal getElementById('#x') -> getElementById('x').
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
const ROOT = 'e:/VS_Studio/rabbit-r1-skillz';
const dirs = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`${ROOT}/${d.name}/index.html`) && d.name !== 'gallery-index')
  .map((d) => d.name);

const fixed = [], unchanged = [];
for (const d of dirs) {
  const p = `${ROOT}/${d}/index.html`;
  let h = readFileSync(p, 'utf8');
  const orig = h;
  const dollarGEBI = /\$\s*=\s*[^;]{0,60}document\.getElementById/.test(h);
  const dollarHash = /\$\(\s*['"`]#/.test(h);
  const directHash = /document\.getElementById\(\s*['"`]#/.test(h);
  if (!((dollarGEBI && dollarHash) || directHash)) continue;

  // 1) tolerant $: const $ = (id) => document.getElementById(id)  ->  ...(id[0]==='#'?id.slice(1):id)
  h = h.replace(
    /(const\s+\$\s*=\s*\(?\s*)(\w+)(\s*\)?\s*=>\s*document\.getElementById\(\s*)\2(\s*\)\s*;?)/,
    (m, a1, arg, a3, a4) => `${a1}${arg}${a3}${arg}[0]==='#'?${arg}.slice(1):${arg}${a4}`
  );
  // 2) literal getElementById('#x') -> getElementById('x')
  h = h.replace(/document\.getElementById\(\s*(['"`])#/g, 'document.getElementById($1');

  if (h !== orig) { writeFileSync(p, h); fixed.push(d); }
  else unchanged.push(d);
}
console.log(`FIXED (${fixed.length}): ${fixed.join(', ') || 'none'}`);
if (unchanged.length) console.log(`FLAGGED-but-UNCHANGED (${unchanged.length}): ${unchanged.join(', ')}`);

let clean = 0; const failed = [];
for (const d of fixed) {
  try {
    const out = execSync(`node tools/local-builder/verify-app.mjs ${d}`, { cwd: ROOT, encoding: 'utf8' });
    if (/CLEAN/.test(out)) clean++; else failed.push(`${d}: ${out.trim().split('\n')[0]}`);
  } catch (e) { failed.push(`${d}: ${(e.stdout || e.message).trim().split('\n')[0]}`); }
}
console.log(`VERIFY: ${clean}/${fixed.length} CLEAN`);
if (failed.length) console.log('FAILED:\n  ' + failed.join('\n  '));

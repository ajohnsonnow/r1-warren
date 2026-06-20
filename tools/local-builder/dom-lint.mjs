// DOM-selector lint for R1 Creations — catches runtime bugs eslint can't see.
// Primary rule GEBI-HASH: getElementById('#id') (directly, or via a naive `$ = getElementById`
// helper called with a '#'-prefixed string). getElementById wants a BARE id, so a '#'-prefixed
// arg returns null and the next .property access throws — silently killing init on-device.
//
// Use: import { domLint } from './dom-lint.mjs'  (returns [{rule,line,msg}])
//      node tools/local-builder/dom-lint.mjs <slug>     (one app)
//      node tools/local-builder/dom-lint.mjs --all       (whole repo; exit 1 if any issues)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function domLint(html) {
  const issues = [];
  const lines = html.split('\n');

  // 1) direct: document.getElementById('#...')
  lines.forEach((ln, i) => {
    if (/document\.getElementById\(\s*['"`]#/.test(ln))
      issues.push({ rule: 'GEBI-HASH', line: i + 1, msg: "getElementById('#…') returns null — pass the bare id (or use querySelector)" });
  });

  // 2) naive getElementById helper, then helper('#…')
  //    matches: const $ = (id) => document.getElementById(id)   — NOT a tolerant `(id[0]==='#'?…)`
  const helpers = new Set();
  const defRe = /(?:const|let|var)\s+([\w$]+)\s*=\s*\(?\s*(\w+)\s*\)?\s*=>\s*document\.getElementById\(\s*\2\s*\)/g;
  let m;
  while ((m = defRe.exec(html))) helpers.add(m[1]);
  for (const name of helpers) {
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const callRe = new RegExp(esc + "\\(\\s*['\"`]#");
    lines.forEach((ln, i) => {
      if (callRe.test(ln))
        issues.push({ rule: 'GEBI-HASH', line: i + 1, msg: `'${name}' (= getElementById) called with a '#'-prefixed id — returns null` });
    });
  }

  // 3) VIEWPORT-FIXED: a `width=240` viewport pins the layout to a fixed 240 CSS px, but the real
  //    R1 WebView render area is inset by OS chrome (< 240). The page then overflows and the
  //    html/body border is clipped at the screen edge. Use the fluid pattern from app-template:
  //    <meta ... content="width=device-width, initial-scale=1, viewport-fit=cover"> + width:100%/height:100vh.
  lines.forEach((ln, i) => {
    if (/<meta\b[^>]*\bname=["']viewport["'][^>]*\bwidth\s*=\s*240\b/i.test(ln))
      issues.push({ rule: 'VIEWPORT-FIXED', line: i + 1, msg: "viewport width=240 clips the frame on the inset device area — use width=device-width, initial-scale=1, viewport-fit=cover" });
  });
  return issues;
}

// ── CLI (only when run directly, not when imported) ──────────────────────────
const isMain = import.meta.url === pathToFileURL(process.argv[1] || '').href;
if (isMain && process.argv[2]) {
  const ROOT = 'e:/VS_Studio/rabbit-r1-skillz';
  const lintSlug = (slug) => {
    const p = `${ROOT}/${slug}/index.html`;
    return existsSync(p) ? domLint(readFileSync(p, 'utf8')) : null;
  };
  if (process.argv[2] === '--all') {
    const dirs = readdirSync(ROOT, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(`${ROOT}/${d.name}/index.html`) && d.name !== 'gallery-index')
      .map((d) => d.name);
    let bad = 0;
    for (const d of dirs) {
      const issues = lintSlug(d) || [];
      if (issues.length) { bad++; console.log(`${d}:`); for (const x of issues) console.log(`  L${x.line} ${x.rule}: ${x.msg}`); }
    }
    console.log(`\nscanned ${dirs.length}, ${bad} with issues`);
    process.exit(bad ? 1 : 0);
  } else {
    const issues = lintSlug(process.argv[2]) || [];
    if (!issues.length) { console.log(`${process.argv[2]}: dom-lint CLEAN`); process.exit(0); }
    for (const x of issues) console.log(`${process.argv[2]}: L${x.line} ${x.rule}: ${x.msg}`);
    process.exit(1);
  }
}

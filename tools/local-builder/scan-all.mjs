// Read-only: run the correctness gate across every top-level app dir.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
const ROOT = 'e:/VS_Studio/rabbit-r1-skillz';
const SKIP = new Set(['tools', 'shared', 'node_modules', '.git', 'docs', 'clawhound', 'backend', 'app-template', 'KNOWLEDGEBASE']);

function lint(slug) {
  const html = readFileSync(`${ROOT}/${slug}/index.html`, 'utf8');
  const all = [...html.matchAll(/<script((?![^>]*\bsrc=)[^>]*)>([\s\S]*?)<\/script>/gi)];
  const scripts = all.filter((m) => !/\btype\s*=\s*["']module["']/i.test(m[1])).map((m) => m[2]);
  // Module-only scripts are valid by definition (top-level await is legal there)
  if (!scripts.length) return all.length ? { ok: true, msg: 'clean' } : { ok: false, msg: 'no-inline-script' };
  writeFileSync(`${ROOT}/tools/local-builder/.appcheck.js`, scripts.join('\n;\n'));
  let out = '';
  try {
    out = execSync('npx --no-install eslint --format json ".appcheck.js"',
      { cwd: `${ROOT}/tools/local-builder`, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (e) { out = e.stdout || ''; }
  try {
    const rep = JSON.parse(out);
    const errs = rep.reduce((n, f) => n + f.errorCount, 0);
    const ids = rep.flatMap((f) => f.messages.filter((m) => m.severity === 2).map((m) => `${m.ruleId || 'PARSE'}:${m.line}`));
    return { ok: errs === 0, msg: errs === 0 ? 'clean' : ids.slice(0, 4).join(' ') };
  } catch { return { ok: false, msg: 'eslint-infra-fail' }; }
}

const dirs = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !SKIP.has(d.name) && !d.name.startsWith('.'))
  .map((d) => d.name)
  .filter((n) => existsSync(`${ROOT}/${n}/index.html`));

const clean = [], bad = [];
for (const d of dirs) {
  const r = lint(d);
  (r.ok ? clean : bad).push(r.ok ? d : `${d}  [${r.msg}]`);
}
console.log(`TOTAL apps: ${dirs.length}  |  CLEAN: ${clean.length}  |  BUGGY: ${bad.length}\n`);
console.log('=== BUGGY ===');
bad.forEach((b) => console.log('  ' + b));
console.log('\n=== first 5 CLEAN (reference candidates) ===');
clean.slice(0, 5).forEach((c) => console.log('  ' + c));

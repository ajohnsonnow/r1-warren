// Deterministic mass-fixer for the broken shipped apps.
// Applies high-precision mechanical transforms ONLY inside inline <script> bodies,
// then re-lints each app with the correctness gate. Reports CLEAN / STILL-BROKEN.
// Safe: never touches HTML/CSS, only rewrites JS that the gate confirms.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
const ROOT = 'e:/VS_Studio/rabbit-r1-skillz';
const HERE = `${ROOT}/tools/local-builder`;
const SKIP = new Set(['tools', 'shared', 'node_modules', '.git', 'docs', 'clawhound', 'backend', 'KNOWLEDGEBASE']);

function inlineBlocks(html) {
  return [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)];
}
function isModule(html) {
  return inlineBlocks(html).some((b) => /\btype\s*=\s*["']module["']/i.test(b[1]));
}
function lint(html) {
  const blocks = inlineBlocks(html);
  if (!blocks.length) return { ok: false, msg: 'no-inline-script' };
  writeFileSync(`${HERE}/.appcheck.js`, blocks.map((b) => b[2]).join('\n;\n'));
  const cfg = isModule(html) ? 'eslint.module.config.mjs' : 'eslint.config.mjs';
  let out = '';
  try { out = execSync(`npx --no-install eslint -c ${cfg} --format json ".appcheck.js"`, { cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); }
  catch (e) { out = e.stdout || ''; }
  try {
    const rep = JSON.parse(out);
    const errs = rep.reduce((n, f) => n + f.errorCount, 0);
    const ids = rep.flatMap((f) => f.messages.filter((m) => m.severity === 2).map((m) => `${m.ruleId || 'PARSE'}:${m.line}`));
    return { ok: errs === 0, msg: errs === 0 ? 'clean' : ids.slice(0, 4).join(' ') };
  } catch { return { ok: false, msg: 'eslint-infra-fail' }; }
}

// Mechanical transforms applied ONLY within inline <script> bodies.
function transformBody(b) {
  let s = b;
  // Python f-string -> JS template literal:  f'..${x}..'  /  f"..${x}.."  ->  `..${x}..`
  s = s.replace(/\bf'([^']*\$\{[^']*?)'/g, '`$1`');
  s = s.replace(/\bf"([^"]*\$\{[^"]*?)"/g, '`$1`');
  return s;
}
function fixHtml(html) {
  let changed = false;
  const out = html.replace(/(<script(?![^>]*\bsrc=)[^>]*>)([\s\S]*?)(<\/script>)/gi, (m, open, body, close) => {
    const nb = transformBody(body);
    if (nb !== body) changed = true;
    return open + nb + close;
  });
  return { out, changed };
}

const only = process.argv.slice(2); // optional explicit slug list
const dirs = (only.length ? only : readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !SKIP.has(d.name) && !d.name.startsWith('.')).map((d) => d.name))
  .filter((n) => existsSync(`${ROOT}/${n}/index.html`));

const fixed = [], still = [], untouched = [];
for (const slug of dirs) {
  const f = `${ROOT}/${slug}/index.html`;
  const html = readFileSync(f, 'utf8');
  const before = lint(html);
  if (before.ok) { untouched.push(slug); continue; }       // already clean, skip
  const { out, changed } = fixHtml(html);
  if (!changed) { still.push(`${slug} [${before.msg}] (no mechanical fix)`); continue; }
  const after = lint(out);
  if (after.ok) { writeFileSync(f, out); fixed.push(slug); }
  else still.push(`${slug} [${after.msg}] (fix insufficient)`);
}
console.log(`FIXED: ${fixed.length}  |  STILL BROKEN: ${still.length}  |  already-clean scanned: ${untouched.length}`);
console.log('\n=== FIXED ===\n  ' + fixed.join('\n  '));
console.log('\n=== STILL BROKEN (need manual) ===\n  ' + still.join('\n  '));

// Parallel-safe correctness verifier for a single app slug.
// Auto-detects <script type="module"> and lints with the matching config.
// Uses a slug-unique temp file so many of these can run concurrently.
//   node tools/local-builder/verify-app.mjs <slug>
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { domLint } from './dom-lint.mjs';
const ROOT = 'e:/VS_Studio/rabbit-r1-skillz';
const HERE = `${ROOT}/tools/local-builder`;
const slug = process.argv[2];
if (!slug) { console.log('usage: verify-app.mjs <slug>'); process.exit(2); }

const html = readFileSync(`${ROOT}/${slug}/index.html`, 'utf8');
const blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)];
if (!blocks.length) { console.log(`${slug}: FAIL no-inline-script`); process.exit(1); }
const isModule = blocks.some((b) => /\btype\s*=\s*["']module["']/i.test(b[1]));
const tmp = `.check-${slug.replace(/[^a-z0-9_-]/gi, '_')}.js`;
writeFileSync(`${HERE}/${tmp}`, blocks.map((b) => b[2]).join('\n;\n'));
const cfg = isModule ? 'eslint.module.config.mjs' : 'eslint.config.mjs';
let out = '';
try { out = execSync(`npx --no-install eslint -c ${cfg} --format json "${tmp}"`, { cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); }
catch (e) { out = e.stdout || ''; }
let errs = 0, ids = [];
try {
  const rep = JSON.parse(out);
  errs = rep.reduce((n, f) => n + f.errorCount, 0);
  ids = rep.flatMap((f) => f.messages.filter((m) => m.severity === 2).map((m) => `${m.ruleId || 'PARSE'}:${m.line} ${m.message}`));
} catch { console.log(`${slug}: FAIL eslint-infra`); process.exit(1); }
const dom = domLint(html);
if (errs === 0 && dom.length === 0) { console.log(`${slug}: CLEAN`); process.exit(0); }
const domMsgs = dom.map((x) => `dom:${x.rule}:L${x.line} ${x.msg}`);
console.log(`${slug}: FAIL (${errs + dom.length})\n  ` + [...ids, ...domMsgs].slice(0, 10).join('\n  '));
process.exit(1);

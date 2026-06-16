// Validates the eslint correctness gate against known-good and known-bad apps.
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const ROOT = 'e:/VS_Studio/rabbit-r1-skillz';

function lintFile(slug) {
  const html = readFileSync(`${ROOT}/${slug}/index.html`, 'utf8');
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  if (!scripts.length) return 'no-inline-script';
  writeFileSync(`${ROOT}/tools/local-builder/.appcheck.js`, scripts.join('\n;\n'));
  let out = '';
  try {
    out = execSync('npx --no-install eslint --format json ".appcheck.js"',
      { cwd: `${ROOT}/tools/local-builder`, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (e) { out = e.stdout || ''; }
  const rep = JSON.parse(out);
  const errs = rep.reduce((n, f) => n + f.errorCount, 0);
  const ids = rep.flatMap((f) => f.messages.filter((m) => m.severity === 2).map((m) => `${m.ruleId}:${m.line}`));
  return errs === 0 ? 'CLEAN' : `FAIL(${errs}): ${ids.slice(0, 5).join(' ')}`;
}

for (const slug of process.argv.slice(2)) {
  console.log(`${slug}: ${lintFile(slug)}`);
}

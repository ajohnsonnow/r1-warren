// Audit gate: fails (exit 1) if an app contains any GENUINE SonarLint finding (the FIX-disposition
// rules from LINT-AUDIT-REPORT.md). R1-intentional/style rules are excluded (suppressed in
// .vscode/settings.json), so this only catches real regressions: unsent systemPrompt, dead stores,
// unused vars, duplicated/identical branches, identical expressions, redundant jumps, element
// overwrite, redundant regex classes, commented-out code.
//
// Usage:
//   node tools/lint-audit/gate.mjs <slug>     check one app
//   node tools/lint-audit/gate.mjs            check every app
// Exit 0 = clean, 1 = genuine findings present (prints them).
import { ESLint } from 'eslint';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const SKIP = new Set(['node_modules', '.git', 'shared', 'tools', 'backend', 'docs',
  'clawhound', 'gallery-index', '.vscode', '.claude', 'app-template']);

const FIX_RULES = new Set([
  'sonarjs/no-dead-store', 'sonarjs/no-unused-vars', 'sonarjs/single-char-in-character-classes',
  'sonarjs/no-redundant-jump', 'sonarjs/no-duplicated-branches', 'sonarjs/no-commented-code',
  'sonarjs/no-all-duplicated-branches', 'sonarjs/void-use', 'sonarjs/no-redundant-assignments',
  'sonarjs/concise-regex', 'sonarjs/no-identical-conditions', 'sonarjs/no-unenclosed-multiline-block',
  'sonarjs/no-implicit-global', 'sonarjs/no-identical-expressions', 'sonarjs/no-intrusive-permissions',
  'sonarjs/no-identical-functions', 'sonarjs/no-element-overwrite', 'sonarjs/duplicates-in-character-class',
  'sonarjs/single-character-alternation',
]);

const arg = process.argv[2];
const apps = (arg ? [arg] : readdirSync(ROOT, { withFileTypes: true })
  .filter(d => d.isDirectory() && !SKIP.has(d.name) && !d.name.startsWith('.')).map(d => d.name))
  .filter(n => { try { return statSync(join(ROOT, n, 'index.html')).isFile(); } catch { return false; } });

const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: join(HERE, 'eslint.config.mjs'), errorOnUnmatchedPattern: false });

function inlineBlocks(html) {
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  const blocks = []; let m;
  while ((m = re.exec(html)) !== null) {
    const code = m[1]; if (!code.trim()) continue;
    const contentStart = m.index + m[0].indexOf('>') + 1;
    blocks.push({ code, lineOffset: (html.slice(0, contentStart).match(/\n/g) || []).length });
  }
  return blocks;
}

let total = 0;
const hits = [];
for (const app of apps) {
  let html;
  try { html = readFileSync(join(ROOT, app, 'index.html'), 'utf8'); } catch { continue; }
  for (const b of inlineBlocks(html)) {
    const res = await eslint.lintText(b.code, { filePath: join(ROOT, app, '_inline.js') });
    for (const r of res) for (const msg of r.messages) {
      if (!msg.ruleId || !FIX_RULES.has(msg.ruleId)) continue;
      total++;
      hits.push(`  ${app}/index.html:${b.lineOffset + msg.line}  [${msg.ruleId.replace('sonarjs/', '')}]  ${msg.message}`);
    }
  }
}

if (total === 0) {
  console.log(`AUDIT GATE: PASS — 0 genuine findings in ${apps.length} app(s).`);
  process.exit(0);
}
console.log(`AUDIT GATE: FAIL — ${total} genuine finding(s) in ${apps.length} app(s):\n`);
console.log(hits.join('\n'));
process.exit(1);

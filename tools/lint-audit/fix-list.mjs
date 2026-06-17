// Dumps ONLY the genuine, safe-to-fix SonarJS findings (the FIX-disposition rules from
// LINT-AUDIT-REPORT.md), grouped by app, so the remediation can be partitioned across agents.
// The R1-intentional / style rules are excluded (suppressed via .vscode/settings.json).
import { ESLint } from 'eslint';
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const SKIP = new Set(['node_modules', '.git', 'shared', 'tools', 'backend', 'docs',
  'clawhound', 'gallery-index', '.vscode', '.claude', 'app-template']);

// FIX / REVIEW rules only (suppressed rules deliberately excluded).
const FIX_RULES = new Set([
  'sonarjs/no-dead-store', 'sonarjs/no-unused-vars', 'sonarjs/single-char-in-character-classes',
  'sonarjs/no-redundant-jump', 'sonarjs/no-duplicated-branches', 'sonarjs/no-commented-code',
  'sonarjs/no-all-duplicated-branches', 'sonarjs/void-use', 'sonarjs/no-redundant-assignments',
  'sonarjs/concise-regex', 'sonarjs/no-identical-conditions', 'sonarjs/no-unenclosed-multiline-block',
  'sonarjs/no-implicit-global', 'sonarjs/no-identical-expressions', 'sonarjs/no-intrusive-permissions',
  'sonarjs/no-identical-functions', 'sonarjs/no-element-overwrite', 'sonarjs/duplicates-in-character-class',
  'sonarjs/single-character-alternation',
]);

// Optional subset filter:  node fix-list.mjs --only app-a,app-b,app-c
const onlyArg = process.argv.indexOf('--only');
const only = onlyArg !== -1 ? new Set(process.argv[onlyArg + 1].split(',').map(s => s.trim()).filter(Boolean)) : null;

const apps = readdirSync(ROOT, { withFileTypes: true })
  .filter(d => d.isDirectory() && !SKIP.has(d.name) && !d.name.startsWith('.'))
  .map(d => d.name)
  .filter(n => { try { return statSync(join(ROOT, n, 'index.html')).isFile(); } catch { return false; } })
  .filter(n => !only || only.has(n));

const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: join(HERE, 'eslint.config.mjs'), errorOnUnmatchedPattern: false });

function inlineBlocks(html) {
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  const blocks = []; let m;
  while ((m = re.exec(html)) !== null) {
    const code = m[1]; if (!code.trim()) continue;
    const contentStart = m.index + m[0].indexOf('>') + 1;
    const linesBefore = (html.slice(0, contentStart).match(/\n/g) || []).length;
    blocks.push({ code, lineOffset: linesBefore });
  }
  return blocks;
}

const perApp = {};
const ruleTotals = {};
let total = 0;

for (const app of apps) {
  const html = readFileSync(join(ROOT, app, 'index.html'), 'utf8');
  const findings = [];
  for (const b of inlineBlocks(html)) {
    const res = await eslint.lintText(b.code, { filePath: join(ROOT, app, '_inline.js') });
    for (const r of res) for (const msg of r.messages) {
      if (!msg.ruleId || !FIX_RULES.has(msg.ruleId)) continue;
      findings.push({ line: b.lineOffset + msg.line, rule: msg.ruleId.replace('sonarjs/', ''), msg: msg.message });
      ruleTotals[msg.ruleId] = (ruleTotals[msg.ruleId] || 0) + 1;
      total++;
    }
  }
  if (findings.length) { findings.sort((a, b) => a.line - b.line); perApp[app] = findings; }
}

writeFileSync(join(HERE, 'fix-list.json'), JSON.stringify({ total, ruleTotals, perApp }, null, 2));

const appsSorted = Object.entries(perApp).sort((a, b) => b[1].length - a[1].length);
console.log(`\n=== GENUINE FIX LIST — ${total} findings across ${appsSorted.length} apps ===\n`);
console.log('Per-rule:');
Object.entries(ruleTotals).sort((a, b) => b[1] - a[1]).forEach(([r, c]) => console.log(`  ${String(c).padStart(4)}  ${r}`));
console.log(`\nApps by finding count (for batching):`);
appsSorted.forEach(([a, f]) => console.log(`  ${String(f.length).padStart(3)}  ${a}`));
console.log(`\nDetail -> tools/lint-audit/fix-list.json`);

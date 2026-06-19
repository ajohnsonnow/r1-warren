// Runs the SonarJS rule set over every app's inline <script> and produces a categorized report
// that mirrors the VS Code Problems tab (SonarLint javascript:S#### codes).
// Inline scripts are extracted and linted per-block; findings are mapped back to real HTML lines.
import { ESLint } from 'eslint';
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const SKIP = new Set(['node_modules', '.git', 'shared', 'tools', 'backend', 'docs',
  'clawhound', 'gallery-index', '.vscode', '.claude', 'app-template']);

const apps = readdirSync(ROOT, { withFileTypes: true })
  .filter(d => d.isDirectory() && !SKIP.has(d.name) && !d.name.startsWith('.'))
  .map(d => d.name)
  .filter(n => { try { return statSync(join(ROOT, n, 'index.html')).isFile(); } catch { return false; } });

const eslint = new ESLint({
  cwd: ROOT,
  overrideConfigFile: join(HERE, 'eslint.config.mjs'),
  errorOnUnmatchedPattern: false,
});

// Separate instance for <script type="module"> blocks — top-level await is valid there.
const eslintModule = new ESLint({
  cwd: ROOT,
  overrideConfigFile: join(HERE, 'eslint.module.config.mjs'),
  errorOnUnmatchedPattern: false,
});

// Extract inline <script> blocks (no src=) with the HTML line where their content starts.
// Also captures whether the script is a module (type="module") to use the right linter.
function inlineBlocks(html) {
  const re = /<script((?![^>]*\bsrc=)[^>]*)>([\s\S]*?)<\/script>/gi;
  const blocks = [];
  let m;
  while ((m = re.exec(html)) !== null) {
    const attrs = m[1];
    const code = m[2];
    if (!code.trim()) continue;
    const isModule = /\btype\s*=\s*["']module["']/i.test(attrs);
    const contentStart = m.index + m[0].indexOf('>') + 1;
    const linesBefore = (html.slice(0, contentStart).match(/\n/g) || []).length;
    blocks.push({ code, lineOffset: linesBefore, isModule });
  }
  return blocks;
}

const byRule = {};
const byFile = {};
let total = 0, errors = 0, warnings = 0, fatals = 0;
const fatalFiles = [];

for (const app of apps) {
  const file = `${app}/index.html`;
  const html = readFileSync(join(ROOT, app, 'index.html'), 'utf8');
  let fileFindings = 0;
  for (const b of inlineBlocks(html)) {
    const linter = b.isModule ? eslintModule : eslint;
    const res = await linter.lintText(b.code, { filePath: join(ROOT, app, '_inline.js') });
    for (const r of res) {
      for (const msg of r.messages) {
        total++; fileFindings++;
        if (msg.fatal) { fatals++; if (!fatalFiles.includes(file)) fatalFiles.push(file); }
        if (msg.severity === 2) errors++; else warnings++;
        const id = msg.ruleId || (msg.fatal ? 'FATAL_PARSE_ERROR' : 'core');
        const e = (byRule[id] ||= { rule: id, count: 0, severity: msg.severity, sampleMsg: msg.message, files: new Set(), examples: [] });
        e.count++;
        e.files.add(file);
        if (e.examples.length < 5) e.examples.push(`${file}:${b.lineOffset + msg.line} — ${msg.message}`);
      }
    }
  }
  if (fileFindings) byFile[file] = fileFindings;
}

const ranked = Object.values(byRule)
  .map(e => ({ rule: e.rule, count: e.count, fileCount: e.files.size, severity: e.severity === 2 ? 'error' : 'warn', sampleMsg: e.sampleMsg, examples: e.examples }))
  .sort((a, b) => b.count - a.count);

const report = {
  generatedFrom: 'eslint-plugin-sonarjs (mirror of SonarLint "Sonar way" JS profile)',
  apps: apps.length,
  totals: { findings: total, errors, warnings, fatalParseErrors: fatals },
  fatalFiles,
  filesWithFindings: Object.keys(byFile).length,
  worstFiles: Object.entries(byFile).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([f, c]) => ({ file: f, count: c })),
  rules: ranked,
};
writeFileSync(join(HERE, 'lint-report.json'), JSON.stringify(report, null, 2));

console.log(`\n=== SonarJS reproduction — ${apps.length} apps ===`);
console.log(`Total findings: ${total}  (errors:${errors}  warnings:${warnings}  fatal-parse:${fatals})`);
console.log(`Files with >=1 finding: ${report.filesWithFindings} / ${apps.length}`);
if (fatalFiles.length) console.log(`Fatal-parse files: ${fatalFiles.join(', ')}`);
console.log(`\n${'RULE'.padEnd(34)} ${'COUNT'.padStart(6)} ${'FILES'.padStart(6)}  SEV`);
console.log('-'.repeat(60));
for (const r of ranked) console.log(`${r.rule.padEnd(34)} ${String(r.count).padStart(6)} ${String(r.fileCount).padStart(6)}  ${r.severity}`);
console.log(`\nFull detail -> tools/lint-audit/lint-report.json`);

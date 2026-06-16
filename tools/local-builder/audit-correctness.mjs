#!/usr/bin/env node
// audit-correctness.mjs — repo-wide correctness + shape audit for R1 Creations.
//
// Detects gate-INVISIBLE bug classes (eslint runs no-undef OFF, so these slip through):
//   1. bare led()/setLED-less led call with no local `led` definition  -> ReferenceError on device
//   2. raw localStorage use (must be R1.storageGet/Set per creationStorage isolation)
//   3. r1-stats-integration.js loaded but no window.R1StatsConfig set
//   4. preventDefault used together with touch* listeners (crashes WebView ~3s)
// Also records lightweight SHAPE metrics (size, handler count, scroll, screens) so later
// enrichment waves can detect "underbuilt" apps without a second pass.
//
// Usage:  node tools/local-builder/audit-correctness.mjs [--json]
// Writes tools/local-builder/audit-report.json ; prints a compact summary.

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SKIP = new Set(['node_modules', '.git', 'shared', 'tools', 'backend', 'docs',
  'clawhound', 'gallery-index', '.vscode', '.claude', 'app-template']);

// Apps that are intentional one-trick gags — never flagged as "underbuilt".
const GAG_OK = new Set(['rim-shot', 'vine-boom', 'drama-button', 'airhorn', 'sad-trombone',
  'crab-rave', 'inception-bwaaah', 'windows-xp-startup', 'big-red-button', 'tiny-violin',
  'tip-jar', 'boss-button']);

function appDirs() {
  return readdirSync(ROOT, { withFileTypes: true })
    .filter(d => d.isDirectory() && !SKIP.has(d.name) && !d.name.startsWith('.'))
    .map(d => d.name)
    .filter(name => { try { return statSync(join(ROOT, name, 'index.html')).isFile(); } catch { return false; } });
}

// strip block + line comments and string/template literals so token scans don't match prose/regex.
function stripNoise(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ')   // // comments (not protocol //)
    .replace(/`(?:\\.|[^`\\])*`/g, '``')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/"(?:\\.|[^"\\])*"/g, '""');
}

const RE = {
  ledCall:  /(?<![.\w])led\s*\(/,
  ledDef:   /(?:function\s+led\b|(?:const|let|var)\s+led\s*=|window\.led\s*=|\bled\s*=\s*(?:async\s*)?(?:function|\([^)]*\)\s*=>|color))/,
  localStorage: /(?<![.\w])localStorage\b/,
  statsScript:  /r1-stats-integration\.js/,
  statsConfig:  /R1StatsConfig/,
  preventDefault: /\.preventDefault\s*\(/,
  touchListener:  /touch(?:start|move|end)/,
  scroll:   /scroll(?:Up|Down)/,
  sideClick:/sideClick/,
  screenEl: /id\s*=\s*["']screen-/g,
  storageUse: /R1\.storage(?:Get|Set)|creationStorage/,
};

const report = { generated: 'static', total: 0, issues: {
  bareLed: [], localStorage: [], missingStatsConfig: [], touchPreventDefault: [],
}, shape: [] };

for (const slug of appDirs()) {
  const src = readFileSync(join(ROOT, slug, 'index.html'), 'utf8');
  const code = stripNoise(src);
  const kb = +(Buffer.byteLength(src) / 1024).toFixed(1);
  report.total++;

  // ledDef on RAW src: defs rarely live in strings, and large templated apps trip the noise-stripper.
  if (RE.ledCall.test(code) && !RE.ledDef.test(src)) report.issues.bareLed.push(slug);
  // Only a violation when localStorage is used WITHOUT a creationStorage / R1.storage guard
  // (the defensive `if (R1.storageSet) … else localStorage` fallback is correct, not a leak).
  if (RE.localStorage.test(code) && !RE.storageUse.test(code) && !/gateway_secret/.test(src))
    report.issues.localStorage.push(slug);
  if (RE.statsScript.test(code) && !RE.statsConfig.test(code)) report.issues.missingStatsConfig.push(slug);
  if (RE.preventDefault.test(code) && RE.touchListener.test(code)) report.issues.touchPreventDefault.push(slug);

  const screens = (src.match(RE.screenEl) || []).length;
  const handlers = ['sideClick','scrollUp','scrollDown','longPress','onPluginMessage','accelerometer','click','pointerdown']
    .filter(h => code.includes(h)).length;
  report.shape.push({
    slug, kb, screens,
    scroll: RE.scroll.test(code),
    handlers,
    hasStorage: RE.storageUse.test(code),
    gag: GAG_OK.has(slug),
    // crude "underbuilt" heuristic: small + shallow UI + few handlers + not a gag
    underbuilt: !GAG_OK.has(slug) && kb < 10 && screens <= 1 && !RE.scroll.test(code) && handlers <= 1,
  });
}

writeFileSync(join(ROOT, 'tools', 'local-builder', 'audit-report.json'), JSON.stringify(report, null, 1));

const I = report.issues;
const u = report.shape.filter(s => s.underbuilt);
console.log(`apps scanned: ${report.total}`);
console.log(`\n== CORRECTNESS ISSUES ==`);
console.log(`bare led() no def     : ${I.bareLed.length}  ${I.bareLed.join(', ')}`);
console.log(`raw localStorage      : ${I.localStorage.length}  ${I.localStorage.join(', ')}`);
console.log(`stats script no config: ${I.missingStatsConfig.length}  ${I.missingStatsConfig.join(', ')}`);
console.log(`touch+preventDefault  : ${I.touchPreventDefault.length}  ${I.touchPreventDefault.join(', ')}`);
console.log(`\n== SHAPE ==`);
console.log(`underbuilt candidates : ${u.length}`);
console.log(u.map(s => `${s.slug}(${s.kb}k)`).join(', '));
console.log(`\nreport -> tools/local-builder/audit-report.json`);

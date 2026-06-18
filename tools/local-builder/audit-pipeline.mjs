#!/usr/bin/env node
// audit-pipeline.mjs — one command that runs the full repo audit and prints a verdict.
//
//   Stage 1  correctness   tools/local-builder/audit-correctness.mjs   (bare-led / localStorage / config / touch)
//   Stage 2  eslint        tools/local-builder/scan-all.mjs            (JS syntax/correctness; 6 type=module false-positives)
//   Stage 3  ClawHound     clawhound/scanner/clawhound-scan.js <app>   (security; HIGH finding = fail) — run per app, parallel
//   Stage 4  gallery       tools/local-builder/validate-gallery.mjs    (gallery-index integrity)
//
// Usage:  node tools/local-builder/audit-pipeline.mjs
// Exit 0 if every stage is clean (ignoring the known module false-positives), else 1.

import { readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';
import os from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SKIP = new Set(['node_modules', '.git', 'shared', 'tools', 'backend', 'docs',
  'clawhound', 'gallery-index', '.vscode', '.claude', 'app-template']);
// scan-all.mjs is not <script type=module>-aware, so it reports these 6 as PARSE errors.
// verify-app.mjs confirms them CLEAN in module mode — they are known false-positives.
const MODULE_FP = new Set(['drum-machine', 'focus-mode', 'heart-sense', 'mantra-flow', 'sleep-door', 'world-clock']);

const apps = readdirSync(ROOT, { withFileTypes: true })
  .filter(d => d.isDirectory() && !SKIP.has(d.name) && !d.name.startsWith('.'))
  .map(d => d.name)
  .filter(n => { try { return statSync(join(ROOT, n, 'index.html')).isFile(); } catch { return false; } });

const run = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const line = (s = '') => console.log(s);
let ok = true;

line(`\n=== R1 AUDIT PIPELINE — ${apps.length} apps ===`);

// ── Stage 1: correctness ──────────────────────────────────────────────────
line(`\n[1/4] correctness (audit-correctness.mjs)`);
let s1 = '';
try { s1 = run('node', ['tools/local-builder/audit-correctness.mjs']); } catch (e) { s1 = (e.stdout || '') + (e.stderr || ''); }
const issueLines = s1.split('\n').filter(l => /^(bare led|raw localStorage|stats script|touch\+preventDefault)/.test(l));
const s1bad = issueLines.filter(l => !/:\s*0\s*$/.test(l));
issueLines.forEach(l => line('   ' + l.trim()));
if (s1bad.length) { ok = false; line('   -> FAIL: correctness issues present'); } else line('   -> PASS');

// ── Stage 2: eslint (all apps) ────────────────────────────────────────────
line(`\n[2/4] eslint correctness (scan-all.mjs)`);
let s2 = '';
try { s2 = run('node', ['tools/local-builder/scan-all.mjs']); } catch (e) { s2 = (e.stdout || '') + (e.stderr || ''); }
const totalLine = (s2.match(/TOTAL apps:.*$/m) || ['(no summary)'])[0];
const buggy = [...s2.matchAll(/^\s{2}(\S+)\s+\[PARSE:/gm)].map(m => m[1]);
const realBuggy = buggy.filter(b => !MODULE_FP.has(b));
line('   ' + totalLine.trim());
if (buggy.length) line(`   module false-positives (CLEAN in module mode): ${buggy.filter(b => MODULE_FP.has(b)).join(', ') || 'none'}`);
if (realBuggy.length) { ok = false; line(`   -> FAIL real syntax errors: ${realBuggy.join(', ')}`); } else line('   -> PASS (0 real syntax errors)');

// ── Stage 3: ClawHound (all apps, parallel) ───────────────────────────────
line(`\n[3/4] ClawHound security (${apps.length} apps, parallel)`);
const conc = Math.max(2, Math.min(8, os.cpus().length - 2));
const fails = [];
let idx = 0, done = 0;
const SCAN = join(ROOT, 'clawhound', 'scanner', 'clawhound-scan.js');
await new Promise((resolve) => {
  const next = () => {
    if (idx >= apps.length) { if (done === apps.length) resolve(); return; }
    const slug = apps[idx++];
    const p = spawn('node', [SCAN, slug, '--quiet'], { cwd: ROOT, stdio: 'ignore' });
    p.on('close', (code) => { if (code !== 0) fails.push(slug); if (++done === apps.length) resolve(); else next(); });
    p.on('error', () => { fails.push(slug + '(spawn-err)'); if (++done === apps.length) resolve(); else next(); });
  };
  for (let i = 0; i < conc; i++) next();
});
line(`   PASS: ${apps.length - fails.length} / ${apps.length}`);
if (fails.length) { ok = false; line(`   -> FAIL: ${fails.sort().join(', ')}`); } else line('   -> PASS (all apps)');

// ── Stage 4: gallery integrity ────────────────────────────────────────────
line(`\n[4/4] gallery integrity (validate-gallery.mjs)`);
let s4 = '', s4ok = true;
try { s4 = run('node', ['tools/local-builder/validate-gallery.mjs']); }
catch (e) { s4 = (e.stdout || '') + (e.stderr || ''); s4ok = false; }
const s4tail = s4.trim().split('\n').slice(-4).join('\n   ');
line('   ' + (s4tail || '(no output)'));
// validate-gallery exits 0 on success; only flag REAL problems (a count after "duplicate ...:"
// that isn't none/0, or an explicit error) — not the literal word "duplicate" in a clean line.
const galleryBad = !s4ok
  || /duplicate category keys:\s*(?!none\b)\S/i.test(s4)
  || /duplicate app entries:\s*(?!0\b)\d/i.test(s4)
  || /\berror\b|✗|missing/i.test(s4);
if (galleryBad) { ok = false; line('   -> FAIL'); } else line('   -> PASS');

// ── Verdict ───────────────────────────────────────────────────────────────
line(`\n=== VERDICT: ${ok ? 'ALL CLEAN ✓' : 'ISSUES FOUND ✗'} ===`);
line('(static gates only — gameplay / LED / camera / STT / QR-scannability still need a physical-R1 smoke-test)\n');
process.exit(ok ? 0 : 1);

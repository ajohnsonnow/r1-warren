#!/usr/bin/env node
// Local-LLM app builder for R1 Creations — runs on YOUR GPUs, zero API cost.
// Drives Ollama's native /api/chat (capped context so it fits one 16GB card),
// writes each app's index.html, then structurally verifies + ClawHound-scans it.
//
// Usage:
//   MODEL=devstral:24b node tools/local-builder/build-app.mjs tools/local-builder/specs.json
//   (omit the specs path to use the inline POC spec)
//
// Env: MODEL (default qwen3-coder:30b), OLLAMA (default http://localhost:11501),
//      NUM_CTX (16384), NUM_PREDICT (7000), FORCE (1 = overwrite existing dirs).

import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import http from 'node:http';
import { domLint } from './dom-lint.mjs';

const ROOT     = 'e:/VS_Studio/rabbit-r1-skillz';
const OLLAMA   = process.env.OLLAMA || 'http://localhost:11501';   // forge server pinned to GPU 0+1 (4080S + 4070Ti S)
const MODEL    = process.env.MODEL  || 'qwen3-coder:30b';
const NUM_CTX  = +(process.env.NUM_CTX || 16384);
const NUM_PRED = +(process.env.NUM_PREDICT || 7000);
const FORCE    = process.env.FORCE === '1';
const LOG      = `${ROOT}/tools/local-builder/results.jsonl`;

const reference = readFileSync(`${ROOT}/split-check/index.html`, 'utf8');
const bestPractices = readFileSync(`${ROOT}/tools/local-builder/R1-BUILD-BEST-PRACTICES.md`, 'utf8');

const SYSTEM = `You are an expert front-end engineer building single-file web apps for the Rabbit R1 device (240x282 px portrait touchscreen, a push-to-talk (PTT) side button, and a scroll wheel).

HARD RULES — follow exactly:
- Output ONE complete HTML document and NOTHING else. No prose, no markdown fences. First chars = "<!DOCTYPE html>", last = "</html>".
- Frontend-only. NO network, NO backend, NO fetch/XHR. Do NOT add any r1-backend-client.js script tag.
- Before your own <script>, include these five shared scripts VERBATIM, in this order and exact paths:
    <script src="../../shared/r1-sdk-helpers.js"></script>
    <script src="../../shared/r1-tipjar.js"></script>
    <script src="../../shared/r1-tipjar-integration.js"></script>
    <script src="../../shared/r1-stats-engine.js"></script>
    <script src="../../shared/r1-stats-integration.js"></script>
- In your app <script>, immediately after "use strict"; set: window.R1StatsConfig = { appName: '<Title>', appIcon: '<emoji>' };
- Persist state ONLY with await R1.storageGet(key) / await R1.storageSet(key, value) — NEVER localStorage.
- Do NOT build a custom tip-jar or stats UI; the shared modules auto-wire the PTT long-hold.
- Dark theme, fits 240x282, PTT + scroll-wheel, use speak(text) for audio. Bundle ALL data locally.

${bestPractices}

Match the structure, sizing, and idioms of this reference app:

<<<REFERENCE_APP_START
${reference}
REFERENCE_APP_END>>>`;

let SPECS = [
  { slug: 'resistor-decoder', title: 'Resistor Decoder', icon: '🎛️',
    brief: '4-band resistor color-code decoder. Scroll to pick each band; show resistance (Ω/kΩ/MΩ) + tolerance. Speak the result.' },
];
const specPath = process.argv[2];
if (specPath) SPECS = JSON.parse(readFileSync(specPath, 'utf8'));

function postChat(messages) {
  const payload = JSON.stringify({
    model: MODEL, messages, stream: false, keep_alive: '30m',
    options: { num_ctx: NUM_CTX, num_predict: NUM_PRED, temperature: 0.3 },
  });
  const u = new URL('/api/chat', OLLAMA);
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: u.hostname, port: u.port, path: u.pathname, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
    }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        try { resolve(JSON.parse(data).message?.content || ''); }
        catch (e) { reject(new Error('bad json: ' + data.slice(0, 200))); }
      });
    });
    req.setTimeout(900000, () => req.destroy(new Error('socket timeout')));
    req.on('error', reject);
    req.write(payload); req.end();
  });
}

function extractHtml(raw) {
  let s = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```[a-zA-Z]*\n?/g, '').replace(/```/g, '');
  const a = s.indexOf('<!DOCTYPE'); const b = s.lastIndexOf('</html>');
  return (a >= 0 && b >= 0) ? s.slice(a, b + 7) : null;
}

// Static JS-correctness gate. The structural + ClawHound checks never execute the
// app's JS, so they miss runtime bugs (e.g. reassigning a const). eslint with a
// correctness-only flat config catches that class without false-positiving on globals.
function lintJs(html) {
  const blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)];
  if (!blocks.length) return { lintOk: false, lint: 'no-inline-script' };
  const isModule = blocks.some((b) => /\btype\s*=\s*["']module["']/i.test(b[1]));
  const cfg = isModule ? 'eslint.module.config.mjs' : 'eslint.config.mjs';
  const tmp = `${ROOT}/tools/local-builder/.appcheck.js`;
  writeFileSync(tmp, blocks.map((b) => b[2]).join('\n;\n'));
  let out = '';
  try {
    out = execSync(`npx --no-install eslint -c ${cfg} --format json ".appcheck.js"`,
      { cwd: `${ROOT}/tools/local-builder`, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (e) { out = e.stdout || ''; }
  try {
    const rep = JSON.parse(out);
    const errs = rep.reduce((n, fl) => n + fl.errorCount, 0);
    const ids = rep.flatMap((fl) => fl.messages.filter((m) => m.severity === 2).map((m) => `${m.ruleId}:${m.line}`));
    return { lintOk: errs === 0, lint: errs === 0 ? 'clean' : ids.slice(0, 5).join(' ') };
  } catch { return { lintOk: false, lint: 'eslint-infra-fail' }; }
}

function verify(slug) {
  const f = `${ROOT}/${slug}/index.html`;
  const t = readFileSync(f, 'utf8');
  const c = {
    localStorage: (t.match(/localStorage/g) || []).length,
    midnight: (t.match(/midnight|r1-backend-client|r1-midnight/gi) || []).length,
    statsConfig: (t.match(/window\.R1StatsConfig/g) || []).length,
    shared: (t.match(/\.\.\/\.\.\/shared\//g) || []).length,
  };
  let verdict = 'ERR';
  try {
    const out = execSync(`node "${ROOT}/clawhound/scanner/clawhound-scan.js" "${f}"`, { encoding: 'utf8' });
    verdict = (out.replace(/\x1b\[[0-9;]*m/g, '').match(/verdict:\s*(\w+)/) || [])[1] || 'ERR';
  } catch { verdict = 'SCAN_ERR'; }
  const l = lintJs(t);
  const dom = domLint(t);
  const ok = c.localStorage === 0 && c.midnight === 0 && c.statsConfig >= 1 && c.shared === 5 && verdict === 'PASS' && l.lintOk && dom.length === 0;
  return { ok, verdict, lint: l.lint, dom: dom.length ? `${dom[0].rule}:L${dom[0].line}` : 'clean', ...c };
}

async function buildOne(spec) {
  if (!FORCE && existsSync(`${ROOT}/${spec.slug}/index.html`)) return { slug: spec.slug, status: 'skip-exists' };
  const userMsg = `Build "${spec.title}" (directory slug: ${spec.slug}, appIcon: ${spec.icon}).\n${spec.brief}`;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const t0 = Date.now();
    let content;
    try { content = await postChat([{ role: 'system', content: SYSTEM }, { role: 'user', content: userMsg }]); }
    catch (e) { if (attempt === 2) return { slug: spec.slug, status: 'req-fail: ' + e.message }; continue; }
    const secs = ((Date.now() - t0) / 1000).toFixed(0);
    const html = extractHtml(content);
    if (!html) { if (attempt === 2) return { slug: spec.slug, status: `no-html ${secs}s` }; continue; }
    if (!existsSync(`${ROOT}/${spec.slug}`)) mkdirSync(`${ROOT}/${spec.slug}`, { recursive: true });
    writeFileSync(`${ROOT}/${spec.slug}/index.html`, html);
    const v = verify(spec.slug);
    if (v.ok || attempt === 2) return { slug: spec.slug, status: `${secs}s ${html.length}b`, ...v };
    // failed verify on attempt 1 -> loop retries once (low temp keeps output close; usually self-corrects)
  }
}

for (const spec of SPECS) {
  let r;
  try { r = await buildOne(spec); } catch (e) { r = { slug: spec.slug, status: 'exc: ' + e.message }; }
  const line = JSON.stringify({ ts: new Date().toISOString(), model: MODEL, ...r });
  appendFileSync(LOG, line + '\n');
  console.log(line);
}
console.log('DONE');

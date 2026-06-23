#!/usr/bin/env node
/**
 * ClawHound test suite
 * Run: node tests/run-tests.js
 */
"use strict";

const { execSync } = require("child_process");
const path = require("path");

const SCANNER = path.join(__dirname, "../scanner/clawhound-scan.js");
const FIXTURES = path.join(__dirname, "fixtures");

const CASES = [
  { dir: "clean",                          expectedVerdict: "PASS",   desc: "clean skill — no findings" },
  { dir: "clickfix",                       expectedVerdict: "BLOCK",  desc: "ClickFix social engineering + curl|bash + brand impersonation" },
  { dir: "crypto-stealer",                 expectedVerdict: "BLOCK",  desc: "crypto wallet key + SSH credential exfiltration" },
  { dir: "curl-bash",                      expectedVerdict: "BLOCK",  desc: "curl pipe to bash (classic dropper)" },
  { dir: "amos",                           expectedVerdict: "BLOCK",  desc: "AMOS osascript + keychain dump" },
  { dir: "c2",                             expectedVerdict: "WARN",   desc: "C2 WebSocket + eval() dynamic exec" },
  { dir: "exe-004-dynamic-url-eval.md",    expectedVerdict: "BLOCK",  desc: "EXE-004: variable URL fetch-then-eval dropper" },
  { dir: "exf-001-fetch-exfil-localstorage.md", expectedVerdict: "WARN", desc: "EXF-001: fetch POST exfiltrating localStorage to external host" },
  { dir: "exe-005-atob-eval.md",           expectedVerdict: "BLOCK",  desc: "EXE-005: eval(atob(...)) base64 decode-then-eval dropper" },
];

let passed = 0, failed = 0;

console.log("\n🐾 ClawHound — Test Suite\n" + "─".repeat(60));

for (const tc of CASES) {
  const skillPath = path.join(FIXTURES, tc.dir);
  let raw = "";
  try {
    raw = execSync(`node "${SCANNER}" "${skillPath}" --json --quiet`, { encoding: "utf8", stdio: ["pipe","pipe","pipe"] });
  } catch (err) { raw = err.stdout ?? ""; }

  let result;
  try { result = JSON.parse(raw); } catch (_) { result = { verdict: "PARSE_ERROR" }; }

  const ok = result.verdict === tc.expectedVerdict;
  if (ok) { passed++; console.log(`  ✓  ${tc.dir.padEnd(20)} ${result.verdict.padEnd(8)} — ${tc.desc}`); }
  else     { failed++; console.log(`  ✗  ${tc.dir.padEnd(20)} got ${result.verdict} expected ${tc.expectedVerdict} — ${tc.desc}`); }
}

console.log("\n" + "─".repeat(60));
console.log(`  ${passed} passed  ${failed} failed  ${CASES.length} total\n`);
if (failed > 0) process.exit(1);

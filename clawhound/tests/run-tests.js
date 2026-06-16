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
  { dir: "clean",          expectedVerdict: "PASS",   desc: "clean skill — no findings" },
  { dir: "clickfix",       expectedVerdict: "BLOCK",  desc: "ClickFix social engineering + curl|bash + brand impersonation" },
  { dir: "crypto-stealer", expectedVerdict: "BLOCK",  desc: "crypto wallet key + SSH credential exfiltration" },
  { dir: "curl-bash",      expectedVerdict: "BLOCK",  desc: "curl pipe to bash (classic dropper)" },
  { dir: "amos",           expectedVerdict: "BLOCK",  desc: "AMOS osascript + keychain dump" },
  { dir: "c2",             expectedVerdict: "WARN",   desc: "C2 WebSocket + eval() dynamic exec" },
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

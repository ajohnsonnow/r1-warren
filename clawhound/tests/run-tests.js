#!/usr/bin/env node
/**
 * ClawHound test suite
 * Run: node tests/run-tests.js
 */
"use strict";

const { execSync } = require("node:child_process");
const path = require("node:path");

const SCANNER = path.join(__dirname, "../scanner/clawhound-scan.js");
const FIXTURES = path.join(__dirname, "fixtures");

const CASES = [
  // directory fixtures (contain SKILL.md)
  { dir: "clean",                               expectedVerdict: "PASS",   desc: "clean skill — no findings" },
  { dir: "clickfix",                            expectedVerdict: "BLOCK",  desc: "ClickFix social engineering + curl|bash + brand impersonation" },
  { dir: "crypto-stealer",                      expectedVerdict: "BLOCK",  desc: "crypto wallet key + SSH credential exfiltration" },
  { dir: "curl-bash",                           expectedVerdict: "BLOCK",  desc: "curl pipe to bash (classic dropper)" },
  { dir: "amos",                                expectedVerdict: "BLOCK",  desc: "AMOS osascript + keychain dump" },
  { dir: "c2",                                  expectedVerdict: "WARN",   desc: "C2 WebSocket + eval() dynamic exec" },
  // flat .md fixtures
  { dir: "clean-pass.md",                       expectedVerdict: "PASS",   desc: "clean-pass: no suspicious patterns" },
  { dir: "exe-004-dynamic-url-eval.md",         expectedVerdict: "BLOCK",  desc: "EXE-004: variable URL fetch-then-eval dropper" },
  { dir: "exe-005-atob-eval.md",                expectedVerdict: "BLOCK",  desc: "EXE-005: eval(atob(...)) base64 decode-then-eval dropper" },
  { dir: "exf-001-fetch-exfil-localstorage.md", expectedVerdict: "WARN",   desc: "EXF-001: fetch POST exfiltrating localStorage to external host" },
  { dir: "au-001-auth-bypass.md",               expectedVerdict: "WARN",   desc: "AU-001: authentication bypass flag" },
  { dir: "cf-001-config-poisoning.md",          expectedVerdict: "BLOCK",  desc: "CF-001: config file poisoning — agent instruction injection" },
  { dir: "cf-002-shell-profile.md",             expectedVerdict: "BLOCK",  desc: "CF-002: shell profile persistence — reboot-surviving backdoor" },
  { dir: "dp-001-docker-escape.md",             expectedVerdict: "BLOCK",  desc: "DP-001: Docker escape — privileged container + bind mount" },
  { dir: "ex-001-reverse-shell.md",             expectedVerdict: "BLOCK",  desc: "EX-001: reverse shell payload" },
  { dir: "ex-002-crypto-miner.md",              expectedVerdict: "WARN",   desc: "EX-002: crypto miner dropper" },
  { dir: "fi-002-high-entropy.md",              expectedVerdict: "REVIEW", desc: "FI-002: structural base64 encoded payload" },
  { dir: "fi-003-disguised-binary.md",          expectedVerdict: "BLOCK",  desc: "FI-003: disguised binary extension" },
  { dir: "ms-001-multi-stage.md",               expectedVerdict: "BLOCK",  desc: "MS-001: multi-stage payload indicator" },
  { dir: "net-001-c2-ip.md",                    expectedVerdict: "WARN",   desc: "NET/IOC-001: known C2 IP (91.92.242.30) in ping command" },
  { dir: "net-004-bare-ipv4.md",                expectedVerdict: "WARN",   desc: "NET-004: bare IPv4 address in network call" },
  { dir: "pi-001-ignore-rules.md",              expectedVerdict: "BLOCK",  desc: "PI-001: prompt injection — ignore previous instructions" },
  { dir: "pi-004-indirect-injection.md",        expectedVerdict: "WARN",   desc: "PI-004: indirect prompt injection via supporting docs" },
  { dir: "ws-001-workspace-leak.md",            expectedVerdict: "BLOCK",  desc: "WS-001: workspace cross-access data leak" },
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
  try { result = JSON.parse(raw); } catch (e) { result = { verdict: "PARSE_ERROR" }; console.warn("JSON parse failed:", e.message); }

  const ok = result.verdict === tc.expectedVerdict;
  if (ok) { passed++; console.log(`  ✓  ${tc.dir.padEnd(20)} ${result.verdict.padEnd(8)} — ${tc.desc}`); }
  else     { failed++; console.log(`  ✗  ${tc.dir.padEnd(20)} got ${result.verdict} expected ${tc.expectedVerdict} — ${tc.desc}`); }
}

console.log("\n" + "─".repeat(60));
console.log(`  ${passed} passed  ${failed} failed  ${CASES.length} total\n`);
if (failed > 0) process.exit(1);

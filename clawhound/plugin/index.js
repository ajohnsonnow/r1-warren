/**
 * ClawHound OpenClaw Plugin
 * Registers a `before_install` hook using the official OpenClaw Plugin SDK
 * so that every skill install (from ClawHub UI, CLI, or API) is scanned
 * before the skill is activated.
 *
 * Install:
 *   openclaw plugins install E:\VS_Studio\rabbit-r1-skillz\clawhound\plugin\
 *
 * Requires OpenClaw >= 2026.1.29
 */

import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { execFileSync } from "child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { homedir } from "os";

const SCANNER_PATH  = process.env.CLAWHOUND_SCANNER ?? join(homedir(), ".clawhound", "clawhound-scan.js");
const STATUS_FILE   = join(homedir(), ".clawhound", "r1_status.json");
const LOG_FILE      = join(homedir(), ".clawhound", "plugin.log");
const BLOCK_ON_WARN = (process.env.CLAWHOUND_BLOCK_ON_WARN ?? "0") === "1";
const MAX_SCAN_MS   = 15_000;

function log(msg) {
  try {
    mkdirSync(dirname(LOG_FILE), { recursive: true });
    writeFileSync(LOG_FILE, `[${new Date().toISOString()}] ${msg}\n`, { flag: "a" });
  } catch (_) {}
}

function updateR1Status(entry) {
  try {
    mkdirSync(dirname(STATUS_FILE), { recursive: true });
    let data = { history: [], lastScan: null, lastVerdict: null };
    if (existsSync(STATUS_FILE)) {
      try { data = JSON.parse(readFileSync(STATUS_FILE, "utf8")); } catch (_) {}
    }
    // Scanner writes `history`; normalise legacy `scans` key on first read
    if (!data.history && data.scans) { data.history = data.scans; delete data.scans; }
    data.history     = [entry, ...(data.history ?? [])].slice(0, 50);
    data.lastScan    = entry.ts;
    data.lastVerdict = entry.verdict;
    writeFileSync(STATUS_FILE, JSON.stringify(data, null, 2));
  } catch (err) { log(`R1 status update failed: ${err.message}`); }
}

function runScanner(skillPath) {
  if (!existsSync(SCANNER_PATH)) {
    log(`Scanner not found at ${SCANNER_PATH} — failing closed`);
    return { verdict: "ERROR", findings: [], error: "Scanner not found: " + SCANNER_PATH };
  }
  try {
    const output = execFileSync("node", [SCANNER_PATH, "--dir", skillPath, "--json", "--quiet"], { timeout: MAX_SCAN_MS, encoding: "utf8" });
    const result = JSON.parse(output);
    return { verdict: result.verdict ?? "ERROR", findings: result.findings ?? [], meta: result.meta ?? {} };
  } catch (err) {
    const stdout = err.stdout ?? "";
    try {
      const result = JSON.parse(stdout);
      return { verdict: result.verdict ?? "ERROR", findings: result.findings ?? [], meta: result.meta ?? {} };
    } catch (_) {
      log(`Scanner error: ${err.message}`);
      return { verdict: "ERROR", findings: [], error: err.message };
    }
  }
}

export default definePluginEntry({
  id:   "clawhound",
  name: "ClawHound — Skill Security Scanner",

  register(api) {

    api.on("before_install", async (event) => {
      const { installPath, slug, source } = event;
      if (event.installType !== "skill" && event.installType !== "clawhub_skill") return;

      log(`Scanning: ${slug ?? installPath} (source: ${source ?? "unknown"})`);
      const result = runScanner(installPath ?? "");
      const { verdict, findings, meta } = result;

      updateR1Status({
        ts:       new Date().toISOString(),
        skill:    slug ?? meta?.name ?? "unknown",
        source:   source ?? "unknown",
        verdict,
        findings: findings.length,
        critical: findings.filter(f => f.severity === "CRITICAL").length,
        high:     findings.filter(f => f.severity === "HIGH").length,
      });

      log(`Result: slug=${slug} verdict=${verdict} findings=${findings.length}`);

      if (verdict === "ERROR" || verdict === "SKIP") {
        log(`Scanner returned ${verdict} — blocking install as fail-closed policy`);
        return {
          requireApproval: {
            title:           "ClawHound: Scanner Error",
            description:     `The ClawHound scanner encountered an error and could not complete the scan.\n\nInstall with unverified skill?`,
            severity:        "warning",
            timeoutMs:       120_000,
            timeoutBehavior: "deny",
          },
        };
      }

      if (verdict === "BLOCK") {
        const criticals = findings.filter(f => f.severity === "CRITICAL");
        return {
          block:       true,
          blockReason: `ClawHound BLOCKED — CRITICAL patterns detected:\n${criticals.slice(0,3).map(f => `• ${f.id}: ${f.name}`).join("\n")}\n\nRun: node ${SCANNER_PATH} <skill-path> for full report.`,
        };
      }

      if (verdict === "WARN" && BLOCK_ON_WARN) {
        return {
          block:       true,
          blockReason: `ClawHound BLOCKED — HIGH severity findings (CLAWHOUND_BLOCK_ON_WARN=1):\n${findings.filter(f=>f.severity==="HIGH").slice(0,3).map(f=>`• ${f.id}: ${f.name}`).join("\n")}`,
        };
      }

      if (verdict === "WARN") {
        return {
          requireApproval: {
            title:           "ClawHound: HIGH severity findings",
            description:     `${findings.filter(f=>f.severity==="HIGH").length} HIGH finding(s) detected.\n${findings.filter(f=>f.severity==="HIGH").slice(0,2).map(f=>`• ${f.id}: ${f.name}`).join("\n")}\n\nInstall anyway?`,
            severity:        "warning",
            timeoutMs:       120_000,
            timeoutBehavior: "deny",
            onResolution(decision) {
              log(`User decision for ${slug}: ${decision}`);
              updateR1Status({ ts: new Date().toISOString(), skill: slug ?? "unknown", verdict: decision.startsWith("allow") ? "WARN_APPROVED" : "WARN_DENIED", findings: findings.length });
            },
          },
        };
      }

      return; // PASS / REVIEW — proceed
    }, { priority: 100 });

    api.on("gateway_start", async () => {
      const ok = existsSync(SCANNER_PATH);
      log(`ClawHound started. Scanner: ${ok ? "found" : "MISSING at " + SCANNER_PATH}`);
      updateR1Status({ ts: new Date().toISOString(), skill: "_system", verdict: ok ? "READY" : "SCANNER_MISSING", findings: 0, pluginVersion: "1.0.0" });
    });
  },
});

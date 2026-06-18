/* Single entry point for the automated audit. Runs the operability tier across all apps,
 * writes the consolidated report, and FEEDS THE LIVING KB (docs/EMULATOR-LESSONS-LEARNED.md):
 * it records the latest run and flags any UNDOCUMENTED error signatures so they get promoted to
 * a numbered lesson-class — so we never debug the same class twice.
 *
 *   node audit.mjs                 # audit all apps
 *   node audit.mjs snake           # filter by slug substring */

import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { runOperability, writeReports } from "./operability.mjs";
import { HERE } from "./harness.mjs";

const KB = join(HERE, "..", "..", "docs", "EMULATOR-LESSONS-LEARNED.md");

// known bug classes (keep in sync with the lesson-classes documented in the KB)
function classify(msg) {
  if (/has already been declared/i.test(msg)) return "global-redeclaration (Class 1)";
  if (/Cannot read properties of null/i.test(msg)) return "null-element (Class 2/3)";
  if (/Cannot read properties of undefined/i.test(msg)) return "undefined-property";
  if (/\bis not defined\b/i.test(msg)) return "reference-error";
  if (/is not a function/i.test(msg)) return "not-a-function";
  if (/SyntaxError|Unexpected (token|identifier|end|string)/i.test(msg)) return "syntax-error (Class 4?)";
  if (/Failed to (fetch|load)|net::|ERR_/i.test(msg)) return "network/asset";
  return "OTHER (undocumented)";
}

const filter = process.argv.slice(2).find(a => !a.startsWith("--")) || null;
const results = await runOperability({ filter });
const summary = writeReports(results);

const classes = {};
const undoc = new Set();
for (const r of results) for (const e of (r.errors || [])) {
  const c = classify(e.message);
  (classes[c] ||= new Set()).add(r.slug);
  if (c.startsWith("OTHER")) undoc.add(e.message.replace(/\s+/g, " ").slice(0, 130));
}
const contrastApps = results.filter(r => r.contrastFails > 0).length;
const fidelityApps = results.filter(r => r.fidelity && r.fidelity.length).length;
const keyboardOnly = results.filter(r => r.inputs.includes("keydown") && !r.inputs.some(i => /side|scroll|pointer|touch/.test(i))).map(r => r.slug);

writeFileSync(join(HERE, "audit-report.json"), JSON.stringify({
  summary,
  classes: Object.fromEntries(Object.entries(classes).map(([k, v]) => [k, [...v]])),
  contrastApps, fidelityApps, keyboardOnly,
  undocumented: [...undoc], results,
}, null, 2));

if (existsSync(KB)) {
  let kb = readFileSync(KB, "utf8");
  const L = [];
  L.push("<!-- SWEEP_RESULTS -->", "");
  L.push(`### Latest audit — ${filter ? `filter "${filter}"` : "all apps"}`, "");
  L.push(`${summary.total} apps · **${summary.ok} OK · ${summary.warn} WARN · ${summary.blank} BLANK · ${summary.fatal} FATAL**. Per-app detail: \`tools/r1-emulator/operability-report.md\`.`, "");
  L.push(`- error classes: ${Object.entries(classes).map(([k, v]) => `${k} ×${v.size}`).join(", ") || "none"}`);
  L.push(`- low-contrast apps: ${contrastApps} · fidelity-warning apps: ${fidelityApps} · keyboard-only (on-device-inoperable): ${keyboardOnly.length}`);
  if (undoc.size) {
    L.push("", "**⚠ UNDOCUMENTED findings — promote each to a numbered Class above so we never hit it twice:**");
    for (const u of [...undoc].slice(0, 20)) L.push(`- ${u}`);
  }
  L.push("");
  kb = kb.replace(/<!-- SWEEP_RESULTS -->[\s\S]*$/, L.join("\n"));
  writeFileSync(KB, kb);
}

console.log(`\naudit complete → audit-report.json + operability-report.md + KB updated`);
console.log(`OK ${summary.ok} · WARN ${summary.warn} · BLANK ${summary.blank} · FATAL ${summary.fatal}` + (undoc.size ? ` · ⚠ ${undoc.size} undocumented signatures` : ""));
if (process.argv[1] && import.meta.url !== pathToFileURL(process.argv[1]).href) { /* importable */ }

/* Phase C — synthesis. Reads join.json + verdicts/*.json, computes the combined production grade
 * deterministically, and writes the scorecard + 5 markdown deliverables.
 *   node audit-2026-06-29/synthesize.mjs
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const VDIR = join(HERE, "verdicts");
const rows = JSON.parse(readFileSync(join(HERE, "join.json"), "utf8"));
const slugs = Object.keys(rows).sort();

const verdicts = {};
const parseFail = [];
if (existsSync(VDIR)) {
  for (const f of readdirSync(VDIR).filter(f => f.endsWith(".json"))) {
    const slug = f.replace(/\.json$/, "");
    try { verdicts[slug] = JSON.parse(readFileSync(join(VDIR, f), "utf8")); }
    catch (e) { parseFail.push(slug); }
  }
}

// live LLM round-trip evidence (Phase A6), optional
let llmLive = {};
const llmPath = join(HERE, "llm-live-report.json");
if (existsSync(llmPath)) { try { for (const r of JSON.parse(readFileSync(llmPath, "utf8")).results) llmLive[r.slug] = r; } catch (_) {} }

const VALID_INFRA = new Set(["STANDALONE", "NEEDS_OPENCLAW", "NEEDS_GATEWAY", "NEEDS_BACKEND"]);
const VALID_FV = new Set(["WORKS", "PARTIAL", "BROKEN", "UNTESTABLE_IN_EMU"]);

function productionGrade(emuTier, fv, infra) {
  if (emuTier === "FATAL" || emuTier === "BLANK") return "DEAD";
  if (fv === "BROKEN" || fv === "PARTIAL") return "FIX";
  if (infra && infra !== "STANDALONE") return "SHIP-INFRA";
  if (fv === "UNTESTABLE_IN_EMU") return "DEVICE-ONLY";
  if (fv === "WORKS") return "SHIP";
  return "REVIEW";
}

const out = [];
const ungraded = [];
for (const slug of slugs) {
  const r = rows[slug];
  const v = verdicts[slug];
  const emuTier = r.emu?.grade || "UNKNOWN";
  if (!v) { ungraded.push(slug); }
  const fv = v && VALID_FV.has(v.functional_verdict) ? v.functional_verdict : null;
  const infra = v && VALID_INFRA.has(v.infra_status) ? v.infra_status : r.static.infra;
  const grade = v ? productionGrade(emuTier, fv, infra) : "UNGRADED";
  out.push({
    slug, category: r.category, title: r.title, featured: r.featured,
    emu_tier: emuTier, functional_verdict: fv, infra_status: infra,
    production_grade: grade,
    confidence: v?.confidence ?? null, graded_by: v?.graded_by || null, escalate: v?.escalate || false,
    dead_inputs_real: v?.dead_inputs_real || [], dead_inputs_falsepos: v?.dead_inputs_falsepos || [],
    real_contrast_issue: v?.real_contrast_issue || false, auto_fixable: v?.auto_fixable || false,
    remediation_severity: v?.remediation_severity || "none", remediation_summary: v?.remediation_summary || "",
    device_only_caveats: v?.device_only_caveats || [],
    standalone_fallback_present: v?.standalone_fallback_present ?? null,
    core_function_evidence: v?.core_function_evidence || "",
    note: v?.note || "",
    llm_live: llmLive[slug]?.llm_called ? (llmLive[slug].got_response ? "confirmed+response" : "confirmed") : (r.static.calls_llm ? "inconclusive" : null),
    static: r.static,
  });
}

const tally = (key) => out.reduce((m, a) => (m[a[key]] = (m[a[key]] || 0) + 1, m), {});
const gradeCounts = tally("production_grade");
const emuCounts = tally("emu_tier");
const total = out.length;
const graded = total - ungraded.length;

// value-add metric: how many WARN dead-input flags were reclassified as false positives
const fpReclass = out.reduce((n, a) => n + a.dead_inputs_falsepos.length, 0);
const realDead = out.reduce((n, a) => n + a.dead_inputs_real.length, 0);

writeFileSync(join(HERE, "audit-scorecard.json"), JSON.stringify({
  generated: "2026-06-29", total, graded, ungraded: ungraded.length,
  grade_counts: gradeCounts, emu_counts: emuCounts,
  dead_input_false_positives: fpReclass, dead_input_real: realDead,
  parse_failures: parseFail, ungraded_slugs: ungraded, apps: out,
}, null, 2));

// ---------- markdown helpers ----------
const pct = (n) => ((100 * n) / total).toFixed(1) + "%";
const order = ["SHIP", "SHIP-INFRA", "DEVICE-ONLY", "FIX", "DEAD", "REVIEW", "UNGRADED"];
const byGrade = {}; for (const a of out) (byGrade[a.production_grade] ||= []).push(a);

// 1) AUDIT-SCORECARD.md
let sc = `# Warren Production-Readiness Scorecard — 2026-06-29\n\n`;
sc += `**${total} apps** · graded ${graded} · ungraded ${ungraded.length}\n\n`;
sc += `| Grade | Count | Share |\n|---|--:|--:|\n`;
for (const g of order) if (byGrade[g]) sc += `| ${g} | ${byGrade[g].length} | ${pct(byGrade[g].length)} |\n`;
sc += `\n_Combined grade = f(emulator tier, functional verdict, infra status). Only SHIP is public-ready with no extra infra._\n\n`;
for (const g of order) {
  const list = byGrade[g]; if (!list) continue;
  sc += `## ${g} — ${list.length}\n\n`;
  sc += `| slug | category | emu | functional | infra | conf | by | note |\n|---|---|---|---|---|--:|---|---|\n`;
  for (const a of list.sort((x, y) => x.slug.localeCompare(y.slug))) {
    sc += `| \`${a.slug}\` | ${a.category} | ${a.emu_tier} | ${a.functional_verdict || "-"} | ${a.infra_status} | ${a.confidence ?? "-"} | ${a.graded_by || "-"} | ${(a.note || a.remediation_summary || "").replace(/\|/g, "/").slice(0, 80)} |\n`;
  }
  sc += `\n`;
}
writeFileSync(join(HERE, "AUDIT-SCORECARD.md"), sc);

// 2) CATEGORY-ROLLUP.md
const cats = [...new Set(out.map(a => a.category))].sort();
let cr = `# Category Rollup — 2026-06-29\n\n| category | total | SHIP | SHIP-INFRA | DEVICE-ONLY | FIX | DEAD | UNGRADED |\n|---|--:|--:|--:|--:|--:|--:|--:|\n`;
for (const c of cats) {
  const ca = out.filter(a => a.category === c);
  const cc = (g) => ca.filter(a => a.production_grade === g).length;
  cr += `| ${c} | ${ca.length} | ${cc("SHIP")} | ${cc("SHIP-INFRA")} | ${cc("DEVICE-ONLY")} | ${cc("FIX")} | ${cc("DEAD")} | ${cc("UNGRADED") + cc("REVIEW")} |\n`;
}
writeFileSync(join(HERE, "CATEGORY-ROLLUP.md"), cr);

// 3) PRODUCTION-GO-NOGO.md
const c = (g) => (byGrade[g]?.length || 0);
let gn = `# Production Go / No-Go — 2026-06-29\n\n`;
gn += `Audited **${total}** Creations end-to-end (emulator operability + per-app functional grading). Graded ${graded}${ungraded.length ? `, ${ungraded.length} still ungraded` : ""}.\n\n`;
gn += `## Headline\n\n`;
gn += `- **SHIP (public-ready, no extra infra): ${c("SHIP")} (${pct(c("SHIP"))})**\n`;
gn += `- SHIP-INFRA (code-complete, needs the unshipped backend): ${c("SHIP-INFRA")} (${pct(c("SHIP-INFRA"))})\n`;
gn += `- DEVICE-ONLY (works, but value is AI/sensor output verifiable only on hardware): ${c("DEVICE-ONLY")} (${pct(c("DEVICE-ONLY"))})\n`;
gn += `- FIX (real defect — see backlog): ${c("FIX")} (${pct(c("FIX"))})\n`;
gn += `- DEAD (does not boot/render): ${c("DEAD")} (${pct(c("DEAD"))})\n`;
if (c("REVIEW") || ungraded.length) gn += `- REVIEW/UNGRADED: ${c("REVIEW") + ungraded.length}\n`;
gn += `\n## What "ready for production" means here\n\n`;
gn += `Only **SHIP** apps are ready for a public user with no additional infrastructure. **SHIP-INFRA** apps are code-complete but silently fail until the OpenClaw/gateway backend ships (the emulator mocks those bridges, so they look fine here). **DEVICE-ONLY** apps need a physical-device smoke test because their core output (LLM answer, transcription, camera, sensor) cannot be verified in the emulator. **FIX** and **DEAD** are not shippable as-is.\n\n`;
const llmConfirmed = Object.values(llmLive).filter(r => r.llm_called).length;
const llmResp = Object.values(llmLive).filter(r => r.got_response).length;
gn += `## Audit value-add\n\n- Coverage: ${total}/${total} apps (previous report covered 670).\n- Emulator "dead input" flags reclassified as false positives: **${fpReclass}** (genuinely dead: ${realDead}).\n- Auto-fixable defects identified: ${out.filter(a => a.auto_fixable).length}.\n- Live LLM round-trip confirmed against a real local model on **${llmConfirmed}** apps (response rendered: ${llmResp}); other LLM apps inconclusive via the generic trigger — wiring graded per-app in Phase B; answer quality is device-only.\n`;
writeFileSync(join(HERE, "PRODUCTION-GO-NOGO.md"), gn);

// 4) REMEDIATION-BACKLOG.md
const sevRank = { critical: 0, high: 1, medium: 2, low: 3, none: 4 };
const fixers = out.filter(a => a.production_grade === "FIX" || a.production_grade === "DEAD")
  .sort((x, y) => (sevRank[x.remediation_severity] - sevRank[y.remediation_severity]) || x.slug.localeCompare(y.slug));
let bk = `# Remediation Backlog — 2026-06-29\n\n${fixers.length} apps need fixes (FIX + DEAD). Sorted by severity.\n\n`;
bk += `| slug | grade | sev | auto-fix | summary | evidence |\n|---|---|---|:-:|---|---|\n`;
for (const a of fixers) {
  bk += `| \`${a.slug}\` | ${a.production_grade} | ${a.remediation_severity} | ${a.auto_fixable ? "Y" : ""} | ${(a.remediation_summary || a.note).replace(/\|/g, "/").slice(0, 90)} | ${(a.core_function_evidence || "").replace(/\|/g, "/").slice(0, 60)} |\n`;
}
writeFileSync(join(HERE, "REMEDIATION-BACKLOG.md"), bk);

// 5) DEVICE-SMOKE-TEST-CHECKLIST.md
const dev = out.filter(a => a.production_grade === "DEVICE-ONLY" || a.device_only_caveats.length);
let dv = `# Device Smoke-Test Checklist — 2026-06-29\n\n`;
dv += `These claims CANNOT be verified in the emulator and require a physical R1. Confirm each on-device before shipping.\n\n`;
dv += `## DEVICE-ONLY apps (${out.filter(a => a.production_grade === "DEVICE-ONLY").length}) + any app with device caveats (${dev.length} total)\n\n`;
dv += `| slug | category | grade | device-only caveats |\n|---|---|---|---|\n`;
for (const a of dev.sort((x, y) => x.slug.localeCompare(y.slug))) {
  dv += `| \`${a.slug}\` | ${a.category} | ${a.production_grade} | ${(a.device_only_caveats.join("; ") || "-").replace(/\|/g, "/").slice(0, 110)} |\n`;
}
dv += `\n## Plus: spot-check a sample of SHIP apps on-device (layout, controls, exit).\n`;
writeFileSync(join(HERE, "DEVICE-SMOKE-TEST-CHECKLIST.md"), dv);

console.log(`Synthesis done. total ${total}, graded ${graded}, ungraded ${ungraded.length}, parseFail ${parseFail.length}`);
console.log("Grades:", JSON.stringify(gradeCounts));
console.log(`dead-input false-positives reclassified: ${fpReclass} (real dead: ${realDead})`);
if (ungraded.length) console.log("Ungraded (first 15):", ungraded.slice(0, 15).join(", "));

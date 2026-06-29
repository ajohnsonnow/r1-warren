/* Phase A8 — join static signals (app-index.json) with emulator signals (operability-report.json),
 * compute the coverage ledger, and assign each app a grader tier via the routing heuristic.
 *   node audit-2026-06-29/join.mjs
 * Outputs: join.json, coverage-ledger.json, routing.json
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const EMU = join(HERE, "..");

const idx = JSON.parse(readFileSync(join(HERE, "app-index.json"), "utf8"));
const opPath = join(EMU, "operability-report.json");
if (!existsSync(opPath)) { console.error("operability-report.json not found — run operability first."); process.exit(1); }
const op = JSON.parse(readFileSync(opPath, "utf8"));

const emuBySlug = {};
for (const r of op.results) emuBySlug[r.slug] = r;

// Safety/flagship apps that must not be auto-blessed by a small model.
const HEALTH_SAFETY = new Set([
  "crisis-companion", "safe-companion", "battle-buddy", "vet-vault", "cpr-coach", "medication-guard",
  "allergy-voice-card", "allergy-log", "blood-pressure-log", "caption-mirror", "memory-pal",
  "bmi-voice", "med-reminder", "first-aid-coach", "panic-button", "sos-beacon",
]);

function route(slug, s, emu) {
  const tier = emu ? emu.grade : null;
  if (s.featured || HEALTH_SAFETY.has(slug)) return ["opus", "flagship/health-safety"];
  if (!emu) return ["sonnet", "no emulator signal (UNKNOWN) — needs careful read"];
  if (tier === "FATAL" || tier === "BLANK") return ["haiku", "confirm DEAD (boot/blank)"];
  // Sonnet only for genuinely complex programs: real interactive logic or large source.
  if (s.category === "games" || s.has_canvas) return ["sonnet", "game/canvas logic"];
  if (s.loc > 800) return ["sonnet", "very large source (logic depth)"];
  // Everything else — simple/standard apps — to Haiku, which escalates on low confidence.
  // (infra status is already deterministic in the bundle; simple LLM/STT wiring is haiku-checkable.)
  return ["haiku", "simple/standard"];
}

const rows = {};
const census = Object.keys(idx.apps).sort();
const missing = [];
for (const slug of census) {
  const s = idx.apps[slug];
  const emu = emuBySlug[slug] || null;
  if (!emu) missing.push(slug);
  const [tier, reason] = route(slug, s, emu);
  rows[slug] = {
    slug,
    category: s.category, title: s.title, featured: s.featured,
    description: s.description, longDescription: s.longDescription, tags: s.tags,
    static: {
      loc: s.loc, infra: s.infra, calls_llm: s.calls_llm, uses_stt: s.uses_stt,
      uses_camera: s.uses_camera, uses_accel: s.uses_accel, has_canvas: s.has_canvas,
      screens_declared: s.screens_declared, buttons: s.buttons, imports_sdk: s.imports_sdk,
    },
    emu: emu ? {
      grade: emu.grade, boots: emu.boots, blank: emu.blank, animated: emu.animated,
      screens: emu.screens, buttons: emu.buttons, inputs: emu.inputs, deadInputs: emu.deadInputs,
      contrastFails: emu.contrastFails, contrastSample: emu.contrastSample, fidelity: emu.fidelity,
      hasAI: emu.hasAI, errors: emu.errors,
    } : null,
    grader_tier: tier, route_reason: reason,
  };
}

// extras: emu results not in census (shouldn't happen)
const extra = op.results.map(r => r.slug).filter(slug => !idx.apps[slug]);

const ledger = {
  generated: idx.agg.generated,
  census_total: census.length,
  emu_total: op.results.length,
  emu_summary: op.summary,
  with_emu: census.length - missing.length,
  missing_from_emu: missing,
  extra_in_emu_not_census: extra,
};

const byTier = { haiku: [], sonnet: [], opus: [] };
for (const slug of census) byTier[rows[slug].grader_tier].push(slug);
const byGrade = {};
for (const slug of census) { const g = rows[slug].emu?.grade || "UNKNOWN"; byGrade[g] = (byGrade[g] || 0) + 1; }
const byInfra = {};
for (const slug of census) { const i = rows[slug].static.infra; byInfra[i] = (byInfra[i] || 0) + 1; }

writeFileSync(join(HERE, "join.json"), JSON.stringify(rows, null, 2));

// per-app bundle files — each Phase-B agent reads only its own small file
const BUN = join(HERE, "bundles");
mkdirSync(BUN, { recursive: true });
for (const slug of census) writeFileSync(join(BUN, `${slug}.json`), JSON.stringify(rows[slug], null, 2));
writeFileSync(join(HERE, "coverage-ledger.json"), JSON.stringify(ledger, null, 2));
writeFileSync(join(HERE, "routing.json"), JSON.stringify({
  counts: { haiku: byTier.haiku.length, sonnet: byTier.sonnet.length, opus: byTier.opus.length },
  by_emu_grade: byGrade, by_infra: byInfra, tiers: byTier,
}, null, 2));

console.log("Coverage:", JSON.stringify(ledger.emu_summary), "census", census.length, "missing", missing.length);
console.log("Routing:", JSON.stringify({ haiku: byTier.haiku.length, sonnet: byTier.sonnet.length, opus: byTier.opus.length }));
console.log("By emu grade:", JSON.stringify(byGrade));
console.log("By infra:", JSON.stringify(byInfra));
if (missing.length) console.log("Missing from emu (first 20):", missing.slice(0, 20).join(", "));

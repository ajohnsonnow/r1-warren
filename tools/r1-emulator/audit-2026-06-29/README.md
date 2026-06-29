# Warren Production-Readiness Audit — 2026-06-29

End-to-end QA of all **987** R1 Creations: every app booted in the emulator, every subscribed
input exercised, every screen probed, and each app's **core function graded by an LLM** (Haiku /
Sonnet / Opus) against its intended purpose. Plus a live LLM round-trip check and automatic repair
of the safe defect classes.

**Start here:** [PRODUCTION-GO-NOGO.md](PRODUCTION-GO-NOGO.md) — the headline numbers and what
"production-ready" means.

## Deliverables

| File | What it is |
|---|---|
| [PRODUCTION-GO-NOGO.md](PRODUCTION-GO-NOGO.md) | Headline %: SHIP / SHIP-INFRA / FIX / DEAD, and the ship decision |
| [AUDIT-SCORECARD.md](AUDIT-SCORECARD.md) | Per-app table grouped by grade (emu tier · functional verdict · infra · confidence · grader) |
| [audit-scorecard.json](audit-scorecard.json) | Machine-readable source of truth, one row per app |
| [CATEGORY-ROLLUP.md](CATEGORY-ROLLUP.md) | Grade counts per category + per-category go/no-go |
| [REMEDIATION-BACKLOG.md](REMEDIATION-BACKLOG.md) | Every FIX/DEAD app, prioritized by severity, with cited evidence |
| [DEVICE-SMOKE-TEST-CHECKLIST.md](DEVICE-SMOKE-TEST-CHECKLIST.md) | What must be checked on physical hardware (no model can verify it) |
| [llm-live-report.json](llm-live-report.json) | Live LLM round-trip results against a real local model |
| `verdicts/<slug>.json` | The raw per-app verdict (evidence with source line refs) |

## Grading model

Three orthogonal axes are combined into one production grade:

1. **Emulator tier** (deterministic — `operability.mjs`): `FATAL / BLANK / WARN / OK`.
2. **Functional verdict** (model, reading source + screenshots): `WORKS / PARTIAL / BROKEN / UNTESTABLE_IN_EMU`.
3. **Infra status** (deterministic grep + model confirm): `STANDALONE / NEEDS_GATEWAY / NEEDS_OPENCLAW`.

Combined:
- **SHIP** = boots/renders ∧ WORKS ∧ STANDALONE → public-ready, no extra infra.
- **SHIP-INFRA** = WORKS but needs the author's unshipped backend (OpenClaw / Tailscale gateway). The
  emulator *mocks* those bridges, so these look fine in-emulator but are dead for a public user until the backend ships.
- **FIX** = a real defect (PARTIAL/BROKEN) — see the backlog.
- **DEVICE-ONLY** = its entire value is an AI/sensor output unverifiable off-device.
- **DEAD** = does not boot or renders nothing.

## Method (reproducible)

All scripts live in this folder + `tools/r1-emulator/`. Run from `tools/r1-emulator/`:

1. **Census + infra/routing oracle** — `node audit-2026-06-29/classify-apps.mjs` → `app-index.json`
2. **Operability** (boot/render/dead-input/contrast/fidelity, all 987) — `CONCURRENCY=3 node operability.mjs`
3. **Screenshots** (home + advanced, every app) — `node audit-2026-06-29/shoot-all.mjs` → `shots/`
4. **Join + routing** — `node audit-2026-06-29/join.mjs` → `join.json`, `bundles/`, `routing.json`, `coverage-ledger.json`
5. **Per-app functional grading** — a multi-agent workflow; each agent reads a bundle + source (+ screenshots) and writes `verdicts/<slug>.json`. Routing: Haiku for simple/standard apps (batched), Sonnet for games/canvas/large, Opus for flagship/health-safety; low-confidence escalates.
6. **Live LLM round-trip** — `node audit-2026-06-29/llm-live.mjs` against ollama (`EMULATOR_LLM_URL`).
7. **Synthesis** — `node audit-2026-06-29/synthesize.mjs` → the deliverables above.
8. **Auto-fixes (safe classes)** — `node audit-2026-06-29/fix-await.mjs`, `node fix-contrast.mjs`; re-verify with `node audit-2026-06-29/verify-fixes.mjs <slugs>`.

## Honesty / limits (what this audit does NOT prove)

- **Emulator ≠ device.** Real LLM/vision answer quality, real speech-to-text accuracy, real camera
  capture, true accelerometer/gyro signal, QR scannability, and on-device WebView quirks (e.g. the
  `preventDefault`-on-touch crash) are **device-only** — they're flagged, not graded. See the device checklist.
- **"Dead input" flags are noisy.** The harness fires every subscribed control and calls it dead if
  nothing changes; most flags are false positives (tilt-only games, context-dependent controls). Each
  was adjudicated per-app against intended behavior — the grade uses the functional verdict, not the raw WARN.
- **Infra-dead masking.** The emulator mocks the OpenClaw/gateway bridges, so infra-dependent apps look
  fine here. They are capped at SHIP-INFRA and excluded from the public-ready headline.
- **Model fallibility.** Each verdict carries a confidence + grader tier; low-confidence calls were
  escalated, but a small model can still misread subtle logic. Treat the scorecard as a strong,
  evidence-cited first pass — spot-check anything surprising against the cited source lines.

## Auto-fixes applied (Phase D, on branch `audit/production-readiness-2026-06`)

- **10 top-level-`await` FATALs** (brain-training apps: attention-test, cognitive-coach, logic-master,
  mental-math-master, n-back, pattern-detective, spatial-navigator, stroop-master, word-fluency,
  working-memory) — the enclosing function was marked `async`. FATAL → boots.
- **Contrast**: 525 low-contrast color literals raised to WCAG AA across 220 files (`fix-contrast.mjs`, deterministic, hue-preserving).
- **Not auto-fixed (left for review)**: all logic defects, infra-dead repairs, dead controls — see the backlog.

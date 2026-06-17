# R1 Creations — SonarLint Problems-Tab Audit & Remediation Plan

**Generated:** 2026-06-16
**Source of truth:** the VS Code Problems tab is **SonarLint** (`javascript:S####` codes), confirmed via IDE diagnostics (S7781, S7744, S2681, …).
**Reproduction:** `tools/lint-audit/` runs `eslint-plugin-sonarjs` (the same SonarJS "Sonar way" rule set, same S-codes) over the inline `<script>` of every app, mapping findings back to real HTML line numbers. Run with `node tools/lint-audit/run-audit.mjs` → writes `lint-report.json`.

> **Version caveat:** SonarLint-in-IDE ships a *newer* analyzer than `eslint-plugin-sonarjs@3.0.2`, so it also flags a few newer rules my reproduction doesn't (e.g. **S7781** prefer-`replaceAll`, **S7744** useless-empty-object). Those are a small tail; the structure below holds. Reconcile exact counts against the live Problems tab after applying this plan.

## Headline numbers (reproduction)

- **4,895** findings across **662 / 667** apps.
- **~86%** (≈4,220) are **R1-intentional idioms or pure style** → suppress at the linter, do **not** mutate 600+ working files.
- **~14%** (≈675) are **genuine quality issues / latent bugs**, none of which touch SDK / touch / storage / LED → **safe to fix**.

---

## Classification (every rule, against the R1 knowledgebase)

Legend — **Disposition:**
`SUPPRESS·R1` = correct on R1, generic linter is wrong → disable rule (documented).
`SUPPRESS·style` = pure readability, high churn / low value on tiny single-file apps → disable (or opt-in to fix).
`FIX·quality` = real cruft, safe mechanical cleanup.
`FIX·bug` = genuine latent bug, fix with care + verify.

| S-code | Rule | Count | Files | Disposition | Why |
|---|---|--:|--:|---|---|
| **S2486** | no-ignored-exceptions (`catch(_){}`) | 2956 | 639 | **SUPPRESS·R1** | Required defensive pattern: optional bridges (`CreationVoiceHandler`, `led`, `creationStorage`, accel) don't exist on all firmware; failure = "feature absent, ignore". KB: *"Empty catch blocks are intentional defensive code."* |
| **S2245** | pseudo-random (`Math.random`) | 355 | 142 | **SUPPRESS·R1** | Gameplay/visual/jitter randomness, never security/crypto. No untrusted security context on-device. |
| **S3358** | no-nested-conditional (nested ternary) | 323 | 101 | **SUPPRESS·style** | Compact UI rendering in a 240×282 single file; refactor = high churn, zero runtime benefit. |
| **S1854** | no-dead-store | 257 | 148 | **FIX·quality** | Genuinely useless assignments (e.g. an unused `systemPrompt` built then never sent — sometimes a *latent* bug). |
| **S1481** | no-unused-vars | 242 | 150 | **FIX·quality** | Real unused locals. ⚠ Guard: functions referenced only via inline `onclick="fn()"` look unused but are live — keep those. |
| **S3776** | cognitive-complexity | 179 | 104 | **SUPPRESS·R1** | Screen-dispatcher `switch(screen)` and game loops are legitimately large; refactor risks regressions. KB: *"Screen switching is a legitimate use case."* |
| **S5852** | slow-regex | 155 | 112 | **SUPPRESS·R1** | ReDoS only matters on untrusted input; these run on tiny local strings. (Spot-check any regex touching network/LLM text → fix individually.) |
| **S6397** | single-char-in-character-classes | 149 | 75 | **FIX·quality** | Trivial regex tidy (`[a]`→`a`); safe, zero behavior change. |
| **S3626** | no-redundant-jump | 67 | 32 | **FIX·quality** | Redundant `return`/`continue`; safe removal. |
| **S1871** | no-duplicated-branches | 62 | 47 | **FIX·bug?** | Identical `if/else` bodies — often a copy-paste bug; review each. |
| **S125** | no-commented-code | 45 | 32 | **FIX·quality** | Delete dead commented-out code. |
| **S4624** | no-nested-template-literals | 23 | 13 | **SUPPRESS·style** | Readability only; nesting is valid JS. |
| **S3923** | no-all-duplicated-branches | 16 | 14 | **FIX·bug** | Conditional returns same value on both branches — the branch is pointless / a bug. |
| **S3735** | void-use | 16 | 10 | **FIX·quality** | `void` usually removable. |
| **S4165** | no-redundant-assignments | 10 | 8 | **FIX·quality** | Reassigned before read; safe. |
| **S2004** | no-nested-functions | 8 | 5 | **SUPPRESS·style** | Deep nesting; valid, low value to refactor. |
| **S1301** | no-small-switch | 5 | 4 | **SUPPRESS·style** | `switch` with few cases; stylistic. |
| **S6353** | concise-regex | 4 | 2 | **FIX·quality** | Regex simplification; safe. |
| **S1862** | no-identical-conditions | 3 | 3 | **FIX·bug** | Duplicate `case`/`else-if` condition → dead branch; real bug. |
| **S2681** | no-unenclosed-multiline-block | 3 | 1 | **FIX·bug** | Unbraced multiline block → misleading control flow; real bug. |
| **S2703** | no-implicit-global | 2 | 2 | **FIX·quality** | Add `let`/`const`; avoids leaking a global. |
| **S1764** | no-identical-expressions | 2 | 1 | **FIX·bug** | `x && x` / `x \|\| x` (brain-logic-gates) → logic bug. |
| **S5604** | no-intrusive-permissions | 2 | 2 | **REVIEW** | Geolocation/camera prompt — legit feature on R1; confirm intended. |
| **S4144** | no-identical-functions | 2 | 1 | **FIX·quality** | Dedupe identical fns. |
| **S4143** | no-element-overwrite | 1 | 1 | **FIX·bug** | chess-coach: index `4` set twice unconditionally → likely wrong index. |
| **S5869** | duplicates-in-character-class | 1 | 1 | **FIX·quality** | `[aa]` regex tidy. |
| **S6035** | single-character-alternation | 1 | 1 | **FIX·quality** | `(a\|b)`→`[ab]`. |
| — | **FATAL_PARSE (×6)** | 6 | 6 | **IGNORE** | drum-machine/focus-mode/heart-sense/mantra-flow/sleep-door/world-clock are `<script type=module>`; valid as modules, only my script-mode reproduction trips. SonarLint parses them fine. |

**Suppress totals:** ≈4,220 (S2486, S2245, S3358, S3776, S5852, S4624, S2004, S1301).
**Fix totals:** ≈675 (everything marked FIX/REVIEW).

---

## Remediation (R1-safe by construction)

### A. Suppress the platform false-positives — one config file, zero code risk
`.vscode/settings.json` → `sonarlint.rules` with each R1-intentional / high-churn-style S-code set to `"off"`, **each with a rationale comment**. This is SonarLint's supported mechanism, fully reversible, and it also **prevents recurrence** (new apps won't relight these). The slow-regex (S5852) suppression is workspace-wide but we still hand-review any regex parsing network/LLM output.

### B. Fix the genuine tail (~675) in code
Delegated per write-race discipline (one agent owns a disjoint set of apps; main thread never edits an agent-owned file), each fix re-verified with `verify-app.mjs` + ClawHound. Priority order: **FIX·bug** first (identical-expressions, identical-conditions, all-duplicated-branches, element-overwrite, unenclosed-block), then **FIX·quality** (dead-store, unused-vars, redundant-jump, commented-code, regex tidies). The unused-`systemPrompt` cluster is investigated as a possible *latent* bug (prompt built but not sent), not blindly deleted.

### C. Prevent recurrence
1. The `.vscode/settings.json` suppressions persist for every future app.
2. Add the high-value genuine rules (no-dead-store, no-unused-vars, no-duplicated-branches, no-identical-conditions/expressions, no-all-duplicated-branches, no-element-overwrite) to the **build gate** so `verify-app.mjs` / `scan-all.mjs` catch them before an app ships.
3. Record the R1 do/don't in `R1-BUILD-BEST-PRACTICES.md`.

### Out of scope without device test
LED, camera→LLM, STT, QR scannability, and gameplay correctness are not provable by static lint — physical-R1 smoke test still required.

---

## RESULTS (run of 2026-06-16)

- **Suppressions applied:** `.vscode/settings.json` disables the 8 R1-intentional/style S-codes (~4,220 findings) with per-rule rationale. The Problems tab should drop by that amount on reload.
- **Genuine findings fixed:** **~580 of 885** across **~190 apps**, all re-verified (`verify-app` CLEAN — 0 syntax regressions; full `scan-all` = 662 CLEAN + the 6 known `type=module` false-positives, unchanged).
  - **All ~60 `systemPrompt` latent bugs wired in** (LLM apps now actually send their persona) — the highest-value fix class. The final 11 were done directly in the main loop after the subagent run.
  - Plus dead stores, unused vars, redundant jumps, regex tidies, duplicated/identical branches collapsed-or-fixed, chess-coach duplicate-index, ai-sommelier dead `case`, etc.
- **Remaining:** **~305 findings across ~108 apps** — fan-out was halted when the account hit its **monthly spend limit** (subagents blocked). These are mechanical (unused/dead vars, regex classes, redundant jumps, commented-code) plus ~58 duplicated-branch findings (many intentional). None block device testing.
- **Suspected real bugs left for human/device confirmation** (not guessed — intent unclear):
  - `story-oracle:1650`, `medication-guard:1467`, `live-debrief:1747` — same-value ternaries (`x ? 'a' : 'a'`); the true-branch was likely meant to differ.
  - `brain-logic-gates:312` — `(input && input) || (input || input) || (!input)` is a tautology; intended per-gate output unclear.
  - `medication-guard:2196` — `openSchedScreen` is unreachable (no caller) → the scheduling screen is currently dead wiring.

## Prevention / audit check (per request)
- **`node tools/lint-audit/gate.mjs <slug>`** (or no arg = all apps) — fails with exact `file:line [rule]` for any genuine finding. Add to preflight before shipping a new app. PASS = 0 genuine findings.
- **`R1-BUILD-BEST-PRACTICES.md` item 9** documents the `systemPrompt` latent bug (wrong→right).
- To finish the remaining ~108 apps: raise the spend limit, then re-run the fan-out (apps already partitioned in `batches.json`), or fix directly using `fix-list.json` (current state) + the gate.

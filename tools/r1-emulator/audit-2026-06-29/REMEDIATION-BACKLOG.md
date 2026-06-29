# Remediation Backlog — 2026-06-29

2 apps need fixes (FIX + DEAD). Sorted by severity.

| slug | grade | sev | auto-fix | summary | evidence |
|---|---|---|:-:|---|---|
| `word-ladder-ai` | FIX | high |  | The only word-entry path, nextBtn, calls R1.startSTT() (index.html:188), but shared/r1-sdk | index.html:188 |
| `steampunk-dm-r1` | DEAD | none |  | All inputs are properly wired; they are dead because the app is purely LLM-driven with no  | index.html:310-354 handleLLMResponse correctly parses LLM JS |

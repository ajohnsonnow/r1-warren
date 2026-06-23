## Summary

<!-- What does this PR do? One sentence. -->

## Type of change

- [ ] New Creation (new app folder)
- [ ] Bug fix
- [ ] ClawHound rule or IOC indicator
- [ ] Docs / registry update
- [ ] Tooling / CI

## Checklist

- [ ] Tested in `tools/r1-emulator` (PTT, STT, LLM paths exercised)
- [ ] No `e.preventDefault()` inside `pointerdown`/`touchstart` handlers
- [ ] No hardcoded local paths, hostnames, or personal data
- [ ] `node tools/gen-registry.mjs --dry-run` exits cleanly
- [ ] Only verified R1 SDK APIs used (see [docs/R1-EMULATOR-FIDELITY.md](../docs/R1-EMULATOR-FIDELITY.md))
- [ ] CI passes (green checkmark on this PR)

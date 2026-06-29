# Contributing to The Warren

Thank you for considering a contribution to The Warren — the open library of Rabbit R1 Creations.

## What we welcome

- **New Creations** — a new `your-app/index.html` that follows the R1 SDK conventions
- **Bug fixes** — broken app behaviour, layout issues, accessibility regressions
- **IOC indicators** — new entries for `clawhound/scanner/ioc-feed.json` (security research)
- **ClawHound rules** — new detection patterns in `clawhound/scanner/rules.mjs`
- **Docs corrections** — anything in `docs/` or `CATALOG.md` that is factually wrong

## What we don't accept

- Fabricated data (fake ratings, fake user testimonials, fake endorsements)
- Apps that call SDK-unavailable Web APIs as their headline feature (navigator.geolocation, Bluetooth, etc.) — see [docs/R1-EMULATOR-FIDELITY.md](docs/R1-EMULATOR-FIDELITY.md)
- Apps that use `e.preventDefault()` inside `pointerdown` handlers — documented R1 WebView crash
- PII in any tracked file (real email addresses, personal hostnames, Windows paths)

## Getting started

```bash
git clone https://github.com/ajohnsonnow/r1-warren.git
cd r1-warren
# Serve the repo over HTTP (Caddy)
export WARREN_ROOT="$PWD"
caddy run --config tools/r1-serve.Caddyfile
```

Open the browser emulator at `http://localhost:8080/` and try any app.

## Writing a new Creation

1. Copy `app-template/index.html` to `your-app-name/index.html`
2. Use only the verified R1 SDK surface documented in [docs/R1-EMULATOR-FIDELITY.md](docs/R1-EMULATOR-FIDELITY.md)
3. Test in the emulator (`tools/r1-emulator/`) before submitting
4. Run the registry generator so your app appears in the catalog:

   ```bash
   node tools/gen-registry.mjs
   ```

5. Add a `card.jpg` (360×480) thumbnail to `your-app-name/`

## Pull request checklist

- [ ] New app tested in `tools/r1-emulator` (manual PTT, STT, LLM paths)
- [ ] No `e.preventDefault()` inside pointer/touch handlers
- [ ] No hardcoded local paths, hostnames, or PII
- [ ] `node tools/gen-registry.mjs --dry-run` exits cleanly
- [ ] CI passes (linter + registry-drift + backend tests)

## Security issues

Please **do not** open a public GitHub issue for security vulnerabilities. See [SECURITY.md](SECURITY.md).

# Third-Party Notices

This repository includes or depends on the following third-party software.

---

## Caddy (tools/caddy.exe — not tracked in git)

**License:** Apache License 2.0
**Source:** https://caddyserver.com / https://github.com/caddyserver/caddy
**Copyright:** © 2015 Matthew Holt and The Caddy Authors

> Licensed under the Apache License, Version 2.0 (the "License"); you may not
> use this file except in compliance with the License. You may obtain a copy of
> the License at http://www.apache.org/licenses/LICENSE-2.0

Download caddy from https://caddyserver.com/download — do not commit the binary to this repository.

---

## Node.js / npm dependencies (tools/r1-emulator/node_modules/ — not tracked in git)

Runtime dependencies are listed in `tools/r1-emulator/package.json`. Install with:

```
cd tools/r1-emulator && npm install
```

Key packages and their licenses:

| Package | License | Notes |
|---|---|---|
| playwright | Apache-2.0 | Browser automation for the R1 emulator and screenshot pipeline |
| playwright-core | Apache-2.0 | Bundled with playwright |

Each package's full license text is included in its own `node_modules/<pkg>/LICENSE` file after installation.

---

## GoatCounter (analytics — loaded via CDN in gallery pages)

**License:** European Union Public License 1.2 (EUPL-1.2) / MIT (client script)
**Source:** https://www.goatcounter.com / https://github.com/arp242/goatcounter

The gallery pages load `gc.zgo.at/count.js`. No personal data is stored per the GoatCounter privacy policy. A consent notice is required under GDPR/ePrivacy — see `PRIVACY.md`.

---

## Open-source APIs used by Creations

The following external services are called by individual Creations at runtime. They are not vendored — calls happen from the user's device. See `THIRD-PARTY-SERVICES.md` for the full list and ToS/attribution requirements.

Examples: Open-Meteo (CC BY 4.0), pollinations.ai (MIT/open), CoinGecko API (free tier), Open Library API (open), NumbersAPI (free tier).

---

*Original code in this repository is licensed under the MIT License. See `LICENSE` for details.*
*Original assets (icons, screenshots) are licensed under CC BY 4.0. See `LICENSE-ASSETS.md` for details.*

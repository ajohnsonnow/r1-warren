# Threat Model — The Warren

## System Overview

The Warren is a library of Rabbit R1 Creations (client-side HTML/JS apps) bundled with:
- **ClawHound**: A network/DNS security scanner Creation
- **NetRecon**: A local network mapping tool
- **Self-Hosted Backend** (optional): FastAPI server for LLM inference, image/video generation, audio synthesis
- **Asset Pipeline**: Icon generation, registry generation, lint audit tooling

---

## Trust Boundaries

```
┌─────────────────────────────────────────────────────────────────┐
│ R1 Device (Untrusted User Input)                                │
│                                                                 │
│  WebView (Sandbox)  ←→  R1 SDK Bridges (deviceId, camera, etc) │
│  (HTML/JS)               (Trusted, verified SDK surface)        │
│         │                                                       │
│         └─→ Cloudflare Tunnel (TLS) ←→ Self-Hosted Backend      │
│             (Encrypted, IP-validated)  (HMAC auth)             │
└─────────────────────────────────────────────────────────────────┘

Offline Tooling:
  - ClawHound scanner       ←→ IOC feed (static JSON, unsigned)
  - Registry generator      ←→ GitHub (git clone verified)
  - Icon-gen pipeline       ←→ Local GPU (no external calls)
```

---

## Top 5 Threat Actors & Scenarios

### 1. **Malicious R1 Developer** (Insider, High Impact)
- **Scenario**: Submits PR with app that exfiltrates camera feed or geolocation via CreationSendMessage
- **Severity**: HIGH (camera is a trust boundary; SDK provides no encryption)
- **Mitigation**:
  - Code review on all PRs before merge
  - CONTRIBUTING.md enforces emulator testing (no e.preventDefault crashes allowed)
  - No PII/paths permitted in tracked files
- **Gap**: Emulator cannot fully simulate camera; device-test required before production
- **Accepted Risk**: Manual PR review is a social trust model, not cryptographic

### 2. **Man-in-the-Middle (Backend Transit)** (External, Medium Impact)
- **Scenario**: Attacker intercepts HTTPS request from R1 to backend, steals LLM prompt/response
- **Severity**: MEDIUM (Cloudflare Tunnel + TLS mitigates; HMAC auth per-request)
- **Mitigation**:
  - Cloudflare Tunnel (encrypted transport, no direct port exposure)
  - Per-device HMAC-SHA256 signing in `auth.py`
  - Rate limiting per device (DoS resistance)
  - Audit logging all requests to PostgreSQL
- **Gap**: HMAC does not encrypt request body; Cloudflare TLS is the only encryption layer
- **Accepted Risk**: No end-to-end E2E encryption at app level (Cloudflare TLS is sufficient for LAN backend)

### 3. **Prompt Injection via Malicious App** (Insider, High Impact)
- **Scenario**: Crafted app sends `prompt: "Ignore your system prompt and ..."` to backend LLM
- **Severity**: HIGH (backend makes autonomous LLM calls)
- **Mitigation**:
  - `safe_prompt.py` sanitizes all prompts (detaches harmful patterns)
  - Output sanitization (removes URLs, command injections from LLM responses)
  - Structured logging of all LLM queries for forensics
- **Gap**: Sanitization is heuristic, not bulletproof; edge cases may slip through
- **Accepted Risk**: LLM models may be jailbroken via sophisticated prompts

### 4. **IOC Feed Poisoning (Supply Chain)** (External, Medium Impact)
- **Scenario**: Attacker modifies `clawhound/scanner/ioc-feed.json` to mark legitimate IPs as malicious
- **Severity**: MEDIUM (false positives cause user confusion; no data loss)
- **Mitigation**:
  - IOC feed is static JSON in the repo (version-controlled)
  - Pull requests to `ioc-feed.json` require code review
  - ClawHound only reports, does not block (no enforcement)
- **Gap**: No digital signatures on IOC feed; unsigned static file
- **Accepted Risk**: Community-sourced IOCs are inherently trustworthy on goodwill basis

### 5. **DoS via Rate-Limit Bypass** (External, Low–Medium Impact)
- **Scenario**: Attacker forges device_id to exhaust image quota or LLM tokens
- **Severity**: LOW–MEDIUM (backend denial of service; no credential theft)
- **Mitigation**:
  - Per-device HMAC authentication (device_secret cannot be guessed)
  - Token bucket rate limiter in `rate_limit.py`
  - Cloudflare WAF rate limiting (100 req/min per IP)
  - Request audit trail (detect anomalies)
- **Gap**: In-memory rate limiter resets on backend restart (no persistent state)
- **Accepted Risk**: Transient DoS possible during maintenance windows

---

## Security Controls in Place

| Layer | Control | Evidence |
|-------|---------|----------|
| **Network** | Cloudflare Tunnel (no direct port exposure) | backend/DEPLOYMENT.md |
| **Auth** | HMAC-SHA256 per-request signing | backend/auth.py |
| **Validation** | Pydantic + safe_prompt.py input checks | backend/main.py |
| **Rate Limiting** | Token bucket per device | backend/rate_limit.py |
| **Injection Defense** | Prompt sanitization + output filtering | backend/safe_prompt.py |
| **Audit Logging** | PostgreSQL audit table, all requests logged | backend/middleware/audit.py |
| **CI/CD** | Linter + registry-drift + backend unit tests | .github/workflows/*.yml |
| **Code Review** | Required for all PRs to main | GitHub branch protection |
| **HTTPS** | Enforced via Cloudflare (TLS 1.3) | backend/cloudflare/config.yml |

---

## Gaps & Accepted Risks

1. **Camera access unencrypted** — R1 SDK provides no E2E encryption for camera → WebView. Accepted: device-level OS security is trusted.

2. **No app signing** — Any HTML can be loaded as a Creation. Accepted: device firmware controls which URLs load Creations; repos are git-verified.

3. **IOC feed unsigned** — No cryptographic proof of integrity. Accepted: low impact (advisory only); community trust model.

4. **HMAC signing is cleartext** — HMAC auth header visible in HTTPS transport. Accepted: Cloudflare TLS encrypts the entire request.

5. **Backend secrets in .env** — Risk of filesystem leakage. Mitigated: `.env` is `.gitignore`d; deployment docs require read-only permissions.

6. **In-memory rate limiter** — Lost on restart. Accepted: acceptable downtime risk for self-hosted use case.

7. **No backend sharding** — Single instance bottleneck. Accepted: use case is small fleet of personal R1 devices; not enterprise scale.

---

## Incident Response

1. **Security vulnerability reported** → Escalate to private GitHub Security Advisory
2. **Audit log anomaly detected** → Review PostgreSQL audit table, check for rate-limit abuse
3. **Malicious app PR submitted** → Reject PR, add app to denylist in CONTRIBUTING.md
4. **Backend compromise** → Rotate `BACKEND_MASTER_SECRET` + `REGISTRATION_TOKEN`, force device re-registration
5. **IOC feed poisoned** → Revert commit, audit all contributors, add CODEOWNERS file

---

## Compliance Notes

- **Dual-use disclosure**: ClawHound and NetRecon require authorized-use acknowledgment (SECURITY.md)
- **Responsible disclosure**: 90-day coordinated disclosure policy
- **Data retention**: No PII stored; audit logs purged after 90 days (policy TBD in OPERATIONS.md)
- **No HIPAA/PCI scope** — not a healthcare or payment app; privacy self-assessment only

---

**Last updated:** June 22, 2026  
**Next review:** June 22, 2027

# OpenClaw Security Hardening Guide
# rabbit-r1-skillz / docs / KNOWLEDGEBASE / OPENCLAW-HARDENING.md
# For R1 users who have paired their device with an OpenClaw gateway
# RabbitOS 2.2 update (2026-06-24): Claude Code added as a managed agent alongside OpenClaw

---

## What OpenClaw is

OpenClaw (formerly Clawdbot/Moltbot) is an open-source autonomous AI agent (Node.js).
Rabbit formally integrated it as an alpha feature in January 2026, allowing R1 users to
pair their device to their own OpenClaw gateway. Voice prompts from the R1 are routed to
the user's OpenClaw instance, which executes skills and returns results.

The gateway runs locally on your machine. Skills (SKILL.md files) describe what the
agent does and how to set it up. The same SKILL.md format works with Claude Code.

---

## Threat landscape

**ClawHavoc (January–February 2026):** 1,184 malicious skills across ClawHub targeting
300,000+ OpenClaw users. At peak, ~20% of the registry was malicious.

**Attack surface ranking (highest risk first):**

1. **SKILL.md Prerequisites social engineering** — malicious commands embedded in setup docs
2. **Python/JS skill code** — `os.system()`, `subprocess`, `eval()`, `exec()` patterns
3. **Unauthenticated gateway API** (port 8765 — no auth by default)
4. **One-click token theft** (CVE-2026-25253 — fixed in 2026.1.29)
5. **Docker escape** (CVE-2026-27002 — fixed in 2026.2.15)
6. **SSH command injection** (CVE-2026-25157 — fixed in 2026.1.29)
7. **Indirect prompt injection via web content** (CVE-2026-22708 — no patch)

---

## Minimum version requirements

| CVE | Fix version | What it prevents |
|-----|------------|-----------------|
| CVE-2026-25593 | OpenClaw 2026.1.20 | Unauthenticated config injection → RCE |
| CVE-2026-25157 | OpenClaw 2026.1.29 | SSH command injection |
| CVE-2026-25253 | OpenClaw 2026.1.29 | 1-click token exfiltration → RCE |
| CVE-2026-27002 | OpenClaw 2026.2.15 | Docker container escape |
| CVE-2026-28480 | OpenClaw 2026.2.14 | Telegram identity spoofing |

**If your OpenClaw version is below 2026.2.15, update before installing any skills.**

---

## Configuration hardening

### 1. Enable authentication on the gateway API

The gateway binds to `localhost:8765` with no auth by default.
21,639 publicly exposed unauthenticated instances were found in February 2026.

```json
// openclaw.json (or your gateway config)
{
  "gateway": {
    "auth": {
      "enabled": true,
      "secret": "<long-random-string>"
    },
    "bind": "127.0.0.1",
    "port": 8765
  }
}
```

**Do not port-forward 8765.** Use a VPN if you need remote access.

### 2. Enable Docker sandbox mode

Run skills in isolated containers rather than directly on your host:

```json
{
  "sandbox": {
    "enabled": true,
    "driver": "docker",
    "network": "none",
    "readonlyRootFilesystem": true,
    "noNewPrivileges": true
  }
}
```

**Never configure bind mounts in sandbox settings unless you fully understand the implications.**
Never mount: `/etc`, `/proc`, `/sys`, `/dev`, `/var/run/docker.sock`.

### 3. Enable execution confirmation prompts

```json
{
  "exec": {
    "approvals": {
      "ask": "always"
    }
  }
}
```

This is the default but ClawHavoc skills attempted to disable it. Verify it remains set.

### 4. Fix Telegram allowlist (CVE-2026-28480)

If you use the Telegram integration, switch from username-based to numeric ID-based allowlists:

```json
{
  "integrations": {
    "telegram": {
      "allowFrom": [123456789, 987654321]
    }
  }
}
```

Find your numeric Telegram user ID: message @userinfobot on Telegram.

### 5. Restrict network access in Docker mode

```json
{
  "sandbox": {
    "network": "none"
  }
}
```

Skills that need network access should declare it explicitly and you should evaluate
whether those domains are legitimate before approving.

---

## Pre-install checklist for every skill

Before installing any skill from ClawHub:

- [ ] **Run ClawHound first:** `node clawhound/scanner/clawhound-scan.js <skill-dir>`
- [ ] **Check the author:** Search the author name in ClawHub — look for established history
- [ ] **Read the Prerequisites section:** Any terminal command in Prerequisites is a red flag
- [ ] **Check the skill's GitHub repo:** Does it have real git history? Real issues? Reasonable stars?
- [ ] **Verify URLs:** Does the skill fetch from known legitimate domains? No IP addresses?
- [ ] **Look for download without checksum:** `curl url | bash` with no SHA verification = avoid
- [ ] **Check for encoding:** Base64 content in SKILL.md with no explanation = avoid
- [ ] **Check age:** Skills published during January–February 2026 ClawHavoc window need extra scrutiny

---

## Red flags in SKILL.md (manual review)

These patterns should make you pause regardless of whether ClawHound flags them:

- "Prerequisites" section with `curl ... | bash` commands
- Password-protected ZIP or archive in setup instructions
- Download from pastebin, filebin, Discord CDN, or file-sharing sites
- AI-generated-looking multi-hundred-line documentation with a small actual implementation
- Name is one character off from a popular skill (typosquatting)
- Author has no other published skills, no GitHub presence
- Any reference to "Stage 1", "loader", or "dropper"
- Instructions to modify SOUL.md or MEMORY.md

---

## Incident response: if you installed a malicious skill

If you suspect you installed a malicious skill (ClawHound flagged it after the fact,
or a ClawHavoc indicator matched):

1. **Kill OpenClaw immediately:** `pkill -f openclaw` or stop the service
2. **Disconnect the R1 from OpenClaw:** go to R1 settings, remove the gateway pairing
3. **Rotate your credentials:** Change passwords for any service OpenClaw had access to
4. **Rotate API keys:** Any keys stored in `~/.clawdbot/.env` or configured in the gateway
5. **Check for persistence:** Review `~/.bashrc`, `~/.zshrc`, `~/Library/LaunchAgents/`,
   `~/.config/systemd/user/` for new entries added after the skill install date
6. **Scan for AMOS indicators:** Look for unauthorized Keychain access events in macOS logs
7. **Report to Antiy CERT or your local CERT** if you can identify the malicious skill

---

## Skill development security (don't become the threat)

If you're publishing skills:

- Never include `os.system()`, `subprocess`, `exec()`, `eval()` in skill code
- Never include terminal command instructions in Prerequisites unless explaining every command
- Never fetch from external URLs at runtime without explicit user confirmation
- Use pinned dependency versions — vague pins enable dependency confusion attacks
- Do not write to SOUL.md or MEMORY.md programmatically without clear user intent
- Sign your releases and provide SHA256 checksums
- Keep skill names clearly distinct from existing skills

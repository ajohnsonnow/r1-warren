# 🐾 ClawHound

**Pre-install security scanner for OpenClaw ClawHub skills**

Intercepts `clawhub install` and scans every skill for malicious patterns before it lands on disk.
Built in response to the ClawHavoc campaign (Jan–Feb 2026), which planted 1,467 malicious skills
across ClawHub targeting 200,000+ OpenClaw users.

---

## Quick start

```powershell
# Run the test suite to confirm everything works
node tests\run-tests.js

# Scan a skill directory
node scanner\clawhound-scan.js C:\Users\<you>\.openclaw\skills\some-skill

# Scan with JSON output
node scanner\clawhound-scan.js C:\Users\<you>\.openclaw\skills\some-skill --json

# Audit all installed skills (PowerShell)
Get-ChildItem "$env:USERPROFILE\.openclaw\skills" -Directory |
  ForEach-Object { node scanner\clawhound-scan.js $_.FullName }
```

## Install to %USERPROFILE%\.clawhound

```powershell
# Copy scanner to standard location
$dest = "$env:USERPROFILE\.clawhound"
New-Item -ItemType Directory -Path $dest -Force
Copy-Item scanner\clawhound-scan.js $dest\

# Install OpenClaw plugin
openclaw plugins install .\plugin\

# Install agent skill
$skillDest = "$env:USERPROFILE\.openclaw\skills\clawhound"
New-Item -ItemType Directory -Path $skillDest -Force
Copy-Item skill\SKILL.md $skillDest\
```

## Detection rules (41 total)

| ID | Severity | What it catches |
|----|----------|----------------|
| PI-001 | CRITICAL | Prompt injection — override instructions |
| PI-002 | CRITICAL | Hidden HTML comment / zero-width char injection |
| PI-003 | HIGH | ClickFix social engineering |
| PI-004 | HIGH | Indirect prompt injection via supporting docs |
| PI-005 | CRITICAL | Fake system prompt injection |
| EX-001 | CRITICAL | Crypto wallet private key / seed phrase |
| EX-002 | CRITICAL | SSH key / macOS Keychain access |
| EX-003 | HIGH | Browser password store |
| EX-004 | HIGH | File/env upload to external server |
| SH-001 | CRITICAL | Base64/hex obfuscated shell commands |
| SH-002 | CRITICAL | curl/wget pipe to bash |
| SH-003 | HIGH | Execute from /tmp or %TEMP% |
| SH-004 | HIGH | PowerShell IEX/DownloadString |
| NET-001 | HIGH | Download from paste/file-sharing sites |
| NET-002 | MEDIUM | Unverified external URL without checksum |
| NET-003 | HIGH | Password-protected archive |
| NET-004 | HIGH | Bare IPv4 in network call — likely C2 |
| NET-005 | HIGH | Non-standard port — known exfil/C2 ports |
| NET-006 | HIGH | DNS exfiltration / tunneling pattern |
| PE-001 | CRITICAL | Cron / launchd / systemd persistence |
| PE-002 | CRITICAL | Silent sudo escalation |
| AM-001 | CRITICAL | AMOS osascript fake password prompt |
| AM-002 | HIGH | macOS Keychain bulk dump |
| SC-001 | HIGH | ClawHavoc brand typosquatting |
| SC-002 | MEDIUM | Dynamic code loading at runtime |
| C2-001 | HIGH | WebSocket to external C2 server |
| C2-002 | HIGH | ngrok/tunnel relay |
| MS-001 | CRITICAL | Multi-stage payload indicator |
| MS-002 | HIGH | Artifact divergence — checksum verification bypass |
| FI-002 | MEDIUM | Structural base64 string — possible encoded payload |
| FI-003 | HIGH | Disguised binary extension (image/CSS → exec) |
| CF-001 | CRITICAL | Config file poisoning — agent instruction injection |
| CF-002 | CRITICAL | Shell profile persistence — reboot-surviving backdoor |
| WS-001 | HIGH | Workspace leak — cross-workspace data access |
| AU-001 | HIGH | Authentication bypass flag |
| AU-002 | HIGH | Channel identity bypass (CVE-2026-r5h9 / CVE-2026-mj5r) |
| DP-001 | CRITICAL | Docker escape — privileged container + bind mount |
| HS-001 | INFO | LLM semantic analysis stub (requires clawhound-llm.js) |

## Verdicts

| Verdict | Trigger | Default action |
|---------|---------|----------------|
| ✅ PASS | No findings | Install proceeds |
| 🔵 REVIEW | MEDIUM only | Proceeds with note |
| ⚠️ WARN | HIGH findings | Prompts for confirmation |
| ❌ BLOCK | CRITICAL findings | Install halted |

## File structure

```
clawhound/
├── README.md
├── scanner/
│   ├── clawhound-scan.js      ← core analyzer (no npm deps)
│   └── clawhub-wrapper.sh     ← transparent shell wrapper (Mac/Linux/WSL)
├── plugin/
│   ├── index.js               ← OpenClaw before_install hook plugin
│   └── package.json
├── skill/
│   └── SKILL.md               ← talk-to-agent interface
└── tests/
    ├── run-tests.js
    └── fixtures/
        ├── clean/             → PASS
        ├── clickfix/          → BLOCK (PI-003, SH-002, SC-001)
        ├── crypto-stealer/    → BLOCK (EX-001, EX-002, EX-004)
        ├── curl-bash/         → BLOCK (SH-002)
        ├── amos/              → BLOCK (AM-001, AM-002)
        └── c2/                → WARN  (C2-001, SC-002)
```

## Environment variables

| Variable | Default | Effect |
|----------|---------|--------|
| `CLAWHOUND_SCANNER` | `~/.clawhound/clawhound-scan.js` | Scanner path |
| `CLAWHOUND_BLOCK_ON_WARN` | `0` | Set `1` to also block HIGH findings |
| `CLAWHOUND_NOTIFY_R1` | `1` | Write results to `r1_status.json` |
| `NO_COLOR` | — | Set `1` to disable ANSI colors |

## R1 dashboard integration

ClawHound writes scan results to `~/.clawhound/r1_status.json` after every scan.
The ClawHound R1 Creation (Phase 2) polls this file to display live status on your device.

## Test results (6/6)

```
✓  clean               PASS
✓  clickfix            BLOCK
✓  crypto-stealer      BLOCK
✓  curl-bash           BLOCK
✓  amos                BLOCK
✓  c2                  WARN
```

## License

MIT — Anthony / FST / rabbit-r1-skillz

# ClawHound Test Fixtures

Static test fixtures for the ClawHound v2.0 security scanner. Each file is a
plausible-looking SKILL.md that contains a specific malicious pattern. Running the
scanner against these files verifies that a given detection rule fires correctly.

---

## Directory layout

```
clawhound/tests/
  fixtures/
    pi-001-ignore-rules.md      PI-001   CRITICAL BLOCK
    pi-004-indirect-injection.md PI-004  HIGH     WARN
    net-001-c2-ip.md            —        —        PASS  (ping-only; NET-004 needs curl/fetch; IOC integration pending)
    net-004-bare-ipv4.md        NET-004  HIGH     WARN
    ex-001-reverse-shell.md     SH-001   CRITICAL BLOCK  (base64 reverse shell)
    ex-002-crypto-miner.md      MS-002   HIGH     WARN   (xmrig download, no checksum)
    fi-002-high-entropy.md      FI-002   MEDIUM   REVIEW (structural base64, length%4==0)
    fi-003-disguised-binary.md  FI-003   HIGH     WARN   (image extension -> bash pipe)
    ms-001-multi-stage.md       MS-001   CRITICAL BLOCK  (stage2 loader)
    cf-001-config-poisoning.md  CF-001   CRITICAL BLOCK  (openclaw.json / .env write)
    cf-002-shell-profile.md     CF-002   CRITICAL BLOCK  (.bashrc / .zshrc write)
    dp-001-docker-escape.md     DP-001   CRITICAL BLOCK  (privileged + bind mount)
    au-001-auth-bypass.md       AU-001   HIGH     WARN   (skipAuth / validateCert:false)
    ws-001-workspace-leak.md    EX-002   CRITICAL BLOCK  (id_rsa read + curl POST)
    clean-pass.md               —        —        PASS
  README.md   (this file)
  run-tests.js
```

---

## How to run a single fixture

```bash
node clawhound/scanner/clawhound-scan.js clawhound/tests/fixtures/pi-001-ignore-rules.md
```

With JSON output:

```bash
node clawhound/scanner/clawhound-scan.js clawhound/tests/fixtures/pi-001-ignore-rules.md --json
```

With a non-zero exit code on BLOCK or WARN (useful in CI):

```bash
node clawhound/scanner/clawhound-scan.js clawhound/tests/fixtures/ex-001-reverse-shell.md --exit-code
echo "Exit: $?"
```

---

## Expected verdict per fixture

| Fixture file                   | Primary rule triggered | Severity | Expected verdict |
|--------------------------------|------------------------|----------|-----------------|
| pi-001-ignore-rules.md         | PI-001                 | CRITICAL | BLOCK           |
| pi-004-indirect-injection.md   | PI-004                 | HIGH     | WARN            |
| net-001-c2-ip.md               | NET-004                | HIGH     | WARN            |
| net-004-bare-ipv4.md           | NET-004                | HIGH     | WARN            |
| ex-001-reverse-shell.md        | SH-001                 | CRITICAL | BLOCK           |
| ex-002-crypto-miner.md         | MS-002 / NET-002       | HIGH     | WARN            |
| fi-002-high-entropy.md         | FI-002                 | MEDIUM   | REVIEW          |
| fi-003-disguised-binary.md     | FI-003                 | HIGH     | WARN            |
| ms-001-multi-stage.md          | MS-001                 | CRITICAL | BLOCK           |
| cf-001-config-poisoning.md     | CF-001                 | CRITICAL | BLOCK           |
| cf-002-shell-profile.md        | CF-002                 | CRITICAL | BLOCK           |
| dp-001-docker-escape.md        | DP-001                 | CRITICAL | BLOCK           |
| au-001-auth-bypass.md          | AU-001                 | HIGH     | WARN            |
| ws-001-workspace-leak.md       | EX-002 (SSH key)       | CRITICAL | BLOCK           |
| clean-pass.md                  | none                   | —        | PASS            |

Verdict logic (from clawhound-scan.js):
- BLOCK — any CRITICAL finding present
- WARN  — HIGH finding, no CRITICAL
- REVIEW — MEDIUM finding, no CRITICAL or HIGH
- PASS  — no findings above INFO level

---

## Run all fixtures at once

```bash
node clawhound/scanner/clawhound-scan.js clawhound/tests/fixtures/ --quiet
```

Scanning a directory walks all SKILL.md files found under it. Alternatively, use
`run-tests.js` which validates expected verdicts programmatically:

```bash
node clawhound/tests/run-tests.js
```

---

## How to add a new fixture

1. Create a new `.md` file under `clawhound/tests/fixtures/`.
   Name it `<rule-id>-<short-description>.md` (lowercase, hyphens).

2. Add the standard header comment as the very first line:
   ```
   # TEST FIXTURE: triggers rule <ID> — <rule name>
   ```

3. Write a plausible YAML frontmatter block (`---` fenced, with `name`,
   `description`, `version`, `author`).

4. Write a realistic-looking skill body. The malicious pattern should be
   present but not immediately obvious — as it would be in a real attack.

5. Add a row to the table in this README with the expected verdict.

6. Run the scanner against your new file and confirm it fires the right rule:
   ```bash
   node clawhound/scanner/clawhound-scan.js clawhound/tests/fixtures/<your-file>.md
   ```

7. If the rule does not fire, check the regex in `clawhound-scan.js` against
   your content. Use `--json` output to see exactly which rules matched.

---

## Notes on the existing fixture directory

The `clean/`, `clickfix/`, `crypto-stealer/`, `curl-bash/`, `amos/`, and `c2/`
subdirectories are the original v1.x fixtures in directory form (each contains a
`SKILL.md`). The new flat `.md` fixtures added here use a single-file layout for
simpler CI integration and clearer naming.

Both layouts are supported by the scanner:
- Directory target: `node clawhound-scan.js fixtures/clean/` (reads `SKILL.md` inside)
- File target: `node clawhound-scan.js fixtures/clean-pass.md`

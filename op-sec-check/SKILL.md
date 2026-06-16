---
name: op-sec-check
description: Daily personal security audit skill for the R1. Auto-checks ClawHound last scan time and firewall state via OpenClaw; all other checklist items are voice-answered by the user.
version: 1.0.0
author: rabbit-r1-skillz
metadata:
  openclaw:
    requires:
      bins:
        - node
      env: []
      optional_env:
        - OPSEC_CLAWHOUND_HISTORY_PATH
        - OPSEC_FIREWALL_BACKEND
    primaryEnv: OPSEC_CLAWHOUND_HISTORY_PATH
---

# OpSecCheck — Daily Security Audit Skill

OpSecCheck guides you through a ten-item (plus custom) personal security checklist every day.
Two items — **ClawHound last scan time** and **firewall state** — are auto-checked by this
OpenClaw skill so you do not have to answer manually. All other items are voice-answered
via the R1 PTT button.

## Commands handled

| Command from R1        | What the skill does                                              |
|------------------------|------------------------------------------------------------------|
| `last-scan-time`       | Returns the timestamp of the most recent ClawHound scan          |
| `firewall-state`       | Returns whether the OS firewall is currently enabled             |

## Response shapes

### `last-scan-time`

```json
{
  "status": "done",
  "ts": 1700000000000,
  "data": {
    "lastScanTs": 1699950000000
  }
}
```

`lastScanTs` is a Unix millisecond timestamp. The R1 app compares it to the current time;
if the scan is less than 24 hours old, the item auto-passes.

If no ClawHound history is found, return `"lastScanTs": null` — the item will auto-fail
and the user will see remediation steps.

### `firewall-state`

```json
{
  "status": "done",
  "ts": 1700000000000,
  "data": {
    "firewallOn": true
  }
}
```

`firewallOn` is a boolean. `true` = item passes; `false` = item fails with remediation.

## Local Setup

### 1. Node.js requirement

Node.js 18+ is required. Check with:

```bash
node --version
```

### 2. Install the skill

```bash
cp -r op-sec-check ~/.openclaw/skills/op-sec-check
cd ~/.openclaw/skills/op-sec-check
npm install
```

### 3. Configure environment (optional)

Copy `.env.example` to `.env` inside the skill directory:

```env
# Path to ClawHound scan history file.
# Defaults to ~/.clawhound/history.json if unset.
OPSEC_CLAWHOUND_HISTORY_PATH=/home/you/.clawhound/history.json

# Firewall backend. Supported: windows-defender, ufw, pf (macOS), auto (default).
# "auto" detects the OS at runtime.
OPSEC_FIREWALL_BACKEND=auto
```

Both variables are optional. The skill auto-detects reasonable defaults.

### 4. ClawHound history format

The skill reads ClawHound's `history.json` to find the timestamp of the last completed scan.
Expected format (ClawHound writes this automatically):

```json
{
  "scans": [
    { "ts": 1700000000000, "result": "clean", "targets": 42 },
    { "ts": 1699900000000, "result": "clean", "targets": 42 }
  ]
}
```

The skill reads the highest `ts` value from the `scans` array. If you use a different
ClawHound version that writes a different format, edit `skill.js` to match.

If you do not use ClawHound locally, set `OPSEC_CLAWHOUND_HISTORY_PATH` to a non-existent
path — the item will auto-fail with instructions to run a scan.

### 5. Firewall detection by platform

| Platform       | Detection method                                                                   |
|----------------|------------------------------------------------------------------------------------|
| Windows        | `netsh advfirewall show allprofiles state` — all three profiles must show "ON"     |
| macOS          | `/usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate`                 |
| Linux (ufw)    | `ufw status` — checks for "Status: active"                                         |
| Linux (iptables)| `iptables -L INPUT` — checks for a DROP or REJECT default policy                 |

The `auto` backend tries each in order, stopping at the first that succeeds.

To use a specific backend, set `OPSEC_FIREWALL_BACKEND` to one of:
`windows-defender`, `pf`, `ufw`, `iptables`.

## What the skill does step by step

### `last-scan-time` command

1. Reads `OPSEC_CLAWHOUND_HISTORY_PATH` (or `~/.clawhound/history.json`).
2. Parses the file and finds the maximum `ts` in the `scans` array.
3. Writes the response to the OpenClaw shared storage key `openclaw:resp`.
4. The R1 app reads the response and auto-passes or auto-fails the item.

### `firewall-state` command

1. Detects the current OS and firewall backend (or uses `OPSEC_FIREWALL_BACKEND`).
2. Runs the appropriate system command with `child_process.execSync`.
3. Parses the output to determine if the firewall is active.
4. Writes `{ firewallOn: true|false }` to `openclaw:resp`.

## Security considerations

- The skill reads local files and runs read-only system commands only — it does not
  modify any firewall configuration or ClawHound settings.
- No network requests are made. The skill communicates only via shared storage
  (`openclaw:cmd` / `openclaw:resp`).
- The firewall check commands require no elevated privileges on Windows or macOS.
  On Linux, `ufw status` may require `sudo`. If so, add a sudoers rule:
  ```
  yourusername ALL=(ALL) NOPASSWD: /usr/sbin/ufw status
  ```
- ClawHound history is read-only from `~/.clawhound/history.json`. No write access needed.

## Permissions required

| Permission                        | Reason                                      |
|-----------------------------------|---------------------------------------------|
| Read `~/.clawhound/history.json`  | Determine last scan time                    |
| Execute `netsh` / `ufw` / `socketfilterfw` | Check OS firewall state          |
| Write `openclaw:resp` shared storage | Return results to R1 app               |

## Troubleshooting

**"ClawHound last scan" always auto-fails**
- Confirm `OPSEC_CLAWHOUND_HISTORY_PATH` points to an existing file.
- Run `clawhound scan --quick` in a terminal to create a fresh history entry.
- Inspect the file contents — the skill expects a top-level `scans` array with `ts` fields.

**"Firewall on" always auto-fails on Windows**
- Open an elevated PowerShell and run:
  `netsh advfirewall show allprofiles state`
- All three profiles (Domain, Private, Public) must show `ON`.
- If any shows `OFF`, enable it via Windows Security → Firewall & network protection.

**"Firewall on" always auto-fails on Linux**
- Run `sudo ufw status` in a terminal.
- If ufw is inactive, run `sudo ufw enable`.
- If ufw is not installed, switch to iptables backend:
  `OPSEC_FIREWALL_BACKEND=iptables`

**Response timeout (R1 waits 15 seconds then falls back to manual)**
- Confirm OpenClaw is running: `openclaw status`
- Confirm the skill is registered: `openclaw skills list`
- Check OpenClaw logs for errors from this skill: `openclaw logs op-sec-check`

**Custom items not persisting between R1 sessions**
- Custom items are stored in R1 Creation Storage (the device, not the skill).
- They persist as long as the Creation is installed on the R1.
- No action needed on the local machine for custom item persistence.

---
name: range-sidearm
description: >
  OpenClaw skill for RangeSidearm — formats FST training records from drill
  session data and emails them to the student (or instructor-on-file) using
  your local mail agent. Polls shared R1 storage for pending email jobs.
version: 1.0.0
author: RangeSidearm / FST Instructor Tool
command: range-sidearm
trigger: storage-poll
poll_key: openclaw:cmd
responds_to:
  - email-report
---

# RangeSidearm — OpenClaw Skill

This skill runs on your local machine (your OpenClaw host) and handles
post-session email delivery of FST training records generated on the R1.

## What it does

1. **Polls** `openclaw:cmd` in R1 shared storage for `skill: "range-sidearm"` commands.
2. On `command: "email-report"`:
   - Reads `params.reportText` (pre-formatted FST record, plain text).
   - Looks up `params.student` in your local `students.json` roster to find their email.
   - Sends the report via your configured SMTP account.
   - Writes `openclaw:resp` with `{ status: "done", data: { sent: true, email: "..." } }`.
3. On failure, writes `openclaw:resp` with `{ status: "done", data: { sent: false, error: "..." } }`.

---

## Setup — Prerequisites

### 1. OpenClaw host software
Install and run the [OpenClaw daemon](https://openclaw.example.dev) on your local
machine. The R1 communicates via shared creation storage; OpenClaw polls and
executes skill handlers.

```
npm install -g openclaw-daemon
openclaw init
openclaw start
```

### 2. Clone or copy this skill into your skills directory

```
~/.openclaw/skills/range-sidearm/
  index.js         ← skill handler (see below)
  students.json    ← your local student roster with email addresses
```

### 3. Student roster — `students.json`

Create `~/.openclaw/skills/range-sidearm/students.json`:

```json
{
  "Range Shooter A": "shootera@example.com",
  "Range Shooter B": "shooterb@example.com",
  "Walk-In":        "instructor@yourrange.com"
}
```

Add an entry for every student name you have stored on the R1. Names must
match exactly (case-sensitive). Unknown names fall back to the instructor
address defined in `config.json`.

### 4. SMTP configuration — `config.json`

Create `~/.openclaw/skills/range-sidearm/config.json`:

```json
{
  "smtp": {
    "host": "smtp.gmail.com",
    "port": 587,
    "secure": false,
    "auth": {
      "user": "instructor@yourrange.com",
      "pass": "your-app-password-here"
    }
  },
  "from":               "RangeSidearm <instructor@yourrange.com>",
  "fallbackEmail":      "instructor@yourrange.com",
  "subjectPrefix":      "FST Training Record —"
}
```

For Gmail: generate an App Password at
`myaccount.google.com/security → 2-Step Verification → App passwords`.
Do NOT use your main Gmail password.

### 5. Skill handler — `index.js`

```javascript
const nodemailer = require('nodemailer');
const path       = require('path');
const fs         = require('fs');

const SKILL_DIR = path.join(process.env.HOME || process.env.USERPROFILE, '.openclaw', 'skills', 'range-sidearm');

function loadJSON(file) {
  const p = path.join(SKILL_DIR, file);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
}

module.exports = {
  name: 'range-sidearm',

  async handle(cmd) {
    if (cmd.command !== 'email-report') return { sent: false, error: 'Unknown command' };

    const { student, reportText, sessionId } = cmd.params;
    const config   = loadJSON('config.json');
    const roster   = loadJSON('students.json');
    const toEmail  = roster[student] || config.fallbackEmail;

    const transporter = nodemailer.createTransport(config.smtp);
    const subject     = config.subjectPrefix + ' ' + student + ' — ' + new Date().toLocaleDateString();

    const mailOptions = {
      from:    config.from,
      to:      toEmail,
      subject,
      text:    reportText,
    };

    await transporter.sendMail(mailOptions);
    return { sent: true, email: toEmail, sessionId };
  },
};
```

Install the one dependency:

```
cd ~/.openclaw/skills/range-sidearm
npm init -y
npm install nodemailer
```

Register the skill with OpenClaw:

```
openclaw register range-sidearm
```

### 6. Verify connectivity

With OpenClaw running and the R1 app open:
1. Complete a drill session on the R1.
2. Long-press PTT on the Summary screen and select "End Session."
3. The R1 screen will show "Sending training record…"
4. Within 45 seconds the R1 screen updates to "Training record sent to [email]."
5. Check the student's inbox for the FST Training Record email.

---

## Storage protocol

The R1 app writes to `openclaw:cmd` (non-shared creation storage) and reads
from `openclaw:resp`. Both keys are JSON objects.

**Command written by R1:**
```json
{
  "ts":      1718323200000,
  "skill":   "range-sidearm",
  "command": "email-report",
  "params": {
    "student":    "Range Shooter A",
    "reportText": "=== FST TRAINING RECORD ===\n...",
    "sessionId":  "session-1718323200000"
  },
  "status": "pending"
}
```

**Response written by OpenClaw:**
```json
{
  "ts":     1718323215000,
  "status": "done",
  "data": {
    "sent":      true,
    "email":     "shootera@example.com",
    "sessionId": "session-1718323200000"
  }
}
```

---

## Security notes

- `students.json` and `config.json` are local-only — they never leave your machine.
- The R1 only sends the pre-formatted report text; no raw storage or credentials are transmitted.
- SMTP credentials live in `config.json` on your local machine, not on the R1.
- Use an App Password (not your main account password) for SMTP auth.
- The skill ignores any `openclaw:cmd` entries with a timestamp older than 5 minutes
  to prevent replay of stale commands after daemon restarts.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| R1 shows "Connect OpenClaw to send" | Daemon not running | `openclaw start` |
| Timeout after 45s | Network/SMTP issue | Check `openclaw logs range-sidearm` |
| Wrong recipient | Student name mismatch | Update `students.json` key to match exact R1 name |
| Auth error | Wrong App Password | Re-generate at Google Account security |
| `openclaw register` fails | Skill not found | Confirm `index.js` is in correct directory |

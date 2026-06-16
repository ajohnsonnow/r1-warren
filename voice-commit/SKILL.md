---
name: voice-commit
description: Hands-free git and CI workflow voice controller for the Rabbit R1. Speak git/CI commands and hear results — commit, push, status, PR management, test runs, and deploy, all voice-driven via OpenClaw.
version: 1.0.0
author: rabbit-r1-skillz
---

# VoiceCommit — OpenClaw Skill Setup

VoiceCommit routes voice commands from the R1 to your local machine via the **OpenClaw bridge**. The R1 app writes a command to shared storage; the OpenClaw skill daemon on your machine picks it up, runs the corresponding git/gh/CI command, and writes the result back.

---

## Prerequisites

- **OpenClaw** installed and running on your local machine
- **git** ≥ 2.39 in your PATH
- **GitHub CLI (`gh`)** ≥ 2.40 in your PATH, authenticated (`gh auth login`)
- Node.js ≥ 18 (the skill daemon is a Node script)
- Optional: a `test` npm script or a custom test runner command in your repo

---

## Installation

1. Copy the `voice-commit/` folder into your OpenClaw skills directory:
   ```
   cp -r voice-commit/ ~/.openclaw/skills/voice-commit/
   ```

2. Install dependencies:
   ```
   cd ~/.openclaw/skills/voice-commit
   npm install
   ```

3. Configure the skill (edit `config.json`):
   ```json
   {
     "repoPath": "/absolute/path/to/your/git/repo",
     "defaultBranch": "main",
     "testCommand": "npm test",
     "deployCommand": "npm run deploy",
     "ciProvider": "github",
     "prBaseBranch": "main"
   }
   ```

4. Start the OpenClaw daemon if it is not already running:
   ```
   openclaw start
   ```

---

## Supported commands (spoken on the R1)

| What you say | What runs locally |
|---|---|
| "status" | `git status` + `gh pr list --state open` count |
| "what changed" | `git diff --stat HEAD` summary |
| "commit [message]" | `git add -A && git commit -m "[message]"` |
| "commit" (no message) | LLM generates message from `git diff HEAD` |
| "push" | `git push origin <branch>` |
| "stash" | `git stash push -m "voice-stash"` |
| "open PR" | `gh pr create --fill --base <prBaseBranch>` |
| "merge [branch]" | `git merge [branch] --no-ff` |
| "run tests" | runs `testCommand` from config |
| "deploy" | runs `deployCommand` from config |
| "what's broken" | parses most recent CI run failures via `gh run view` |
| "suggest commit message" | sends diff to LLM, speaks the suggestion |
| "list commits" | `git log --oneline -15` → scroll list on R1 |
| "list PRs" | `gh pr list --state open` → scroll list on R1 |
| "list branches" | `git branch -a` → scroll list on R1 |

---

## OpenClaw skill API

The R1 app communicates via the shared storage bridge (`openclaw:cmd` / `openclaw:resp` keys). Each command payload has the shape:

```json
{
  "skill": "voice-commit",
  "command": "<command-name>",
  "params": { "...": "..." },
  "ts": 1718000000000,
  "status": "pending"
}
```

The daemon writes results back as:

```json
{
  "status": "done",
  "ts": 1718000000100,
  "data": {
    "branch": "feature/my-feature",
    "changedFiles": 3,
    "ciStatus": "pass",
    "output": "human-readable summary",
    "...": "command-specific fields"
  }
}
```

### Command-specific response fields

**git-status**
```json
{ "branch": "main", "changedFiles": 2, "ciStatus": "pass|fail|run|unknown", "openPRs": 1 }
```

**git-diff-summary**
```json
{ "summary": "3 files changed, +42 −7 lines. Modified: src/app.js, tests/app.test.js, README.md" }
```

**git-diff-raw**
```json
{ "diff": "<raw git diff output, max ~4000 chars>" }
```

**git-commit**
```json
{ "hash": "a3f2c1d", "output": "Committed a3f2c1d: fix auth token refresh" }
```

**git-push**
```json
{ "output": "Pushed main to origin. CI triggered." }
```

**git-stash**
```json
{ "output": "Stashed 2 changes." }
```

**gh-pr-create**
```json
{ "prNum": 42, "prUrl": "https://github.com/user/repo/pull/42", "output": "PR #42 opened." }
```

**git-merge**
```json
{ "branch": "main", "output": "Merged feature/login into main." }
```

**run-tests**
```json
{ "passed": true, "summary": "48 passed, 0 failed in 12.4s", "output": "<last 500 chars of test output>" }
```

**ci-failures**
```json
{ "failures": ["TestAuthLogin: expected 200 got 401", "TestDBConnect: timeout after 5s"] }
```

**deploy**
```json
{ "success": true, "output": "Deployed v1.4.2 to production in 38s." }
```

**git-log**
```json
{
  "commits": [
    { "hash": "a3f2c1d", "msg": "fix auth token refresh", "author": "alice", "date": "2h ago" }
  ]
}
```

**gh-pr-list**
```json
{
  "prs": [
    { "num": 42, "title": "Add dark mode", "state": "open", "author": "bob" }
  ]
}
```

**git-branches**
```json
{
  "branches": [
    { "name": "main", "current": true },
    { "name": "feature/dark-mode", "current": false }
  ]
}
```

---

## Security notes

- The skill runs shell commands in the configured `repoPath` only. It does not accept arbitrary shell input — commands are mapped to a fixed allowlist.
- Voice transcripts are never logged or transmitted beyond the local machine and the R1's LLM inference.
- The deploy and merge commands require long-press confirmation on the R1 before execution.
- `gh auth` credentials are managed by the GitHub CLI's system keychain — this skill does not store or handle tokens.

---

## Troubleshooting

**"OpenClaw not connected" on startup**
- Confirm OpenClaw daemon is running: `openclaw status`
- Verify `repoPath` in `config.json` points to a valid git repo

**Voice commands not recognized**
- Speak clearly and use the exact command words listed above
- Unknown commands fall through to the LLM for a best-guess response

**CI status always shows unknown**
- Ensure `gh` is authenticated and the repo is on GitHub
- For other CI providers, set `ciProvider` in config to `"circleci"` or `"gitlab"` and supply `ciToken`

**Tests timeout**
- Increase the `run-tests` timeout in the R1 app (default 120 seconds)
- Or adjust `testCommand` to a faster subset (e.g., `npm run test:unit`)

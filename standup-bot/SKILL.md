---
name: standup-bot
description: Daily standup recorder for the Rabbit R1. Speaks Yesterday / Today / Blockers, structures them with LLM, and posts the result to Slack, Discord, Email, Notion, or Clipboard via the OpenClaw bridge. Optionally pulls recent commits and PRs from GitHub to auto-populate the Yesterday section.
version: 1.0.0
author: rabbit-r1-skillz
---

# StandupBot — OpenClaw Skill Setup

StandupBot records your daily standup on the R1 via voice, structures it with the on-device LLM, then posts it to your team channel through the **OpenClaw bridge**. The R1 app writes the structured standup to shared storage; the OpenClaw skill on your machine reads it and dispatches to the configured destination.

---

## Prerequisites

- **OpenClaw** installed and running on your local machine
- **Node.js** >= 18 in your PATH
- One or more destination credentials (see per-destination setup below)
- Optional: **GitHub CLI (`gh`)** >= 2.40, authenticated, for auto-populating Yesterday from recent commits/PRs

---

## Installation

1. Copy the `standup-bot/` folder into your OpenClaw skills directory:

   ```
   cp -r standup-bot/ ~/.openclaw/skills/standup-bot/
   ```

2. Install dependencies:

   ```
   cd ~/.openclaw/skills/standup-bot
   npm install
   ```

3. Edit `config.json` with your credentials and preferences:

   ```json
   {
     "github": {
       "enabled": true,
       "repo": "owner/repo-name",
       "lookbackHours": 24
     },
     "slack": {
       "webhookUrl": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL"
     },
     "discord": {
       "webhookUrl": "https://discord.com/api/webhooks/YOUR/WEBHOOK/URL"
     },
     "email": {
       "to": "team@yourcompany.com",
       "from": "you@yourcompany.com",
       "smtpHost": "smtp.yourcompany.com",
       "smtpPort": 587,
       "smtpUser": "you@yourcompany.com",
       "smtpPass": "your-app-password"
     },
     "notion": {
       "token": "secret_your_notion_integration_token",
       "databaseId": "your-notion-database-id"
     }
   }
   ```

   Fields for destinations you do not use can be omitted.

4. Start the OpenClaw daemon if it is not already running:

   ```
   openclaw start
   ```

---

## Destination setup

### Slack

Create an incoming webhook for your standup channel at <https://api.slack.com/messaging/webhooks>. Paste the webhook URL into `config.json` under `slack.webhookUrl`.

### Discord

In your server, open **Channel Settings > Integrations > Webhooks**, create a webhook, and copy the URL into `config.json` under `discord.webhookUrl`.

### Email

Provide SMTP credentials for any standard mail server. For Gmail, create an App Password at <https://myaccount.google.com/apppasswords> and use that as `smtpPass`. Port 587 with STARTTLS is the default; set `smtpPort: 465` for SSL.

### Notion

1. Create an integration at <https://www.notion.so/my-integrations> and copy the token.
2. Share the target database with the integration.
3. Copy the database ID from its URL (the 32-character hex segment before the `?`).
4. Each standup is appended as a new page with properties: Date, Yesterday, Today, Blockers.

### Clipboard

No credentials required. The standup text is written to the system clipboard on the local machine using `pbcopy` (macOS), `xclip` / `xsel` (Linux), or `clip` (Windows). The R1 confirms when the clipboard has been populated.

---

## OpenClaw skill API

The R1 app communicates via the shared storage bridge (`openclaw:cmd` / `openclaw:resp`). Each command payload has the shape:

```json
{
  "skill": "standup-bot",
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
  "data": { "...": "..." }
}
```

### Commands

#### `post`

Post the structured standup to the configured destination.

Request params:
```json
{
  "destination": "slack",
  "text": "Here's my standup for Monday Jun 14, 2026:\n\nYESTERDAY: ...\n\nTODAY: ...\n\nBLOCKERS: ...",
  "date": "Monday Jun 14, 2026",
  "ts": "2026-06-14T09:15:00.000Z"
}
```

Success response:
```json
{ "posted": true, "destination": "slack", "url": "https://..." }
```

Error response:
```json
{ "error": "Slack webhook returned 400: channel_not_found" }
```

The `url` field is populated for Notion (page URL) and Slack/Discord (message permalink if available). It is `null` for email and clipboard.

#### `github-summary`

Fetch recent commits and open PRs to help pre-populate the Yesterday section.

Request params:
```json
{}
```

Success response:
```json
{
  "summary": "Merged PR #42 (Add dark mode). Pushed 3 commits to feature/auth-refresh: fix token expiry, add refresh endpoint, update tests."
}
```

If GitHub is not configured or `gh` is not authenticated, the skill returns:
```json
{ "summary": null }
```

The R1 app uses this summary as context when asking the LLM to structure the Yesterday section. It is never displayed directly to the user.

---

## Posted standup format

All destinations receive text in this format:

```
Here's my standup for Monday Jun 14, 2026:

YESTERDAY: Finished the auth token refresh implementation and merged PR #42.

TODAY: Writing unit tests for the refresh endpoint and reviewing PR #45.

BLOCKERS: None.
```

For Notion, each section (Yesterday, Today, Blockers) is stored as a separate property alongside the date, enabling filtering and dashboards.

---

## Time tracking and late flag

StandupBot records the post timestamp in history (last 30 days, stored on the R1). If the standup is posted after 10:30am local time, the R1 displays a "LATE" badge in the top bar and speaks a note after posting. No data is sent to your employer — the flag is for your own awareness only.

---

## Templates

Long-pressing PTT on the record screen opens the template manager. Long-pressing PTT in the template screen saves the current standup as a reusable template (named by date). Templates are stored locally on the R1 (up to 10). Loading a template pre-fills all three sections, which you can confirm or re-record individually before posting.

---

## Security notes

- Config credentials are stored in `config.json` on your local machine and never transmitted to the R1 or to Anthropic.
- The OpenClaw bridge uses local shared storage only — no internet connection between R1 and your machine other than the configured destination webhooks.
- Standup text is processed by the R1's on-device LLM for structuring. It is not sent to any external LLM API.
- SMTP passwords should be app-specific passwords, not your primary account password.
- Notion and Slack tokens should use the minimum required scopes (incoming webhook for Slack, insert-only for Notion).

---

## Troubleshooting

**"Post failed: Check OpenClaw connection"**
- Verify OpenClaw daemon is running: `openclaw status`
- Confirm the skill is registered: `openclaw skills list`

**Slack / Discord post silently drops**
- Test the webhook URL directly: `curl -X POST -H 'Content-type: application/json' --data '{"text":"test"}' YOUR_WEBHOOK_URL`
- Regenerate the webhook if it returns a 4xx status

**Email not sending**
- Confirm `smtpHost`, `smtpPort`, `smtpUser`, and `smtpPass` are correct
- For Gmail, ensure "Less secure app access" is off and you are using an App Password
- Check your firewall does not block outbound port 587 or 465

**GitHub summary always empty**
- Run `gh auth status` to confirm authentication
- Ensure `config.json` has the correct `repo` value in `owner/repo` format
- The lookback window defaults to 24 hours — increase `lookbackHours` if you work across multiple days before standup

**Notion page not appearing**
- Verify the integration is shared with the target database (Share > Invite)
- Check the `databaseId` matches the database URL exactly
- Confirm the integration token starts with `secret_`

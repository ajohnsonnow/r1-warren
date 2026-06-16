---
name: negotiation-coach
description: >
  NegotiationCoach — an AI negotiation practice app for the Rabbit R1. Simulates hardball
  counterparts across 11 real-world scenarios (salary, lease, car dealership, vendor pricing,
  and more) via PTT voice input with live tactic detection. Includes 6 technique drill modes
  with per-step LLM coaching feedback and a post-session debrief (strongest move, biggest gap,
  BATNA check, coach tip). Transcripts can be saved to your local machine via the OpenClaw bridge.
version: 1.0.0
author: rabbit-r1-skillz
---

# NegotiationCoach

NegotiationCoach is an AI negotiation coach that runs on the Rabbit R1. It plays the role of
a realistic counterpart — hiring manager, landlord, car salesperson, difficult colleague, and
more — while you practice your negotiation moves via voice. After each exchange the app detects
which tactic the counterpart just used and surfaces a live coaching insight. When you finish a
session, an LLM-powered debrief identifies your strongest move, your biggest gap, whether you
established a BATNA, and a tip for next time.

All AI generation uses the R1's built-in LLM via `PluginMessageHandler`. The OpenClaw bridge
is used for one purpose only: saving session transcripts to your local machine for self-review.
No external AI API key is required to run the app.

---

## Prerequisites

- **Node.js** >= 18 in your PATH (required only if you want transcript saving via OpenClaw)
- **OpenClaw daemon** installed and running on your local machine (for the `save-transcript`
  command; the negotiation practice itself works without it)

If you only want to practice negotiation and read coach analysis on the R1 screen, no
prerequisites are needed — the app is fully self-contained.

---

## Skill installation (OpenClaw — transcript saving only)

1. Copy the `negotiation-coach/` folder into your OpenClaw skills directory:

   ```
   cp -r negotiation-coach/ ~/.openclaw/skills/negotiation-coach/
   ```

2. Install dependencies:

   ```
   cd ~/.openclaw/skills/negotiation-coach
   npm install
   ```

3. Optionally create `config.json` with your preferences (see Configuration below).

4. Ensure the OpenClaw daemon is running:

   ```
   openclaw start
   ```

5. Verify the skill is registered:

   ```
   openclaw skills list
   ```

---

## Screens and navigation

NegotiationCoach has seven screens. All navigation uses the R1's hardware buttons.

| Screen | What it shows |
|---|---|
| **Scenario Select** | Scrollable list of 11 scenarios. Active item highlighted in blue. |
| **Drill Select** | Scrollable list of 6 technique drills. Active item highlighted in green. |
| **Arena** | Live negotiation session: counterpart text, tactic tag, coach insight strip, stage pill (OPENING / EXPLORATION / BARGAINING / CLOSE), exchange counter. |
| **Listening** | Full-screen PTT capture indicator with animated ring. |
| **Coach Analysis** | Post-session debrief: Strongest Move, Biggest Gap, BATNA Check, Coach Tip. |
| **Drill Active** | Single drill step: coach prompt above, LLM feedback below, step counter in header. |
| **Transcript Review** | Scrollable log of the full session, colour-coded YOU / COUNTERPART with inline tactic tags. |

### Button map

| Button event | Scenario Select | Arena | Drill Active | Coach Analysis | Transcript Review |
|---|---|---|---|---|---|
| **PTT (sideClick)** | Start session | Start listening | Start listening | Start new session | Save transcript via OpenClaw |
| **Long-press start** | Open drill list | Toggle inline coach insight | End drill | Back to scenario list | Back to previous screen |
| **Long-press end** | — | Stop recording (if listening) | Stop recording | — | — |
| **Scroll down** | Next scenario | Show full coach analysis | Skip step | New scenario | Scroll down |
| **Scroll up** | Previous scenario | Toggle coach insight panel | Back to drill list | View transcript | Scroll up |

---

## How a negotiation session works

1. **Scenario selection.** The user scrolls to a scenario and presses PTT. Each scenario ships
   with a detailed character brief describing the counterpart's role, hidden ceiling, and the
   tactics they are instructed to use.

2. **Opening.** The app delivers the counterpart's scripted opening statement via TTS and
   displays it on screen. The stage pill shows OPENING.

3. **User turn.** The LED turns green and the cue label reads YOUR TURN. The user presses PTT,
   speaks their position or offer, and releases PTT.

4. **STT transcription.** `CreationVoiceHandler` captures audio. The result arrives as an
   `sttEnded` plugin message with a `transcript` field. Empty results prompt the user to retry.

5. **Counterpart response.** The app builds a prompt from the scenario's character brief, the
   last 8 turns of conversation history, the current negotiation stage, and the user's
   statement. The R1 LLM responds as the counterpart in 2–4 sentences using one or two tactics
   naturally. The response is displayed and spoken via TTS.

6. **Tactic detection.** The app scans the counterpart's response against a pattern library
   (see Tactics section below). If a tactic is detected, its tag flashes on screen for 3.5
   seconds, the LED blinks red briefly, and the cue bar updates to note the tactic.

7. **Background coaching insight.** While the tactic tag is visible, the app fires a
   low-priority LLM call asking for a single-sentence tactical counter. This insight is stored
   and can be revealed by the user at any time by scrolling up or long-pressing — it never
   interrupts the flow.

8. **Stage progression.** The stage pill advances (OPENING → EXPLORATION → BARGAINING → CLOSE)
   roughly every two exchanges. Each scenario can define a custom stage sequence.

9. **Coach analysis.** After at least two exchanges, scrolling down from the arena or pressing
   PTT on the Coach screen triggers a structured LLM debrief. The prompt asks for JSON with
   four keys and extracts them into the four coach cards.

10. **Transcript review.** From the Coach Analysis screen, scrolling up opens the Transcript
    Review screen. Each turn is colour-coded; counterpart turns with a detected tactic show an
    inline tactic tag.

---

## Scenarios

| # | ID | Counterpart role | Key tension |
|---|---|---|---|
| 1 | `salary-initial` | Hiring manager | Counter a $82K offer when the real ceiling is $92K |
| 2 | `salary-counter` | Hiring manager | Handle hard push-back after your counter; nibbling after concession |
| 3 | `perf-review` | Direct manager | 15% raise request vs. 4% budget; stretch-goal deflection |
| 4 | `freelance-rate` | Client | 30% rate increase; threat to shop around |
| 5 | `colleague-conflict` | Coworker | Passive undermining and defensive deflection |
| 6 | `end-relationship` | Vendor | Retention tactics, contract terms, "one more chance" |
| 7 | `boundary-difficult` | Difficult person | Guilt-tripping, persistence, "just this once" |
| 8 | `landlord-lease` | Landlord | 12% rent increase; scarcity framing; hidden 18-month concession |
| 9 | `car-dealership` | Car salesperson | MSRP anchor, monthly-payment reframe, manager stall, add-on bundling |
| 10 | `vendor-pricing` | SaaS sales rep | $48K ask; value-based pricing defence; multi-year decoy |
| 11 | `family-conversation` | Family member | Emotionally charged objection to a major life decision |

Each scenario includes a scripted opening statement and a hidden ceiling or concession point
that the counterpart will reveal only under genuine pressure.

---

## Technique drills

Drills bypass the full scenario and focus on a single technique across 3–5 exercises. After
each exercise the user speaks their attempt and receives per-step LLM feedback (what they did
well, one concrete improvement, under 40 words). Steps advance automatically after feedback.

| Drill | Steps | Focus |
|---|---|---|
| **Anchoring** | 5 | Set the first number boldly; re-anchor after a lowball; deflect the "range" question |
| **Strategic Silence** | 3 | Hold silence after an ask; respond to filler concessions; survive mutual silence |
| **BATNA Framing** | 4 | Articulate a BATNA; imply alternatives; respond to a bluff call; manufacture optionality |
| **Counter Good Cop / Bad Cop** | 3 | Name the tactic; resist authority pressure; expose the false constraint |
| **Counter Nibbling** | 3 | Block a post-close nibble; counter a stacked nibble; bundle them back |
| **Mirror and Label** | 3 | Mirror the last 3 words; label the emotion with "It seems like…"; chain mirror → label → calibrated question |

---

## OpenClaw skill API

The R1 app communicates via the shared storage bridge (`openclaw:cmd` / `openclaw:resp`).
All commands use this envelope:

```json
{
  "skill": "negotiation-coach",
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

#### `save-transcript`

Save the current session transcript to a file on your local machine.

Request params:

```json
{
  "scenario": "Salary — Initial Offer",
  "exchanges": 7,
  "transcript": "YOU: I was expecting something closer to $92,000...\nTHEM: I hear you, but our band tops out at $86,000...",
  "savedAt": "2026-06-14T09:32:11.000Z"
}
```

Success response:

```json
{ "saved": true, "path": "/Users/you/negotiation-sessions/2026-06-14T09-32-11-salary-initial.txt" }
```

Error response:

```json
{ "error": "Could not write file: permission denied" }
```

The skill writes plain text files named `{savedAt}-{scenarioId}.txt` into
`~/negotiation-sessions/` by default. Override the output directory with `outputDir` in
`config.json`.

**Note:** `ocReceive` is not used by this app. All incoming data from the R1 OS (STT results
and LLM responses) arrives via `window.onPluginMessage`. There is no polling timeout to
configure on the skill side.

---

## Response shapes

### LLM calls

The app makes three categories of LLM calls, all via `PluginMessageHandler.postMessage`:

**Counterpart response** (blocking, 28 s timeout)

Prompt contains: scenario character brief, stage, exchange number, last 8 turns, user
statement. Expected output: 2–4 sentences in character, no labels.

**Background coaching insight** (non-blocking, 18 s timeout, skipped if LLM is busy)

Prompt contains: scenario name, stage, detected tactic, last user statement, counterpart
response. Expected output: exactly one sentence (max 18 words) starting with the tactical
action.

**Coach analysis debrief** (blocking, 30 s timeout)

Prompt instructs the LLM to return JSON with these four keys:

```json
{
  "strongestMove": "One sentence on the most effective thing the negotiator did.",
  "biggestGap": "One sentence on the most costly mistake with a concrete fix.",
  "batnaCheck": "One sentence on whether a BATNA was established and what to change.",
  "coachTip": "One actionable sentence for the next practice session on this scenario type."
}
```

If the JSON cannot be parsed, the app falls back to four hardcoded strings that remain
accurate for any scenario.

**Drill step feedback** (blocking, 20 s timeout)

Prompt contains: drill name, step prompt, skill focus, user's spoken response. Expected
output: 2–3 short sentences — what they did well (quoting their words), one improvement.

---

## Negotiation tactics detected

The app scans every counterpart response for these nine patterns and flashes the tag on screen:

| Tag | Trigger phrases (sample) |
|---|---|
| `ANCHORING` | "our offer is", "we can do", "that's the number", "we're thinking" |
| `FAKE AUTHORITY` | "check with my manager", "need approval", "above my level", "my boss" |
| `SCARCITY` | "other candidates", "someone else", "can't hold this", "limited time" |
| `NIBBLING` | "just one more", "while we're at it", "and also", "start date" |
| `GOOD COP` | "between us", "just between", "I want to help", "off the record" |
| `MINIMIZE` | "reading too much", "not a big deal", "everyone does", "that's normal" |
| `GUILT TRIP` | "thought we were closer", "after everything", "disappointed", "hurt me" |
| `DEFLECT` | "market data", "industry standard", "what the market", "typical range" |
| `SILENCE FILL` | "...", "hmm", "let me think", "well maybe", "or we could" |

Detection is case-insensitive substring matching against the full counterpart response. The
first matching pattern wins. Detected tactics are stored in the transcript and listed in the
coach analysis prompt so the debrief can reference them.

When a tactic is detected, the app also generates a deterministic fallback coaching insight
(no LLM call required) in case the background LLM slot is busy:

| Tactic | Deterministic fallback insight |
|---|---|
| `ANCHORING` | Counter the anchor immediately with your number and a specific rationale. |
| `FAKE AUTHORITY` | Match their authority move: "I also need to confirm with my team." |
| `SCARCITY` | Call the scarcity: "I appreciate the urgency, but I need a day to evaluate all my options." |
| `NIBBLING` | Bundle the nibble back: "Let's reopen the full package and settle everything together." |
| `GOOD COP` | Recognize the Good Cop pattern. Keep your anchor; don't reward the flattery. |
| `MINIMIZE` | Name what happened: "I don't think I'm overstating it — here's the specific impact." |
| `GUILT TRIP` | Acknowledge the emotion, then redirect: "I hear you, and I want a good outcome for both of us." |
| `DEFLECT` | Ask for the actual source: "Can you share that market data? I'd like to review it." |

---

## Storage keys

Session history is stored on the R1 device under `creationStorage.plain` (per-pluginId
isolation, not bypassable from JS).

| Key | Contents |
|---|---|
| `negotiation-coach:sessions` | Array of up to 20 most recent session records, newest first. Each record: `{ date, scenario, exchanges, analysis: { strongestMove, biggestGap, batnaCheck, coachTip } }` |

No session transcripts are persisted on the R1 — only the structured analysis. Full
transcripts must be saved to your machine via the `save-transcript` OpenClaw command if
you want to review them later.

---

## Configuration

Create `config.json` in `~/.openclaw/skills/negotiation-coach/`:

```json
{
  "outputDir": "~/negotiation-sessions",
  "negotiationStyle": "aggressive"
}
```

| Key | Values | Default | Effect |
|---|---|---|---|
| `outputDir` | Any writable path | `~/negotiation-sessions` | Directory where `save-transcript` writes files |
| `negotiationStyle` | `aggressive` / `moderate` / `collaborative` | `aggressive` | Appended to every counterpart system prompt. Aggressive = counterpart pushes harder, concedes less, uses more tactics. Collaborative = realistic but gentler; good for beginners. |

`negotiationStyle` is the only tunable that changes counterpart behaviour without editing
scenario definitions. It works by appending a style modifier to the character brief before
each LLM call:

- **aggressive** — "Push hard. Concede only when the negotiator uses a specific, well-reasoned counter. Use at least two tactics per response."
- **moderate** — "Be realistic and firm but reasonable. Use one tactic per response."
- **collaborative** — "Be professional and somewhat cooperative. Aim for a mutually acceptable outcome. Use tactics sparingly."

No `LLM_API_KEY` is needed. All inference runs on the R1's built-in LLM.

---

## Security notes

- All conversation data stays on the R1 and your local machine. Nothing is sent to an external
  AI API.
- Session transcripts written by `save-transcript` are plain text files on your local
  filesystem. Protect the output directory if the sessions contain sensitive salary or
  personal information.
- The OpenClaw bridge uses local shared storage only — no internet traffic between the R1
  and your machine beyond what OpenClaw itself initiates.
- Scenario character briefs are bundled in `index.html` and do not include any personal
  data. They are not user-configurable without editing the source.
- The lethal-trifecta risk (private data + untrusted external content + outbound comms) does
  not apply: LLM prompts are constructed entirely from the user's own spoken statements and
  the app's built-in briefs. No web content is fetched or injected into prompts.

---

## Troubleshooting

**"Save failed: Check OpenClaw connection"**

- Verify the daemon is running: `openclaw status`
- Confirm the skill is registered: `openclaw skills list`
- Restart the daemon: `openclaw restart`

**Counterpart response is always the fallback ("That's something to consider…")**

- The R1 LLM request timed out (28 s limit). This can happen if the device is under load.
- Try shorter exchanges: keep your spoken input under 30 seconds.
- Ensure the Creation is in the foreground — the R1 has no background processing.

**Tactic tags never appear**

- Tactic detection uses substring matching against the counterpart's raw LLM output.
  On collaborative style, fewer tactics are used and detection fires less often.
- Switch `negotiationStyle` to `aggressive` in `config.json` for more frequent tactic use.

**Coach analysis cards all show "Analyzing…" and never update**

- The debrief LLM call has a 30 s timeout. If it expires, all four cards fill from the
  hardcoded fallback strings. If the cards stay blank, the session had fewer than two
  exchanges — make at least one PTT exchange before triggering analysis.

**Drill feedback does not advance to the next step**

- Feedback is spoken via TTS and then the app waits 1 s before advancing. If TTS is slow
  (estimated by character count), the wait may feel long. The step will advance automatically;
  do not press PTT again during playback.

**STT always returns empty**

- `CreationVoiceHandler` requires HTTPS. Confirm the Creation is being served over HTTPS.
- Speak clearly within 1 metre of the R1's microphone. Background noise degrades STT.
- The R1 STT system requires an active internet connection on the device.

---
name: medication-guard
description: Voice-first medication reminder, interaction checker, and dose logger for the Rabbit R1. Speaks reminders at scheduled times, logs doses, checks drug interactions via the onboard LLM, and provides a weekly adherence report.
version: 1.0.0
author: rabbit-r1-skillz
---

# MedicationGuard — Setup Guide

MedicationGuard is a self-contained R1 Creation. It does **not** require OpenClaw or any local skill daemon for core functionality. All medication data is stored on-device via the R1 Creations storage API. Drug interaction checks run through the R1's onboard LLM.

---

## Important Disclaimer

**MedicationGuard is NOT a medical device.**

- It does not provide medical advice.
- Always follow your doctor's or pharmacist's instructions.
- For any clinical questions — dosing, interactions, missed doses — consult a licensed pharmacist or physician.
- The interaction check feature uses an AI language model and may produce errors. Always verify with a professional.

---

## Quick Start

1. Open MedicationGuard on your R1.
2. Scroll to open the menu and select **Add Med**.
3. Press PTT and speak the medication name (e.g. "Lisinopril").
4. Press PTT again and speak the dose (e.g. "10 milligrams").
5. Scroll to set times-per-day and first dose time. Hold PTT to save.
6. Repeat for each medication.

---

## Core features

### Voice commands (press PTT from home screen)

| Say | Result |
|---|---|
| "What am I due for?" | Spoken summary of next scheduled dose and remaining today |
| "How many today?" | Count of doses taken vs. total today |
| "Taken" / "Done" / "Yes" | Marks the active overdue/due dose as taken |
| "How am I doing?" | Triggers the weekly adherence report (spoken) |
| "Does my medication interact with ibuprofen?" | Opens the interaction check |
| Any other question | Sent to the R1 LLM with your medication list as context |

### Dose reminders

- LED pulses amber when a dose is due (within 2 minutes of scheduled time).
- Spoken reminder: "Time for your [med], [dose]. This is dose N of M for today."
- Press PTT to mark taken. Scroll to snooze 15 minutes. Hold PTT to skip.
- If a dose is not logged within 90 minutes, it is automatically marked missed.

### Emergency card

- Hold PTT from the home screen to speak and display your full medication list.
- Designed for emergency responders. Shows all active meds with dose and frequency.
- Not a substitute for a physical medication card or MedicAlert bracelet.

### Interaction check

1. Press PTT from home and say "does [drug] interact with my medications?"
   — OR — open Menu → **Check Interaction** and speak any drug name.
2. The R1 LLM cross-references your medication list and returns a SAFE / CAUTION / DANGER verdict.
3. Always confirm interactions with your pharmacist before acting on the result.

### Weekly adherence report

- Tracks doses taken vs. expected for the past 7 days.
- Open via Menu → **Weekly Report** or say "how am I doing?".
- Reports the adherence percentage and lists specific missed doses.

---

## Controls

| Action | Result |
|---|---|
| PTT (single press) | Open voice query (home) / speak field (add) / confirm taken (reminder) |
| Hold PTT | Emergency card (home) / save med (add) / skip dose (reminder) |
| Scroll up/down | Open menu (home) / adjust field (add/sched) / snooze (reminder) |
| Scroll (in menu) | Navigate menu items |
| PTT (in menu) | Select item |
| Hold PTT (in menu) | Close menu |

---

## Data storage

All data is stored locally on the R1 device via the Creations storage API. No data is sent to external servers beyond what the R1 LLM requires for interaction checks (medication names only).

| Storage key | Contents |
|---|---|
| `mg:meds` | Medication list (name, dose, schedule) |
| `mg:dose-log` | Rolling 30-day dose log (taken/missed/skipped) |
| `mg:interact-log` | Recent interaction check queries |

---

## Limitations

- Maximum 12 medications supported.
- Dose log retains 30 days of history.
- The R1 does not have a persistent background process. Reminders fire when the Creation is open. For reminders while the Creation is closed, pair with an external alarm app on your phone.
- Interaction checks require the R1 LLM to be available (internet connection).
- The app does not detect refills, expiry dates, or prescription changes.
- PTT hold triggers the emergency card — be mindful in casual use.

---

## Optional: OpenClaw integration (advanced)

The core app does not require OpenClaw. If you want to extend MedicationGuard with features that need your local machine (e.g., syncing to a home server, exporting logs, or fetching pharmacy refill reminders), you can add an OpenClaw skill.

The R1 app writes pending commands to `openclaw:cmd` shared storage using `R1.ocSend('medication-guard', 'command', params)`. Build a local Node.js skill daemon that watches this key and writes results to `openclaw:resp`.

Potential extended commands:

| Command | Description |
|---|---|
| `export-log` | Export the dose log as CSV to your local machine |
| `sync-meds` | Pull a medication list from a local JSON file |
| `refill-check` | Check a local pharmacy API for refill status |
| `backup` | Write full medication data to a dated file |

See the OpenClaw documentation at `~/.openclaw/docs/skill-api.md` for the bridge protocol.

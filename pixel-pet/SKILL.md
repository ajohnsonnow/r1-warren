---
name: pixel-pet
description: PixelPet — a virtual pet for the Rabbit R1 with AI-generated reactions, story moments, and evolution narration via the R1 built-in LLM
version: 1.1.0
author: rabbit-r1-skillz
---

# PixelPet

PixelPet is a fully self-contained virtual pet Creation for the Rabbit R1. It uses the **R1 built-in LLM** for three optional generative features:

1. **Camera reaction** — AI describes what your pet sees in the environment, in character (double long-press PTT)
2. **Story moments** — short narrative vignettes triggered by scrolling up on the main screen
3. **Evolution narration** — a single poetic sentence spoken when your pet evolves

All three features degrade gracefully with offline fallbacks if the LLM is unavailable. The pet fully functions without AI — stats, evolution, sleep, and all interactions work entirely offline.

No OpenClaw, no external services, and no local setup required.

---

## How AI generation works

PixelPet calls `R1.sendToLLM(prompt, { speak: false })` for all text generation, then displays the result in the UI and passes it to `speak()` for TTS. This is the standard R1 built-in LLM API — it works on any R1 device without additional configuration.

### Camera reaction prompt

```
You are {petName}, a {evoName} {type.name} ({type.trait}).
You are currently {mood}. Your owner just pointed you at their surroundings.
Describe in ONE vivid, in-character sentence (max 20 words) what you see and how you feel about it.
Be funny, dramatic, or mysterious depending on your personality.
Example for Void Dragon: "The void dragon peers into your kitchen with ancient, bored eyes."
```

### Story moment prompt

```
Write a tiny, vivid story moment (3–5 sentences) featuring {petName},
a {evoName} {type.name} who is {type.trait}.
Current mood: {mood}. Wisdom level: {wisdom}.
Make it delightful, surprising, and full of personality.
No dialogue tags. Present tense. No summary sentence at the end.
```

### Evolution narration prompt

```
Write one powerful, poetic sentence about {petName} evolving into {evoName}.
Pet type: {type.name} ({type.trait}).
Make it feel monumental and slightly weird.
```

---

## Offline behavior

If `R1.sendToLLM` throws or returns empty, PixelPet falls back to:

- **Camera reaction**: hardcoded personality-appropriate one-liners per pet type
- **Story moments**: curated offline story pool (2 stories per pet type, rotated)
- **Evolution narration**: silent (TTS announcement still plays without AI flavor)

No error state is shown to the user — the pet continues functioning normally.

---

## Security notes

- PixelPet does not send any personal data, credentials, or device identifiers to the LLM
- All prompts are constructed entirely from in-app state (pet name, mood, wisdom level)
- The pet name is randomly generated at hatch — it is not the user's real name

---
name: serendipity
description: >
  Pocket oracle for the Rabbit R1. Shake to receive a serendipitous item
  from one of nine categories: creative prompt, weird fact, micro-challenge,
  philosophical question, random recipe, song recommendation, inspiration,
  hidden gem, or a surprise pick. Uses the R1 built-in LLM for all generation.
version: 2.0.0
author: rabbit-r1-skillz
---

# Serendipity

## What this skill does

Serendipity delivers one genuinely surprising and delightful item each time
you shake the R1. You choose a category by scrolling, then shake to generate.
All text generation runs through the R1's built-in LLM via `PluginMessageHandler`.

## Content categories

| Category ID        | What the AI generates                               |
|--------------------|-----------------------------------------------------|
| `creative`         | Writing prompt, art concept, or song idea           |
| `weird-fact`       | Unusual historical, scientific, or cultural fact    |
| `micro-challenge`  | 10-minute actionable challenge                      |
| `philosophy`       | A thought-provoking question                        |
| `recipe`           | A dish using user-described ingredients (via STT)   |
| `song`             | A specific song recommendation with reason          |
| `inspiration`      | A quote from an unexpected source                   |
| `hidden-gem`       | Obscure film, game, book, or digital discovery      |
| `surprise`         | Randomly picks one of the above categories          |

## Controls

| Action              | What it does                                        |
|---------------------|-----------------------------------------------------|
| Scroll up/down      | Cycle through categories (idle screen)              |
| Shake               | Generate an item in the selected category           |
| PTT (single tap)    | "Tell me more" — expands the current result         |
| PTT (double tap)    | Save current item to favorites                      |
| PTT (long press)    | Read aloud for sharing; or enter history browse     |
| Scroll (result)     | Up → history browse; Down → back to idle            |

## Recipe category

When you select Random Recipe and shake, the R1 starts listening via STT.
Describe what ingredients you have; press PTT to stop recording. Serendipity
generates a recipe tailored to your ingredients. If no speech is detected, a
random recipe is generated instead.

## Storage

| Key                    | Contents                              |
|------------------------|---------------------------------------|
| `serendipity:history`  | Last 20 generated items               |
| `serendipity:favorites`| Up to 50 starred items                |
| `serendipity:cat-index`| Last selected category index          |

## Privacy note

Prompts contain no personally identifiable information. For the Random Recipe
category, the user's spoken ingredient list is included in the prompt and is
not stored anywhere beyond the single generation request.

## Troubleshooting

- **Empty or no response**: The R1 LLM may be busy or unavailable. Shake again.
- **Recipe STT not working**: The R1 voice handler may not be available in your
  firmware version. Serendipity will generate a random recipe without ingredient
  input as a fallback.

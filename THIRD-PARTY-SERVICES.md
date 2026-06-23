# Third-Party Services

Creations in this library call external APIs at runtime (from the user's R1 device). The calls happen only when the user actively uses the relevant Creation. No API keys are bundled — all endpoints listed here are free/open or key-optional.

---

## Weather & Environment

| Service | Creations | ToS / Attribution | Data sent |
|---|---|---|---|
| [Open-Meteo](https://open-meteo.com) | weather-watch, aurora-art, astronomy-tonight, air-quality-r1, + others | CC BY 4.0 — **attribution required** ("Weather data by Open-Meteo") | GPS coordinates |
| [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) | location-based apps | CC BY 4.0 | City name |

## Finance & Crypto

| Service | Creations | ToS / Attribution | Notes |
|---|---|---|---|
| [CoinGecko API](https://www.coingecko.com/en/api) | crypto-tracker, coin-flip-r1 | Free tier — attribution encouraged | Data is informational only, not financial advice |
| [Exchange Rate API](https://exchangerate-api.com) | currency-converter | Free tier ToS | |

## Language & Text

| Service | Creations | ToS / Attribution | Notes |
|---|---|---|---|
| [PoetryDB](https://poetrydb.org) | poem-reciter | Open / MIT | Public domain poems |
| [Open Library API](https://openlibrary.org/developers/api) | book-club | Open access | |
| [Quotable API](https://github.com/lukePeavey/quotable) | quote-of-day | MIT | |
| [DictionaryAPI](https://dictionaryapi.dev) | word-wizardry | Open | |
| [Numbers API](https://numbersapi.com) | fun-facts, date-facts | Free tier | |

## Science & Knowledge

| Service | Creations | ToS / Attribution | Notes |
|---|---|---|---|
| [Open Trivia DB](https://opentdb.com) | capital-quiz, trivia apps | CC BY 4.0 | |
| [Chuck Norris API](https://api.chucknorris.io) | chuck-norris | Open | |
| [Advice Slip API](https://api.adviceslip.com) | advice-slip | Open | |
| [Bored API](https://www.boredapi.com) | boredom-buster | Open | |

## Images & Media

| Service | Creations | ToS / Attribution | Notes |
|---|---|---|---|
| [pollinations.ai](https://pollinations.ai) | art-daily, ambient-composer, aurora-art, + ~9 others | MIT/open — **no key required** | Image prompts are sent to pollinations.ai servers. No PII is included in prompts by design, but avoid entering personal information as image prompts. |
| [Unsplash API](https://unsplash.com/developers) | background apps | ToS: attribution required ("Photo by [name] on Unsplash") | |

## Health & Safety

| Service | Creations | ToS / Attribution | Notes |
|---|---|---|---|
| [988 Suicide & Crisis Lifeline](https://988lifeline.org) | crisis-companion, mental-health-911 | Public resource | US only — international: [findahelpline.com](https://findahelpline.com) |

---

## General notes

- No API key is bundled in any Creation. All endpoints here are free-tier or fully open.
- Creations do not transmit personal health, financial, or identification data to these services.
- Open-Meteo requires attribution. If you redistribute Creations that use it, include "Weather data by Open-Meteo" in the app UI.
- pollinations.ai-generated images are considered CC0/open by the service; icon assets in this repo generated via pollinations.ai are credited in LICENSE-ASSETS.md.

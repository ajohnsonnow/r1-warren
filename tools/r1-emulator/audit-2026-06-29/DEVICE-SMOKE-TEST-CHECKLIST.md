# Device Smoke-Test Checklist — 2026-06-29

These claims CANNOT be verified in the emulator and require a physical R1. Confirm each on-device before shipping.

## DEVICE-ONLY apps (0) + any app with device caveats (879 total)

| slug | category | grade | device-only caveats |
|---|---|---|---|
| `20-questions` | games | SHIP | LLM subject selection quality and consistency; LLM yes/no answer accuracy (may leak or hallucinate subject); S |
| `2048-r1` | games | FIX | LED color feedback (R1.setLED) and TTS (CreationAudioHandler) not verifiable in emulator |
| `absurd-inventions` | fun | SHIP-INFRA | real LLM response quality and creativity cannot be verified in emulator |
| `absurdity-scale` | audio | SHIP-INFRA | STT transcription accuracy for user reasoning cannot be verified in emulator |
| `accel-test` | fun | SHIP | accelerometer signal quality, magnitude range, and real shake detection cannot be verified without physical de |
| `active-listen` | learning | SHIP-INFRA | STT transcription accuracy, real speech recognition, LLM comprehension analysis quality cannot be verified in  |
| `advice-slip` | fun | SHIP | Real speech synthesis quality cannot be verified in emulator |
| `affirmation-alarm` | wellness | FIX | Real time-based alarm triggering requires device clock; alarm will only fire at exact minute match (line 118 u |
| `affirmation-loop` | audio | SHIP | Speech synthesis accuracy depends on device TTS; ambient audio quality unverifiable; actual device will play a |
| `age-calculator` | fun | SHIP | STT accuracy depends on device speech-to-text quality; date parsing heuristics (month name, day, year extracti |
| `age-in-months` | fun | SHIP | STT transcript quality determines whether JS Date() can parse the spoken date; unusual phrasing may yield NaN  |
| `ai-sommelier` | fun | SHIP-INFRA | Camera capture quality and wine label readability depend on real device hardware; LLM JSON parsing quality dep |
| `air-guitar-judge` | audio | SHIP | Real accelerometer data quality and motion intensity thresholds depend on device hardware; LLM response qualit |
| `airhorn` | fun | SHIP | Actual horn loudness and frequency response depend on device speaker hardware; Web Audio synthesis will output |
| `allergy-log` | health | FIX | real STT transcript accuracy of symptom dictation; real TTS playback (once speak() bug fixed); optional double |
| `allergy-voice-card` | games | SHIP | STT transcription accuracy of spoken allergies; LLM translation correctness/quality across 8 languages (safety |
| `alter-ego` | fun | SHIP-INFRA | Real LLM response quality and STT transcript accuracy cannot be verified in emulator |
| `ambient-composer` | audio | SHIP | Actual audio output quality, pentatonic harmony perception, and Web Audio Context behavior on real R1 device c |
| `ambient-iq` | audio | SHIP-INFRA | Camera capture quality determines LLM scoring accuracy; ocSend/ocReceive requires ambient-iq OpenClaw skill ru |
| `ambient-oracle` | creative | SHIP-INFRA | TTS output quality (window.creation.speak) unverifiable in emulator; Accelerometer-reactive audio mixing requi |
| `anagram-finder` | fun | SHIP | Real STT transcript accuracy and device microphone quality cannot be verified |
| `ancestor-wisdom` | fun | FIX | TTS (speak()) quality and readout of full quote+context unverifiable in emulator; LED blink feedback (R1.blink |
| `animal-kingdom` | fun | SHIP | LLM response quality and STT accuracy are device-only; emulator mocks both bridges; LED blink feedback (index. |
| `animation-frame-chart` | creative | SHIP | STT accuracy for spoken FPS values (twenty-four/thirty/sixty) cannot be verified in emulator; Speech feedback  |
| `anxiety-hamster` | wellness | SHIP | Real accelerometer signal drives frantic level — emulator fires devicemotion with mock values only; LLM respon |
| `api-rate-limit-planner` | fun | SHIP | STT accuracy depends on device speech-to-text; emulator mocks this |
| `api-tester-r1` | fun | SHIP | Network fetch accuracy depends on real device connectivity; emulator mocks fetch |
| `apology-craft` | fun | SHIP | STT (CreationVoiceHandler postMessage start/stop) requires device R1 STT bridge — emulator stubs with empty tr |
| `apology-generator` | fun | SHIP | STT accuracy and LLM generation quality depend on real device; emulator mocks both. Apology tone/quality canno |
| `aqua-dose` | health | SHIP | STT accuracy for numeric input depends on device; emulator mocks this |
| `argument-settler` | vision | SHIP | LLM answer quality and formatting depend on real Claude API response; mock returns constant JSON in emulator;  |
| `art-appraiser` | creative | SHIP | Real camera capture quality and device LLM vision capability unverifiable; LLM critique tone and accuracy depe |
| `art-daily` | creative | FIX | LLM description quality and accuracy unverifiable; Real ARTIC API fetch behavior depends on actual network and |
| `aspect-ratio-scaler` | audio | FIX | Height field requires keyboard input unavailable on R1 device — height is effectively fixed at default/last-sa |
| `asteroids-r1` | games | SHIP | speak() TTS calls (wave announcements, lives remaining, game-over) depend on real R1 TTS; silent in non-R1 bro |
| `astral-chart` | creative | SHIP | LLM chart interpretation quality (R1 built-in); STT accuracy for birth date/time/city voice input; Shake gestu |
| `astro-daily` | games | FIX | STT birthdate parsing quality untestable in emulator; speak() TTS output untestable in emulator; LED blink fee |
| `astronomy-tonight` | games | SHIP | TTS quality of spoken object descriptions cannot be verified in emulator; Open-meteo and sunrise-sunset API re |
| `attention-test` | fun | SHIP-INFRA | speak() TTS voices each number aloud — emulator mocks silently; setLED() red/green feedback is physical LED on |
| `audio-frequency-chart` | audio | SHIP | Text-to-speech accuracy/quality depend on real device audio output |
| `audio-trim-calc` | audio | SHIP | Speech-to-text accuracy for MM:SS pattern unverifiable in emulator |
| `aurora-art` | creative | SHIP | Accelerometer signal quality determines visual variety — flat/stationary device shows static low-speed animati |
| `avatar-forge` | vision | FIX | Real portrait stylization requires external ML service (Replicate API or similar); emulator shows emoji mocks  |
| `bake-converter` | fun | SHIP | Real STT accuracy cannot be verified in emulator; regex parse is simple (handles '2.5' correctly but may fail  |
| `baking-ratio-scale` | audio | SHIP | Real STT accuracy cannot be verified in emulator; displayed percentages are correct ratios but user would veri |
| `balance-beam` | games | SHIP | Accelerometer tilt response quality depends on real device sensor signal and calibration; R1.speak() voice fee |
| `balance-trainer` | fun | SHIP-INFRA | devicemotion readings require real accelerometer — emulator synthetic events fired outside test window (state. |
| `band-name-gen` | fun | SHIP-INFRA | LLM response quality cannot be verified in emulator; app falls back to hardcoded genre-specific samples when L |
| `barcode-lookup` | vision | SHIP-INFRA | Camera capture and LLM barcode extraction are device-only; OpenFoodFacts fetch is public so it would work on d |
| `barometer-pressure-guide` | vision | SHIP | Real barometric pressure reading from device sensor cannot be verified in emulator; app uses manual scroll inp |
| `base-converter` | fun | SHIP | STT accuracy for number parsing (line 388) |
| `battle-buddy` | games | SHIP-INFRA | real STT accuracy of freeform relay/buddy parser (parseAndSaveRelay/parseAndSaveBuddy); TTS announcements (R1. |
| `battleship-r1` | games | FIX | Speech feedback (speak()) requires device TTS to confirm hits/misses audibly |
| `bead-pattern-scaler` | audio | SHIP | STT accuracy for dimension parsing (line 338); assumes 'to' separator in speech |
| `bearing-hunter` | games | SHIP | Compass/accelerometer accuracy cannot be verified in emulator — mock alpha=0 keeps heading fixed; real gamepla |
| `beat-sequencer` | audio | SHIP | Real audio synth quality (line 92-110); emulator plays mock tones only |
| `bedtime-story` | games | FIX | STT transcription accuracy for child name/animal/color input cannot be verified in emulator; LLM story quality |
| `beer-og-abv-calc` | fun | SHIP | STT accuracy for gravity value parsing (line 390); real IBU calculation is more complex in brewing science |
| `big-red-button` | fun | SHIP | Actual speaker output and tone quality are device-only; emulator AudioContext may be muted |
| `binaural-lab` | audio | FIX | Web Audio API stereo channel routing requires headphones to perceive binaural beat effect — cannot verify perc |
| `bird-call-id` | audio | SHIP-INFRA | Audio synthesis quality and bird-call realism depend on Web Audio API implementation; emulator cannot verify a |
| `blood-pressure-log` | health | FIX | TTS speak() value-readout is mocked in emu; on-device audio is the only feedback for the value being set |
| `bmi-calc` | health | SHIP | STT accuracy on device depends on real speech recognition; emulator mocks this with JSON message.; Real speake |
| `bmi-interactive` | learning | FIX | STT accuracy depends on device; emulator mocks it.; Speaker output quality depends on device audio. |
| `bmi-voice` | health | SHIP | Real STT transcription accuracy of spoken height/weight cannot be verified in emulator (CreationVoiceHandler m |
| `boardgame-shelf` | games | SHIP | LLM vision accuracy for game box identification cannot be verified in emulator; Camera capture quality and foc |
| `body-battery` | fun | SHIP-INFRA | CreationVoiceHandler.postMessage('start') at index.html:94,108 is bare (no try/catch, no window guard) — throw |
| `body-double` | fun | SHIP-INFRA | STT accuracy for multi-character spoken scene capture; LLM JSON parse fidelity for correctly splitting turns b |
| `body-fat-est` | fun | SHIP | STT accuracy and measurement parsing depend on device.; Speaker output quality depends on device audio. |
| `boiling-point-altitude` | outdoor | FIX | STT accuracy for spoken altitude numbers is device-only; emulator mocks transcript with fixed string |
| `book-catalog` | fun | SHIP | Camera capture quality and LLM book identification accuracy require real device; STT voice search (startSearch |
| `book-club` | fun | FIX | LLM response generation and quality depend on gateway backend; emulator cannot verify real LLM output.; STT ac |
| `book-pages-tracker` | fun | FIX | STT accuracy depends on device speech engine; 'page NNN' capture depends on user diction |
| `bpm-breathe` | audio | SHIP | Spotify track detection requires device Spotify plugin (mocked in emu as null); app falls back to 'free tempo' |
| `bpm-counter` | audio | SHIP | Real BPM accuracy depends on user tap timing and device CPU jitter (emulator has perfect clock); Spotify integ |
| `bpm-detector` | audio | SHIP | Tap timing accuracy depends on device clock and user tapping precision; emulator assumes perfect clock; 15-sec |
| `brain-logic-gates` | fun | SHIP | speak() TTS requires device CreationAudioHandler; silently no-ops in emulator |
| `brain-number-cracker` | fun | SHIP | STT accuracy is device-dependent; emulator provides mock transcript handling |
| `brain-riddle-vault` | games | SHIP | STT transcript accuracy cannot be verified in emulator; TTS speak() output quality unverifiable in emulator |
| `brain-word-scramble` | games | SHIP | STT accuracy and transcript quality cannot be verified in emulator; speak() TTS feedback requires real device  |
| `bread-baker-formula` | learning | SHIP | STT accuracy is device-dependent; bread type cycling works fully in emulator |
| `bread-master` | learning | SHIP-INFRA | Accelerometer not used (bundle declares uses_accel:true but code does not wire it); contrast fail on line 110  |
| `breakout-r1` | games | SHIP | LED color feedback (R1.setLED) unverifiable in emulator; TTS spoken cues (CreationAudioHandler) unverifiable i |
| `breakup-text-grader` | games | SHIP | STT accuracy for spoken breakup messages cannot be verified in emulator; LLM response format compliance: if mo |
| `breath-coach` | wellness | SHIP | R1.speak() TTS quality and pacing cannot be verified in emulator; Accelerometer chest-rhythm validation (Z-axi |
| `breath-metronome-biofeedback` | wellness | FIX | Accelerometer signal quality and actual breath detection accuracy must be verified on device; TTS speak() cade |
| `breath-pacer` | wellness | SHIP-INFRA | Device audio (tone playback) and LED control are mocked in emulator; only animation verified here. |
| `breath-trainer` | wellness | SHIP | speak() TTS phase announcements are device-only; fail silently in emulator; led() calls fail silently in emula |
| `breathing-box` | wellness | SHIP | R1.speak() TTS quality for phase announcements unverifiable in emulator; R1.setLED() LED color changes (blue/w |
| `breathing-pattern-timer` | wellness | FIX | TTS speak() calls for phase cues depend on device audio stack; Storage persistence (storageSet/storageGet) for |
| `brew-ratio` | fun | SHIP | STT accuracy is device-dependent; brew ratio math is deterministic and correct. |
| `bubble-level-game` | games | FIX | Real accelerometer/gyro signal required for gameplay — emulator injects zero motion so bubble stays centered;  |
| `budget-voice` | finance | SHIP-INFRA | STT accuracy and real speech-to-text parsing on device only; Real gateway endpoint availability for backend co |
| `bug-id` | fun | SHIP | Real camera capture quality and LLM identification accuracy are device-only; Image-to-LLM vision processing ca |
| `buncho` | fun | SHIP | Real audio synthesis quality for speak() messages |
| `bureaucracy-sim` | fun | SHIP | Real LLM response quality and comedic timing; Real STT accuracy for permit descriptions |
| `burp-rater` | fun | SHIP | Real LLM scoring creativity and humor quality; Actual burp audio not used (duration is synthetic); scoring is  |
| `burrow-knight` | games | SHIP | true tilt/accel control not present in code despite longDescription; actual scheme is scroll/click/longPress p |
| `business-name` | fun | SHIP-INFRA | LLM name quality and STT transcription accuracy are device/gateway-only; emulator uses hardcoded 5-name fallba |
| `caffeine-calculator` | fun | SHIP | STT accuracy for parsing caffeine quantity from voice input |
| `caffeine-tracker` | fun | SHIP-INFRA | STT accuracy for drink type recognition |
| `calendar-aura` | vision | SHIP-INFRA | STT accuracy for note dictation (CreationVoiceHandler); STT accuracy for decline-reason recording; R1.speak()  |
| `calm-engine` | wellness | FIX | LLM voice-stress score quality (JSON parse of LLM response at index.html:1733); STT accuracy for short utteran |
| `calorie-deficit-plan` | health | SHIP | STT accuracy for TDEE voice input |
| `calorie-voice` | health | FIX | LLM nutrition estimation accuracy (real food recognition quality); STT accuracy for food description parsing |
| `campfire-timer` | outdoor | FIX | Audio quality (oscillator synthesis); LED blink intensity/duration (R1.blinkLED mocked); speak() quality depen |
| `candle-wax-calc` | fun | SHIP | STT accuracy (mock returns empty transcript in emulator); UI polish (floating icon animation, color scheme) |
| `capability-demo` | fun | SHIP | deviceorientation (compass) requires real device orientation sensor — mock provides heading=null in emulator s |
| `capacitor-code` | fun | SHIP | STT accuracy (mocked in emulator) |
| `capital-quiz` | games | SHIP | LLM fuzzy-match quality and phonetic tolerance cannot be verified in emulator; STT transcript accuracy determi |
| `caption-mirror` | vision | SHIP-INFRA | Real STT transcription accuracy of others' speech (mocked in emu); Real TTS playback of spoken phrases; Ambien |
| `card-binder` | games | SHIP | LLM vision accuracy for card identification varies by card legibility and model quality; STT accuracy for voic |
| `card-flip-memory` | games | FIX | Touch-based card flip (click events, index.html:233) must be verified on R1 touchscreen; PTT hint on game scre |
| `carrot-defense` | vision | SHIP | Projectile animation stays at tower origin for 8 frames (cosmetic only — damage dealt correctly at line 267);  |
| `cat-facts` | learning | SHIP | API availability (catfact.ninja must be reachable); STT quality on favorite replay |
| `cat-translator-r1` | fun | SHIP | LLM translation quality (comedic feline linguistics output); STT accuracy for meow/human vocalizations |
| `centipede-r1` | fun | SHIP | Accelerometer/gyro not used — tilt control absent, which is consistent with design; Speech announcements (spea |
| `chakra-balance` | wellness | SHIP | Audio tone playback (AudioContext) may require user gesture unlock on device; LED blink R1.blinkLED unverifiab |
| `character-creator` | learning | SHIP-INFRA | LLM response quality and latency (mocked in emulator; fallback at line 122-123 provides functional placeholder |
| `checkers-r1` | games | FIX | Speech feedback via CreationAudioHandler unverifiable in emulator |
| `chemistry-lab` | learning | SHIP | LLM reaction quality cannot be verified in emulator (mocked) |
| `chess-coach` | games | SHIP-INFRA | STT accuracy for chess notation (e.g. 'knight to f3') is unverifiable in emulator; LLM commentary quality (gen |
| `choose-your-fate` | games | SHIP | LLM story/choice quality cannot be verified in emulator — mock echoes raw prompt; R1.speak() TTS narration of  |
| `chord-machine` | audio | SHIP | STT accuracy and LLM chord parsing quality cannot be verified in emulator |
| `chord-mood` | audio | SHIP-INFRA | Web Audio API playback quality and volume unverifiable in emulator; R1.blinkLED color feedback unverifiable in |
| `chord-whisper` | audio | SHIP | STT quality for melody humming (songwriting mode) cannot be verified in emulator; LLM chord-name evaluation fo |
| `chore-roulette` | fun | SHIP | STT accuracy cannot be verified in emulator |
| `chore-tracker` | fun | SHIP-INFRA | STT transcript quality and recognition accuracy are device-only; emulator mocks sttEnded with synthetic transc |
| `chuck-norris` | fun | SHIP | API availability and joke quality depend on external api.chucknorris.io |
| `ci-fire-alarm` | vision | SHIP | GitHub public API rate-limit is 60 req/hr unauthenticated — heavy use will hit 403 quickly; no token auth prov |
| `circle-calc` | fun | SHIP | STT accuracy cannot be verified in emulator |
| `clawhound-trophy-room` | fun | SHIP | Stats data will be empty until other apps populate creationStorage; real device use depends on app ecosystem m |
| `client-brief-r1` | fun | SHIP | Real STT accuracy and LLM brief quality cannot be verified in emulator; uses mock LLM bridge |
| `clock-art` | creative | SHIP | speak() TTS quality for time announcement; requestAnimationFrame animation rate on device GPU |
| `closed-caption-timing` | vision | SHIP | STT accuracy cannot be verified in emulator |
| `clothing-care-decoder` | vision | SHIP | Actual voice quality of TTS cannot be verified in emulator |
| `clothing-size-chart` | creative | SHIP | STT accuracy cannot be verified in emulator |
| `cloud-spotter` | fun | SHIP-INFRA | Camera capture requires R1 device bridge (window.creation.captureImage); emulator mock only — actual cloud ima |
| `cocktail-fallback` | fun | FIX | STT accuracy depends on device speech-to-text quality |
| `cocktail-master` | fun | SHIP-INFRA | Accelerometer shake detection quality depends on device motion sensor; STT accuracy depends on device speech r |
| `cognitive-coach` | fun | SHIP | STT quality for digit span and logic tests uses window.onPluginMessage sttEnded — accuracy is device-only; spe |
| `coin-tray` | finance | SHIP | LLM vision coin identification accuracy unverifiable in emulator; Camera image quality determines identificati |
| `cold-emailer` | fun | SHIP | LLM-generated email quality depends on model; STT accuracy depends on device |
| `collection-value` | fun | SHIP | LLM appraisal accuracy depends on model training; camera photo quality and lighting affect item visibility |
| `collector` | fun | SHIP | Camera capture quality and LLM item identification accuracy unverifiable in emulator; Speech TTS feedback (spe |
| `color-breathe` | wellness | SHIP | Stillness bonus (brighter colors when device is held still) requires real accelerometer signal — always-on in  |
| `color-contrast-checker` | creative | SHIP | speak() TTS feedback on digit changes is device-only; emulator silently ignores — not a functional loss; Canva |
| `color-match` | creative | SHIP-INFRA | LLM color identification accuracy depends on real camera input and model response quality |
| `color-poet` | creative | SHIP | Real camera capture vs synthetic fallback cannot be verified in emulator; LLM poem quality and style adherence |
| `color-quest` | creative | SHIP | LLM color-matching accuracy depends on real camera quality and model response to YES/NO prompts |
| `color-temperature-ref` | creative | FIX | Speech TTS output quality unverifiable in emulator |
| `comic-longbox` | fun | SHIP | LLM vision quality for comic cover identification unverifiable in emulator; Camera capture quality and focus u |
| `community-pulse` | health | SHIP-INFRA | STT accuracy for shoutout and reflection voice capture cannot be verified in emulator; R1.speak TTS quality un |
| `compass-draw` | creative | SHIP | Real accelerometer must exceed 11 m/s² threshold to trigger drawing — cannot verify threshold feel on device;  |
| `compass-quest` | games | SHIP | r1-backend-client.js is imported but never called — static analyzer over-flagged NEEDS_GATEWAY; app is actuall |
| `compass-r1` | outdoor | FIX | Compass rose and bearing display require real DeviceOrientationEvent (accelerometer) — canvas stays blank in e |
| `complain-o-meter` | fun | SHIP | STT accuracy depends on device microphone and speech-recognition engine; LLM witty-response quality cannot be  |
| `compliment-cannon` | games | SHIP | speak() TTS output unverifiable in emulator (index.html:121 calls r1-sdk-helpers speak which delegates to wind |
| `compliment-lab` | fun | FIX | Voice input capture depends on device STT; LLM compliment generation accuracy cannot be verified in emulator |
| `compliment-machine` | fun | SHIP | LLM compliment generation quality and creativity cannot be verified; optional STT context depends on device vo |
| `compost-mixer` | fun | SHIP | STT accuracy depends on real device microphone and speech-to-text engine. |
| `compound-interest` | fun | SHIP | STT startSTT/stopSTT defined at index.html:392-396 but never called from any event handler — uses_stt flag in  |
| `compound-magic` | fun | FIX | STT accuracy for parsing '$200 per month at 7% for 30 years' — parsing regex is simple and may miss edge cases |
| `compression-ratio-test` | fun | SHIP | STT accuracy for numeric input depends on device. |
| `concept-art` | creative | FIX | Image generation quality depends on gateway/SDXL backend; not testable in emulator.; STT transcript accuracy d |
| `concept-explainer` | fun | SHIP-INFRA | LLM response quality and explanation parsing depend on real gateway; emulator cannot verify. |
| `conflict-navigator` | outdoor | SHIP-INFRA | NVC parsing quality and roleplay empathy depend on real LLM backend; emulator mocks this. |
| `connect-four-r1` | games | SHIP | minimax depth-5 may be slow on R1 device; no alpha-beta pruning |
| `conspiracy-buster` | fun | SHIP-INFRA | LLM response quality and relevance; STT accuracy for capturing theories; LED blink fidelity |
| `conspiracy-fact-checker` | learning | SHIP | LLM output quality for JSON parsing robustness; STT accuracy for theory input; R1.speak() audio fidelity |
| `conspiracy-generator` | fun | SHIP | LLM output quality and comedic absurdity; STT accuracy for capturing two unrelated concepts; R1.speak() audio  |
| `constellation-guide` | learning | SHIP-INFRA | Accelerometer/compass bearing accuracy and calibration; Real constellation visibility/sky conditions; R1.speak |
| `context-bridge` | fun | SHIP-INFRA | STT quality determines capture fidelity; On-device LLM compression quality (fallback path) unverifiable in emu |
| `contract-scan` | learning | SHIP-INFRA | OCR quality depends on real OpenClaw camera bridge (R1.ocSend/ocReceive not present in emulator); LLM analysis |
| `conversation-depth` | learning | FIX | LLM prompt generation quality and two-line format compliance; R1.speak() audio fidelity |
| `cornell-notetaker` | audio | FIX | STT transcription quality is device-only; LLM summary quality is device-only; R1.storageGet/Set persistence is |
| `countdown-days` | fun | SHIP | STT accuracy depends on device microphone quality; emulator mocks all speech recognition |
| `countdown-timer-pro` | fun | FIX | STT accuracy for parsing duration (e.g., 'five minutes') depends on device speech recognition |
| `cpr-coach` | health | SHIP | real TTS spoken guidance via R1.speak (announceStart/Compression/Breaths/Switch) cannot be verified in emu; re |
| `crab-rave` | fun | SHIP | deviceorientation (accelerometer) signal is unavailable in emulator; in real device, tilt changes chaos multip |
| `crisis-companion` | wellness | SHIP-INFRA | STT accuracy for safety-plan dictation (onPluginMessage sttEnded); R1.speak TTS guidance quality; acceleromete |
| `crossword-mini` | games | FIX | LED feedback (R1.setLED green/red) requires physical device; r1-stats-engine.js and r1-backend-client.js call  |
| `crowd-control` | fun | FIX | Web Audio API availability and volume on R1 hardware unverified; AudioContext autoplay policy may block sound  |
| `crypto-ticker-r1` | finance | SHIP-INFRA | Real API fetch quality and latency depend on network; real cryptocurrency price accuracy depends on CoinGecko  |
| `cryptogram-solver-helper` | finance | SHIP | STT accuracy determines usability — cipher text entered by voice may have transcription errors that prevent co |
| `currency-live` | fun | SHIP-INFRA | Real exchange rate accuracy depends on er-api.com; network latency and API availability affect refresh speed |
| `cursed-advice-column` | fun | SHIP | LLM response quality is mocked in emulator; real LLM output quality cannot be tested |
| `cyberpunk-dm-r1` | fun | SHIP-INFRA | LLM narrative quality is mocked; real speech quality untestable; image generation from Pollinations API requir |
| `dad-joke-api` | fun | SHIP | External API (icanhazdadjoke.com) call cannot be verified in emulator; network reachability unknown |
| `dad-joke-engine` | fun | SHIP | LLM joke quality is mocked; real joke originality/humor cannot be tested in emulator |
| `daily-dare` | games | SHIP | STT accuracy for affirmative-word detection (line 677) depends on real device speech recognition; TTS speak()  |
| `daily-wallpaper` | fun | FIX | Real wallpaper image generation not implemented; emoji placeholder only |
| `daylight-hours-tracker` | fun | SHIP | Solar calculations assume fixed 45deg N latitude — R1 has no geolocation API so actual user latitude cannot be |
| `days-between` | fun | SHIP | STT accuracy depends on real device speech-to-text. |
| `deal-checker` | fun | SHIP | STT accuracy depends on real device; number parsing from speech depends on clarity. |
| `debate-me` | fun | SHIP-INFRA | STT quality and LLM rebuttal scoring are device/gateway-only; emulator mocks both; AI argument prompt (line 12 |
| `debate-prep` | fun | SHIP-INFRA | LLM briefing quality and counter-attack accuracy depend on real gateway model. emulator mocks responses. STT a |
| `debate-sparring` | vision | SHIP | LLM counterargument quality and debate strategy depend on real gateway model. STT accuracy is device-dependent |
| `debt-freedom` | finance | SHIP-INFRA | STT accuracy: voice parsing of debt data (line 53-69) depends on real speech-to-text quality; emulator's mock  |
| `decibel-meter` | fun | FIX | Accelerometer fidelity: emulator simulates devicemotion but real device motion is needed to test actual noise  |
| `decibel-reference` | fun | SHIP | speak() output quality |
| `decimal-to-fraction` | learning | SHIP | STT transcript parsing (regex \d+\.?\d* at line 335) accuracy depends on real speech recognition; Scroll-to-ad |
| `decision-coin` | finance | SHIP | STT accuracy: transcript parsing expects ' or ' or ',' as separator; if speech-to-text returns different phras |
| `decision-log` | fun | SHIP-INFRA | STT accuracy for transcribing decision context; LLM analysis quality: analyzePatterns calls /api/llm (line 207 |
| `desert-lookup` | fun | SHIP | speak() output quality |
| `desk-chicken` | fun | FIX | speak() calls window.creation.speak for TTS — real audio quality unverifiable in emulator; Accelerometer shake |
| `desk-cow` | fun | SHIP | Accelerometer shake-detection (lines 278-296) requires real device motion; emulator fires synthetic events onl |
| `devnotes` | uncategorized | SHIP | On the 240px R1 viewport the sidebar is hidden (media query at line 500) and header links are hidden (line 508 |
| `dew-point-calc` | fun | SHIP | STT accuracy depends on device speech-to-text quality; mock SpeechRecognition in emulator cannot verify real s |
| `dialogue-writer` | creative | FIX | LLM response quality cannot be tested in emulator (uses fallback sample); STT transcription accuracy and parsi |
| `dice-blackjack-duo` | games | FIX | Speech feedback via CreationAudioHandler (speak()) not verifiable in emulator |
| `dice-roller-advanced` | games | SHIP | speak() calls require CreationAudioHandler bridge on device; silently fails in emulator (graceful try/catch at |
| `dice-tower` | tools | SHIP | TTS speak() output not audible in emu; LED green flash on roll unverifiable; tip-jar long-press handled by sha |
| `digital-cat` | fun | SHIP | speak() TTS calls are silent in emulator — cat responses (Meow!, Purr., etc.) only audible on device; R1.stora |
| `digital-plant` | outdoor | SHIP | LLM plant-thought quality and voice TTS output (askPlantThoughts uses window.creation.sendMessage mocked in em |
| `dinner-decider` | fun | SHIP | STT quality (CreationVoiceHandler.postMessage) is device-only; emulator mocks transcript; speak() TTS output i |
| `discount-calc` | fun | SHIP | STT transcript parsing accuracy and robustness depend on device speech recognition |
| `dna-explainer` | fun | SHIP | LLM explanation quality and accuracy untestable in emulator (mock does not call real LLM); STT accuracy depend |
| `doc-scanner` | vision | FIX | LLM vision extraction quality (title/summary/key_fields accuracy) unverifiable in emulator; Camera capture fid |
| `dodger-r1` | games | SHIP | Accelerometer tilt control is mocked in emulator — real responsiveness and feel require on-device test; R1.sto |
| `dog-breeds` | fun | SHIP | LLM response quality depends on Rabbit backend; dog.ceo API availability required for photos |
| `dog-years` | vision | SHIP | STT accuracy for number extraction depends on device speech recognition |
| `doom-r1` | fun | SHIP | Accelerometer tilt movement (forward/backward) cannot be verified in emulator; keyboard fallback active for de |
| `dragon-tale` | fun | SHIP | LLM story quality depends on Rabbit backend; STT accuracy for voice input depends on device |
| `drama-button` | fun | SHIP | Actual audio output quality and Web Audio API support on R1 hardware unverifiable in emulator; speak() TTS cal |
| `dream-decoder` | fun | SHIP-INFRA | LLM symbol extraction and interpretation accuracy depends on backend; STT transcription quality depends on dev |
| `dream-logger` | fun | SHIP-INFRA | STT accuracy and LLM dream analysis quality unverifiable in emulator; Synthesis (synthesizePeriod) requires pr |
| `drink-mixer` | fun | SHIP | speak() via CreationAudioHandler is device-only; emulator mocks silently — browse/display function unaffected |
| `drum-circle` | audio | FIX | Web Audio API oscillator output quality and volume on R1 hardware unverifiable; R1.speak() TTS quality for pat |
| `drum-kit-r1` | audio | SHIP | Tilt/accelerometer input is real-device only; emulator cannot inject motion; Audio quality depends on device s |
| `drum-machine` | audio | FIX | LLM beat generation quality (genre prompt → JSON pattern) requires live R1 LLM bridge; STT transcript accuracy |
| `dungeons` | games | SHIP | LLM narration quality (DM descriptions, backstory, eulogy) unverifiable in emulator; STT accuracy for voice co |
| `dupe-finder` | fun | SHIP | STT accuracy depends on device microphone quality; LLM duplicate matching quality is model-dependent, not dete |
| `ear-trainer` | vision | FIX | STT accuracy for interval names (fifth, tritone, etc.) depends on device speech recognition; LLM evaluation of |
| `echo-mirror` | fun | SHIP-INFRA | Actual voice-style audio transformation quality depends on OpenClaw backend fidelity; STT accuracy cannot be v |
| `echo-perfect` | fun | SHIP-INFRA | STT transcript quality determines match accuracy — emulator fallback auto-simulates perfect match so scoring p |
| `egg-balance` | fun | FIX | Real accelerometer/devicemotion signal required for gameplay — emulator fires no motion events so egg sits sta |
| `element-quiz` | games | SHIP | LLM element selection quality and JSON parse reliability unverifiable in emulator; LLM answer grading (fuzzy/p |
| `email-master` | fun | FIX | STT accuracy for email type detection (raise/feedback/apology) depends on device recognition |
| `email-triage` | fun | SHIP-INFRA | STT dictation accuracy for reply drafting; Real email delivery quality via OpenClaw Gmail/IMAP backend; OpenCl |
| `embroidery-floss-calc` | finance | SHIP | STT quality for parsing '10 x 15' or '10x15' depends on device speech recognition accuracy |
| `emergency-card` | health | SHIP | Real speech-to-text accuracy of dictated medical fields cannot be verified in emu; Real TTS audio readout of e |
| `emoji-memory-game` | games | SHIP | speak() TTS calls are device-only (CreationAudioHandler); R1.storageSet/Get score persistence is no-op in emul |
| `empathy-trainer` | wellness | FIX | STT quality for empathetic voice response depends on device microphone; LLM evaluation of empathy score is sub |
| `encryption-strength` | fun | SHIP | STT accuracy depends on real device speech recognition |
| `energy-audit` | fun | SHIP-INFRA | LLM insights quality (generateAnalysis:584) unverifiable in emulator — requires 7+ entries and gateway; record |
| `error-404-motivation` | fun | SHIP | LLM response quality and empathetic tone dependent on model capability; STT accuracy for arbitrary user input |
| `escape-artist` | games | SHIP-INFRA | Vision-AI hint quality depends on OpenClaw backend receiving camera frame and calling LLM; STT transcript accu |
| `escape-room-r1` | games | FIX | LLM room generation quality and variety untestable in emulator; STT transcription accuracy for escape attempt  |
| `essay-critic` | fun | SHIP | LLM essay feedback quality dependent on model; STT accuracy for thesis input |
| `etymology-hunter` | games | SHIP-INFRA | LLM etymology quality and accuracy unverifiable in emulator; STT transcription accuracy for spoken words unver |
| `eulogy-writer` | creative | FIX | STT accuracy for life-reflection answers; LLM eulogy quality and personalization; Real accelerometer/gyro and  |
| `evil-laugh-trainer` | fun | SHIP | LLM menace score quality subjective; Real audio capture/playback for laugh measurement not possible in emu |
| `exchange-rate-snapshot` | fun | SHIP | STT accuracy for numeric amounts; Hardcoded exchange rates not real-time (demo only) |
| `exchange-voice` | fun | SHIP-INFRA | STT accuracy depends on device speech-to-text quality; Real exchange rate API accuracy (app logic verified, ra |
| `excuse-factory` | learning | SHIP | LLM response quality depends on model output; logic for accepting/parsing response is sound |
| `excuse-grader` | fun | SHIP | LLM grade quality untestable; logic for parsing and displaying results is deterministic |
| `existential-life-coach` | fun | SHIP | LLM adherence to philosopher persona untestable; deterministic persona injection logic verified |
| `expense-splitting` | finance | SHIP | STT accuracy for numeric input depends on device speech quality |
| `eyelet-spacing-calc` | fun | SHIP | STT accuracy depends on device speech recognition; R1 storage API persistence unverifiable in emulator |
| `fact-checker` | learning | SHIP-INFRA | LLM fact-check quality and accuracy depend on device-side model; STT transcription accuracy for spoken claims  |
| `fart-suite` | creative | SHIP | LLM-generated taxonomy names may be variable quality or refused; fallback to 'Flatus N' works (lines 394-395,  |
| `ferment-timer` | fun | SHIP-INFRA | TTS speak() calls mock unshipped backend speech |
| `feynman-method` | fun | SHIP-INFRA | STT transcript input on device replaces hardcoded prompt() fallback in emulator; LLM response mock does not re |
| `field-medic` | health | SHIP | SOAP note LLM structuring (R1.sendToLLM) requires device LLM — graceful fallback saves raw transcript; STT voi |
| `field-memory` | games | SHIP | Real compass heading accuracy depends on device magnetometer calibration; Real accelerometer tilt values repla |
| `figure-archive` | vision | SHIP | LLM figure identification accuracy depends on model vision quality; Camera image capture clarity affects recog |
| `filament-weight-check` | health | SHIP | STT weight parsing via regex match /\d+\.?\d*/ (line 385) works on device; emulator receives mock transcript |
| `finger-drum` | audio | SHIP | Web Audio API oscillator quality and audibility depend on device speaker hardware; First pad tap after PTT-sta |
| `first-aid-pro` | health | SHIP-INFRA | LLM emergency classification is mocked in emulator; device sends real transcript to gateway; STT capture of em |
| `first-impression` | fun | SHIP-INFRA | LLM coaching generation is mocked; device sends real description to gateway and receives real coaching JSON; S |
| `fitness-leg-lift-counter` | fun | SHIP | Accelerometer motion detection (y-axis diff >0.5) requires real device motion; emulator cannot inject realisti |
| `fitness-situp-counter` | fun | FIX | Accelerometer-based rep detection cannot be verified in emulator — real device required to confirm threshold s |
| `fitness-stand-timer` | fun | SHIP | LED colors (red,green) hardware-specific; speech quality depends on TTS engine |
| `flag-quiz` | games | SHIP | STT accuracy for country names (CreationVoiceHandler.postMessage at index.html:183) unverifiable in emulator;  |
| `flappy-r1` | games | SHIP | Canvas height defaults to 256px via clientHeight//256 (line 197) since layout may not be complete at parse tim |
| `flash-card` | games | SHIP | LLM card generation quality depends on on-device model; Voice answer evaluation accuracy depends on STT transc |
| `flashcard-factory` | games | SHIP | LLM card generation quality depends on real window.creation.sendMessage response; STT accuracy for topic captu |
| `flavor-science` | learning | FIX | STT accuracy depends on device microphone; voice Q&A beyond hardcoded keywords requires gateway backend not pr |
| `flexibility-timer` | fun | SHIP | R1.speak quality for countdown voice cues (10s, 5s, done); R1.setLED hardware green flash on completion |
| `flight-plan` | fun | SHIP-INFRA | STT accuracy for checklist voice responses (ok/fail/na keyword matching); STT for drone name/model registratio |
| `focus-drone` | fun | SHIP | AudioContext binaural beat audio output requires real device with speakers/headphones — cannot verify actual b |
| `focus-flow` | fun | FIX | Binaural beat / noise audio playback requires OpenClaw audio daemon — unverifiable in emulator; R1.speak TTS q |
| `focus-interval-counter` | fun | SHIP | TTS speech quality |
| `focus-mode` | fun | SHIP | R1.speak() TTS quality and cadence unverifiable in emulator; R1.onFlatChange (place-on-desk auto-start) requir |
| `food-macro-cam` | fun | SHIP | LLM macro accuracy depends on photo quality and model; real camera capture quality is device-specific |
| `food-storage-timer` | fun | SHIP | STT accuracy depends on device microphone and speaking clarity |
| `food-timer-pro` | fun | SHIP-INFRA | STT accuracy for food names; requires gateway for voice input to be fully functional |
| `fortune-cookie-factory` | audio | SHIP | LLM fortune quality and variety depend on on-device model output — cannot verify in emulator; Shake detection  |
| `fortune-teller` | audio | SHIP | LLM response quality/randomness cannot be verified in emulator; real output depends on Claude API Fortune Tell |
| `fractal-cam` | learning | SHIP-INFRA | Real camera capture (synthetic seed used in emulator/no-cam environments); Full high-res fractal render requir |
| `fractal-dj` | learning | FIX | OpenClaw Spotify skill must be installed and running on the R1 for any track sync to occur; Spotify API creden |
| `frame-matting-calc` | fun | SHIP | STT accuracy (parsing 'frame X by Y, art Z by W') depends on device speech recognition; numeric extraction wor |
| `frogger-r1` | games | SHIP | LED color feedback via led() is device-only; speak() TTS calls are device-only; R1.storageGet/storageSet high- |
| `frost-checker` | fun | SHIP | STT accuracy for zone parsing (e.g., '5 B' → '5b') depends on device speech quality; regex pattern robust but  |
| `fuel-calc` | fun | SHIP | STT numeric extraction (regex \d+\.?\d*) works for simple numbers but may misparse spoken phrases; bounds chec |
| `fuel-efficiency-tracker` | fun | SHIP | Speech-to-text accuracy for parsing 'miles' and 'gallons' numbers requires real microphone on device |
| `funko-vault` | fun | SHIP | LLM Pop identification accuracy depends on vision model quality; STT filter accuracy for voice-based collectio |
| `future-letter` | fun | SHIP-INFRA | LLM response quality and speech-to-text accuracy depend on device hardware; contrast ratios 2.32-4.19 are belo |
| `gait-tracker` | fun | SHIP-INFRA | Accelerometer calibration, actual gait mechanics (step detection via Z-axis only may miss lateral motion), and |
| `gallery-index` | uncategorized | SHIP | TTS speak() calls require R1 CreationAudioHandler bridge — mocked in emulator; LED call at line 1589 requires  |
| `game-bridge` | games | SHIP-INFRA | STT accuracy depends on R1 speech-to-text engine; AI narration (R1.sendToLLM at index.html:1701) quality unver |
| `garden-guide` | vision | SHIP | LLM-generated care schedules (waterDays, fertilizeDays, etc.) quality unverifiable in emulator; STT transcript |
| `geography-capitals` | learning | SHIP | TTS readout (speak calls) quality is device-only; silent in emulator |
| `geography-trivia` | games | SHIP | LLM question quality and geography accuracy unverifiable in emulator; STT transcription accuracy for spoken an |
| `ghost-writer` | creative | SHIP-INFRA | LLM draft quality depends on real backend response; STT accuracy and partial-transcript accumulation (liveTran |
| `gift-brainstorm` | fun | SHIP-INFRA | LLM response quality depends on real gateway backend; STT accuracy depends on real device microphone |
| `gig-tracker` | fun | SHIP-INFRA | STT transcription accuracy determines command parse quality; LLM intent parsing quality for ambiguous voice co |
| `glaze-ceramic-mixer` | fun | SHIP | STT recognition accuracy for ceramic glaze type names depends on device microphone |
| `glow-worm-bioluminescence` | games | SHIP | speak() TTS calls (lines 341,344,352,358,365) are silent in emulator — device-only; Location hardcoded NYC lat |
| `golden-light` | fun | SHIP | GPS accuracy depends on device geolocation hardware; solar calculations assume standard horizon (no terrain ob |
| `gratitude-chain` | wellness | SHIP-INFRA | LLM response quality for connections and poems; STT accuracy for gratitude text |
| `gratitude-journal` | wellness | SHIP | LLM follow-up quality depends on actual model capability, not verifiable in emulator; STT accuracy is device-o |
| `gratitude-loop` | audio | SHIP-INFRA | STT accuracy determines transcript quality; poor recognition degrades LLM extraction but fallback saves raw te |
| `gregorian-julian-converter` | learning | SHIP | STT accuracy for date recognition — spoken dates must produce at least 3 digit groups; parseDate (line 285) is |
| `grip-power` | fun | SHIP-INFRA | Real long-press sensor data only available on device; emulator cannot test actual grip detection hardware |
| `grocery-voice` | fun | SHIP-INFRA | STT accuracy and transcription quality are device-only |
| `guitar-chord-voicings` | audio | SHIP | speak() calls CreationAudioHandler — device-only; silent in emulator but non-blocking |
| `guitar-string-note` | audio | FIX | Web Audio tone quality (sine oscillator) approximates guitar pitch only; frequency() returns unrounded floats  |
| `gyro-clock` | fun | FIX | True compass accuracy depends on device magnetometer calibration; devicemotion rotationRate for second hand re |
| `gyro-painter` | health | SHIP-INFRA | devicemotion accuracy and gyro drift cannot be verified in emulator; actual tilt-to-cursor feel depends on rea |
| `habit-scientist` | wellness | SHIP-INFRA | STT transcript accuracy of habit names/commands; LLM coaching question quality (handleInput) and analysis insi |
| `habit-seed` | fun | SHIP-INFRA | LLM response quality and promptness untestable in emulator; Speech-to-text accuracy untestable in emulator; LE |
| `habit-snap` | fun | SHIP | Audio speak() quality untestable; LED feedback quality untestable |
| `haiku-duel` | fun | SHIP | LLM haiku quality and 5-7-5 syllabic accuracy cannot be verified in emulator; STT accuracy for spoken haiku li |
| `haiku-poet` | fun | SHIP-INFRA | LLM haiku quality untestable in emulator; Speech-to-text accuracy untestable in emulator; Audio speak() feedba |
| `hand-steadiness` | fun | SHIP-INFRA | Accelerometer data is mocked in emulator; real device motion signal untestable; Actual hand steadiness measure |
| `handwriting-notes` | audio | FIX | LLM OCR quality and accuracy of handwriting transcription unverifiable in emulator; Camera capture image quali |
| `hangman-offline` | games | FIX | STT accuracy for single-letter recognition depends on device speech engine; TTS speak() calls require device a |
| `hangman-r1` | games | SHIP-INFRA | STT via CreationVoiceHandler is R1 device bridge — voice letter input untestable in emulator; sideClick dual-m |
| `harmonic-chord-finder` | audio | SHIP | Audio speak() quality untestable; LED feedback quality untestable |
| `hash-collision-risk` | fun | SHIP | Speech-to-text accuracy untestable in emulator; Audio speak() quality untestable |
| `haunted-journal` | fun | SHIP | LLM-generated story quality and tone (fear/atmospheric horror) requires real Claude API; emulator fallback (li |
| `health-breathing-lock` | wellness | SHIP | TTS speak() calls silently fail in emulator; on device voice prompts confirm pattern/start/stop; setInterval l |
| `health-drink-quest` | games | FIX | TTS speak() calls depend on CreationAudioHandler availability on device; R1.storageGet/storageSet persistence  |
| `heart-sense` | health | SHIP-INFRA | Real rPPG BPM accuracy depends on OpenClaw camera pipeline and signal quality; Fallback BPM is a random estima |
| `heartbeat-art` | audio | SHIP | R1.blinkLED color feedback only visible on physical device; Tap timing accuracy depends on device PTT debounce |
| `heartbeat-counter` | audio | SHIP | LED flash feedback (index.html:308) device-only; speak() TTS confirmations (index.html:303,349,365) device-onl |
| `heartbeat-meditation` | audio | SHIP-INFRA | speak() TTS announcement of BPM at calibration end requires gateway (line 253); silent fallback if unavailable |
| `heat-index-calc` | fun | SHIP | STT transcript parsing cannot verify real-world speech accuracy (e.g., '85' vs 'eighty five' variants).; LLM i |
| `herb-curing-timer` | fun | FIX | Timer is event-driven (setTimeout) and can only verify firing in real device; emulator cannot simulate elapsed |
| `hex-color-harmony` | creative | SHIP | STT accuracy depends on device speech-to-text engine; color harmony math is deterministic |
| `hobby-recipe-jumble` | fun | FIX | STT accuracy depends on device speech-to-text |
| `home-safety` | fun | SHIP-INFRA | App calls window.creation.speak (lines 507-514) and relies on LLM via sendMessage for voice guidance; emulator |
| `hop-kart` | creative | SHIP | Accelerometer tilt steering (primary control) cannot be verified in emulator — scroll wheel fallback confirmed |
| `horror-dm-r1` | fun | SHIP-INFRA | LLM responses from gateway control all narration, choice generation, and state updates; real gameplay quality  |
| `horse-racing-sim` | games | FIX | TTS speak() calls for race events unverifiable outside device |
| `hot-potato-timer` | fun | SHIP | vibrate() call on explosion (line 268) requires real hardware; speak() TTS on start/end (lines 230, 273) requi |
| `hot-take-machine` | fun | SHIP | LLM response quality (real model); STT accuracy for topic capture |
| `hrv-tapper` | fun | SHIP | R1.speak() TTS quality and pronunciation of 'HRV' untestable in emulator; LED red flash on each tap (index.htm |
| `human-body-facts` | learning | FIX | LLM fact quality and accuracy (real model) |
| `humidex-calculator` | fun | SHIP | STT accuracy if user verbally inputs dimensions (not used in this app; scroll-based only) |
| `hydration-alarm` | health | SHIP | R1.speak TTS quality is device-only; R1.setLED blue/green flash is device-only |
| `hydration-reminder-r1` | health | FIX | speak() TTS feedback requires device CreationAudioHandler; Periodic reminder only fires while Creation is fore |
| `hydro-nudge` | fun | SHIP | R1.speak() TTS quality for drink-count announcements unverifiable in emulator; R1.setLED() color feedback (blu |
| `i-ching` | fun | FIX | speak() TTS output quality cannot be verified in emulator; devicemotion shake threshold (total>15) may need ca |
| `icebreaker-cannon-r1` | games | SHIP | LLM response quality and appropriateness of generated icebreakers cannot be verified in emulator; Shake-to-fir |
| `idea-vault` | fun | SHIP-INFRA | LLM auto-tag quality (category + tags) unverifiable in emulator; STT transcript accuracy unverifiable in emula |
| `image-compression-math` | learning | SHIP | STT accuracy for parsing 'width X height Y' format |
| `image-creator` | fun | SHIP-INFRA | STT transcription requires PluginMessageHandler on-device — emulator has no voice input mock so currentPrompt  |
| `impossible-list` | fun | SHIP-INFRA | LLM roadmap quality depends on Claude model in production; STT accuracy subject to device mic quality |
| `improv-prompt-r1` | fun | SHIP | LLM prompt generation quality varies with model |
| `inception-bwaaah` | fun | SHIP | Device-only: audio playback quality, visual flash intensity |
| `infinite-runner-r1` | games | SHIP | LED color feedback (R1.setLED) and TTS (CreationAudioHandler.postMessage speak calls) unverifiable in emulator |
| `insult-shakespeare` | vision | SHIP | LLM insult quality/appropriateness subject to Claude model; STT accuracy on device |
| `interdimensional-menu` | fun | SHIP | LLM menu + experience quality varies; JSON parsing resilience to malformed LLM output |
| `interval-timer-r1` | fun | FIX | LED color feedback requires real device; TTS speak() requires device audio bridge |
| `interval-trainer` | fun | SHIP | TTS speak() calls fall back silently if CreationAudioHandler unavailable; LED color changes unverifiable in em |
| `interview-ace` | fun | SHIP-INFRA | STT accuracy affects answer scoring; STAR method scoring is heuristic, not expert evaluation |
| `interview-pilot` | fun | SHIP | LLM answer quality and STAR coaching accuracy depend on on-device model capability; STT transcript accuracy de |
| `invention-story` | games | FIX | LLM story quality and relevance cannot be verified in emulator; speak() TTS output requires device audio |
| `investment-timeline` | finance | SHIP | STT accuracy (voice parsing regex patterns for numeric inputs); LLM not involved; pure calculation |
| `invisible-friend` | fun | SHIP-INFRA | LLM response quality depends on real model (not verified in emu); Speech-to-text accuracy for conversation; Ch |
| `invisible-maze` | games | FIX | Audio proximity cues (AudioContext oscillator) require device speaker/headphone to verify feedback quality; LE |
| `isbn-check-digit` | fun | SHIP | STT accuracy for numeric strings (regex strips non-digits at line 320) |
| `iss-tracker` | fun | SHIP | Real ISS location accuracy (depends on live API data); Network latency/timeout handling (app has error screen  |
| `jet-lag-optimizer` | fun | SHIP | LLM quality (system prompt specifies concise circadian advice; real response quality depends on model); STT ac |
| `joke-api` | fun | FIX | Real API fetch quality/latency cannot be verified in emulator; fallback shown in console if fetch fails |
| `joke-machine` | fun | SHIP-INFRA | LLM response quality depends on real gateway; emulator mocks with fallback; real punchline parsing quality can |
| `journey-log` | fun | SHIP-INFRA | STT transcript quality determines prose quality — cannot verify in emulator; LLM prose shaping quality unverif |
| `jump-counter` | fun | SHIP-INFRA | Accelerometer z-axis thresholding (3.0g) + debounce timing cannot be verified in emulator; real jump detection |
| `knife-angle` | fun | FIX | Accelerometer signal quality and tilt accuracy only verifiable on real device; LED feedback via R1.blinkLED un |
| `knit-calculator` | fun | SHIP | STT accuracy and transcript quality device-only; regex pattern matching depends on clear speech and specific p |
| `knot-guide` | fun | SHIP | Real LLM vision quality and knot identification accuracy cannot be verified in emulator; mock camera returns b |
| `knot-quick-ref` | fun | SHIP | Speech output quality cannot be verified in emulator; uses legacy CreationAudioHandler.postMessage API |
| `knowledge-map` | outdoor | SHIP | STT accuracy for 'Connect A to B because reason' parsing cannot be verified in emulator; completeSession() at  |
| `label-lens` | vision | SHIP | Real LLM vision quality for product identification cannot be verified in emulator; mock camera returns blank i |
| `landmark-id` | vision | SHIP | Real LLM vision quality for landmark identification cannot be verified in emulator; history storage API calls  |
| `lang-spark` | learning | SHIP | LLM evaluation quality of user responses in 22 supported languages; STT accuracy for non-Latin script language |
| `language-coach` | learning | SHIP | STT quality is device-only (CreationVoiceHandler mock in emu); LLM translation quality is device-only (creatio |
| `language-etymology` | learning | FIX | Speech output quality not verifiable in emulator |
| `language-immersion` | learning | SHIP | LLM response quality and correctness depend on real Claude API, not testable in emulator; STT accuracy and lan |
| `language-origin` | learning | SHIP-INFRA | LLM sample-cognates response quality (learnSampleWords at line 166-176 requires gateway); TTS speak() call on  |
| `last-light` | fun | SHIP | STT transcript quality via CreationVoiceHandler is device-only; LED fade animation via R1.setLED is device-onl |
| `latency-converter` | fun | SHIP | STT parsing relies on user speaking clearly (e.g., 'five' for '5'); accuracy depends on device STT, not testab |
| `lateral-puzzles` | games | SHIP-INFRA | LLM answer quality and yes/no discipline cannot be verified in emulator; STT accuracy for player questions can |
| `layer-height-calc` | fun | SHIP | STT keyword matching (draft/normal/fine) requires clear speech; accuracy depends on device, not emulator |
| `lead-scorer` | fun | SHIP | Real LLM output quality (lead scoring accuracy) cannot be verified in emulator; mocked LLM will return mock re |
| `learn-language-pro` | learning | SHIP-INFRA | Real LLM lesson generation quality (pedagogy, JSON structure, word selection) cannot be verified; mocked LLM w |
| `led-memory` | games | SHIP | R1.setLED border flash not visible in emulator — core gameplay cue on device; R1.speak accessibility announcem |
| `legend-of-warren` | vision | SHIP | LLM narration quality (window.creation.sendMessage) testable only on device; emulator returns mock response; R |
| `lego-library` | vision | SHIP | LLM vision accuracy for identifying LEGO set names/numbers cannot be verified in emulator; STT filter query vi |
| `letter-avalanche` | fun | SHIP-INFRA | speak() TTS calls on word-complete and game-over depend on R1 speech synthesis; Audio context blip/fanfare may |
| `letter-blast-word` | games | FIX | STT accuracy: letter recognition via CreationVoiceHandler/onPluginMessage cannot be verified in emulator; TTS  |
| `letter-frequency-analyzer` | fun | SHIP | Textarea text input requires keyboard or copy-paste; R1 has no built-in soft keyboard, so real text entry may  |
| `life-chapter` | fun | FIX | Real LLM paragraph quality and creative output cannot be verified in emulator; speech-to-text accuracy in real |
| `life-dashboard` | vision | FIX | STT accuracy for digit extraction (line 317 regex) cannot be verified in emulator; LLM insight quality from /a |
| `life-log` | wellness | SHIP-INFRA | Real STT/LLM voice capture quality; LLM adherence to DATE/CATEGORY/EMOTION/MILESTONE format (parse robustness) |
| `life-pulse` | health | FIX | OpenClaw backend must be deployed and configured to return domain data for email/money/projects/health/home/co |
| `lip-sync-battle` | games | FIX | LLM lyric generation quality (window.creation.sendMessage, line 110); LED flash feedback requires real R1 hard |
| `live-debrief` | fun | SHIP-INFRA | STT transcript quality determines observation fidelity; LLM categorization (sustain/improve/event/root/general |
| `loan-calculator` | finance | SHIP | Real STT accuracy untested; numeric regex at line 391 expects digits/decimals in transcript |
| `loan-tracker` | finance | SHIP | STT transcript quality and recognition accuracy are device-only; emulator mocks sttEnded with fixed transcript |
| `local-cryptid-finder` | fun | SHIP | Real LLM generation quality and creativity untested; speech-to-text accuracy for location names untested; resp |
| `local-lore` | fun | SHIP-INFRA | GPS accuracy depends on OpenClaw local-lore skill providing real coordinates; Nearby historical site data requ |
| `lofi-machine` | fun | SHIP-INFRA | Web Audio oscillator quality and perceived lo-fi fidelity only audible on device; R1.blinkLED (line 181, 270)  |
| `logic-master` | fun | SHIP-INFRA | STT transcript quality determines answer-match accuracy — keyword match is lenient but device-only; TTS (speak |
| `logo-voice` | fun | SHIP | Real SDXL logo generation not available in emulator; mocked with emoji placeholders |
| `lore-master` | fun | SHIP | LLM response quality depends on device-side model behavior; system prompt humor accuracy untestable in emulato |
| `lost-in-music` | audio | SHIP-INFRA | Spotify plugin playerStatus message never arrives on real device without companion Spotify integration — offli |
| `love-notes` | audio | SHIP-INFRA | LLM response JSON parsing quality untestable in emulator |
| `lunar-lander-r1` | games | SHIP | Real accelerometer tilt feel/sensitivity (steering) only verifiable on device; Physics tuning (gravity 0.5 is  |
| `macrame-cord-estimate` | fun | SHIP | STT recognition accuracy for cord/knot type names (cotton/jute/hemp/square/slip/half hitch) device-dependent |
| `macro-split-builder` | fun | SHIP | STT accuracy for diet type keywords (balanced/low-carb/high-protein) device-dependent |
| `magic-8ball-deluxe` | fun | SHIP | LLM answer quality and creativity unverifiable in emulator; STT accuracy for question transcription unverifiab |
| `main-character-mode` | learning | SHIP | LLM narration quality depends on prompt execution; STT accuracy device-dependent |
| `mantra-flow` | wellness | SHIP | LLM generation quality and personalization accuracy; STT accuracy for spoken intentions; TTS/auto-speak render |
| `marble-maze` | games | FIX | Accelerometer tilt control requires real device; emulator fires synthetic devicemotion events only; AudioConte |
| `math-drill` | learning | FIX | LLM fuzzy-matching accuracy on math answers; STT recognition accuracy |
| `math-lens` | learning | SHIP | LLM vision accuracy on handwritten/printed math problems; Camera capture quality device-dependent; Answer pars |
| `math-visualizer` | learning | SHIP | STT accuracy for voice navigation (CreationVoiceHandler) cannot be verified in emulator; Mandelbrot per-pixel  |
| `meal-planner` | fun | SHIP | STT accuracy on complex dietary inputs; LLM meal planning quality and creativity device-independent but qualit |
| `med-reminder` | fun | SHIP | STT accuracy for parseMedInput pattern (name + at/@ HH:MM am/pm) depends on R1 hardware STT quality; TTS audio |
| `medication-guard` | health | SHIP | STT accuracy for med name/dose dictation and voice queries; LLM answer quality for interaction-check verdict ( |
| `meditation-bell-r1` | wellness | FIX | Web Audio API bell tone playback quality on R1 hardware; TTS speak() call fidelity for interval announcements |
| `meditation-timer-simple` | wellness | FIX | AudioContext chime playback device-dependent |
| `meeting-mind` | fun | SHIP-INFRA | STT transcript quality depends on real CreationVoiceHandler speech recognition; Flat-on-table accelerometer tr |
| `meeting-timer` | fun | SHIP | R1.speak() announcements (Next speaker, Meeting time up) are device-only TTS; R1.setLED() color feedback (gree |
| `memory-match` | games | SHIP-INFRA | speak() on win is undefined - TTS victory announcement silently fails; AudioContext flip/match/nomatch sounds  |
| `memory-match-r1` | games | FIX | TTS speak() calls (lines 274,285,293,307) cannot be verified in emulator |
| `memory-pal` | games | SHIP-INFRA | STT transcript accuracy; LLM memory-structuring quality (type/expiry/summary); LLM recall relevance/answer qua |
| `memory-palace` | games | FIX | LLM spot generation quality depends on model (window.creation.sendMessage with wantsR1Response:false); LLM mne |
| `memory-strength-test` | games | FIX | Touch keyboard availability for typing answer digits on R1 device; speak() TTS feedback for correct/wrong depe |
| `memory-weaver` | games | SHIP | STT transcription accuracy of spoken memory fragments cannot be verified in emulator; LLM story/theme output q |
| `mental-health-911` | wellness | FIX | TTS voice quality and clarity for crisis guidance; R1 SDK speak() pronunciation of crisis numbers (988, 741741 |
| `mental-math-flash` | wellness | SHIP | STT accuracy and real microphone speech recognition cannot be verified in emulator; relies on mocked voice han |
| `mental-math-master` | wellness | SHIP | STT quality depends on device microphone and R1 speech recognition — emulator mocks transcript only; speak() T |
| `menu-decoder` | fun | SHIP | Camera capture and LLM vision accuracy cannot be verified in emulator (mocked); real menu parsing quality depe |
| `metric-imperial-matrix` | fun | SHIP | STT accuracy for number extraction; temperature conversion logic uses offset correctly but relies on mocked vo |
| `metronome-pro-r1` | fun | SHIP | AudioContext click quality (oscillator square wave) is device-only; emulator cannot play audio; speak() called |
| `micro-adventure` | games | SHIP-INFRA | LLM adventure generation quality untestable in emulator; STT report capture accuracy untestable in emulator; 3 |
| `micro-poem` | creative | SHIP-INFRA | LLM response quality, STT transcript accuracy, and TTS voice cannot be verified in emulator |
| `mind-palace-pro` | fun | SHIP-INFRA | LLM station generation, vivid image generation, and STT accuracy cannot be verified in emulator; complex multi |
| `minesweep-r1` | games | SHIP | Swipe-based horizontal cursor movement (R1.onSwipe) cannot be verified in emulator; scroll only moves cursor v |
| `minesweeper-r1` | games | SHIP | LED color feedback via window.led() (lines 358/376/441/512) is device-only; TTS via CreationAudioHandler.postM |
| `minstrel-dj` | fun | SHIP-INFRA | STT accuracy for voice command routing (9 intent patterns); LLM-powered speak() TTS output quality; Real minst |
| `missile-command-r1` | games | FIX | R1.storageGet/Set for high score persistence requires device SDK; LED and TTS feedback require device hardware |
| `mood-map` | wellness | SHIP | Real STT accuracy cannot be verified in emulator; LLM mood analysis quality and CBT insight relevance unverifi |
| `mood-predictor` | wellness | SHIP | LLM prediction text requires 7+ logged days and real on-device LLM call; heuristic fallback always present; R1 |
| `mood-tracker` | wellness | SHIP-INFRA | STT accuracy for voice note transcription; LLM response quality for mood trend analysis |
| `moon-phase` | outdoor | SHIP | Rise/set times button fetches public sunrise-sunset.org API with hardcoded NYC coordinates (lat=40.71, lng=-74 |
| `morse-chat` | audio | FIX | AudioContext beep playback requires device audio; will be silent in emulator |
| `morse-code-trainer` | audio | SHIP | STT accuracy for guessing letter; Morse audio playback via LED blink fidelity |
| `mosaic-tile-counter` | fun | SHIP | STT parsing accuracy for surface dimension extraction |
| `motion-painter` | creative | FIX | Real accelerometer/gravity signal cannot be verified in emu; brush motion driven by injected devicemotion only |
| `mountain-elevation-ref` | outdoor | SHIP | Text-to-speech for peak announcements (lines 275, 284) quality cannot be verified in emulator |
| `move-snap` | fun | SHIP | Accelerometer stillness detection quality depends on real hardware motion signal; TTS voice quality and speech |
| `mpg-meter` | fun | SHIP-INFRA | Speech-to-text accuracy cannot be verified in emulator; real MPG calculation depends on user voice input quali |
| `music-bass-rhythm` | audio | SHIP | Audio playback (speak() calls) cannot be verified; user hearing the note and response accuracy depend on real  |
| `music-chord-progression` | audio | SHIP-INFRA | Speech-to-text accuracy and chord recognition depend on user pronunciation; audio playback quality cannot be v |
| `music-drum-beat-maker` | audio | SHIP | Audio sample loading from sounds/*.wav depends on file availability; real drum sounds cannot be verified in em |
| `music-frequency-match` | audio | FIX | Even on device, getUserMedia microphone input is absent — pitch detection cannot work without it regardless of |
| `music-key-finder` | audio | SHIP | STT accuracy (lines 395-402) cannot be verified in emulator; detection logic is placeholder (line 391-392) |
| `music-name-that-note` | audio | SHIP | STT accuracy (line 349 comparison is case-insensitive but device accuracy cannot be verified) |
| `mystery-manor` | games | SHIP | LLM narrative quality and adherence to CLUE:/CLEARED:/DANGER:/SOLVED: protocol unverifiable in emulator; STT a |
| `myth-buster` | fun | SHIP | LLM verdict quality and factual accuracy cannot be verified in emulator; STT transcript accuracy for spoken cl |
| `mythology-daily` | fun | FIX | speak() TTS bridge reads story aloud on load and on story change — quality/availability is device-only; R1.bli |
| `mythos-dm-r1` | fun | SHIP-INFRA | longPressStart/longPressEnd trigger CreationVoiceHandler STT — R1 hardware only, dead in emulator by design; d |
| `n-back` | fun | SHIP | AudioContext tone playback quality is device-dependent; setLED visual feedback requires physical R1 LED hardwa |
| `name-picker` | fun | FIX | STT input (line 120) mocked in emulator; real device accuracy cannot be verified |
| `name-that-tune` | audio | SHIP-INFRA | STT accuracy and LLM identification quality cannot be verified in emulator |
| `nap-permission-slip` | fun | SHIP | STT accuracy unverifiable in emulator; LLM output quality unverifiable in emulator |
| `nato-phonetic` | fun | SHIP | STT accuracy unverifiable |
| `negotiation-coach` | fun | SHIP-INFRA | LLM counterpart response quality and realism unverifiable in emulator; STT transcription accuracy for negotiat |
| `net-recon` | fun | SHIP-INFRA | ARP scan results depend on net-recon OpenClaw skill running on host machine; Deep scan accuracy depends on nma |
| `news-brief-r1` | fun | SHIP | Real-time HN API data varies |
| `night-sky` | fun | SHIP-INFRA | Accelerometer-driven sky pointer (R1.startAccel) cannot be verified in emulator — heading/tilt accuracy depend |
| `night-watch` | fun | SHIP-INFRA | Real accelerometer signal quality and false-positive rate depend on device placement and floor vibration chara |
| `noir-detective` | vision | SHIP | STT accuracy unverifiable; LLM prose quality unverifiable |
| `nozzle-size-impact` | learning | SHIP | STT numeric extraction accuracy unverifiable |
| `npc-dialogue-box` | fun | SHIP | LLM dialogue quality and tone are unverifiable in emulator; STT accuracy cannot be tested with mock data |
| `npc-life-sim` | fun | SHIP | LLM dialogue quality and quest creativity unverifiable in emulator |
| `number-guessing` | fun | FIX | STT accuracy unverifiable in emulator; cannot test actual speech input quality |
| `number-span` | fun | SHIP | STT accuracy and word-to-digit normalization (especially via LLM bridge) unverifiable in emulator |
| `ohms-law` | fun | SHIP | STT accuracy cannot be verified in emulator |
| `olympic-records` | fun | FIX | STT transcript accuracy for time entry cannot be verified in emulator |
| `one-switch-typer` | fun | SHIP | TTS quality and reliability; Actual speech synthesis on device |
| `op-sec-check` | fun | SHIP-INFRA | OpenClaw auto-check for 'clawhound' and 'firewall' items (ocSend/ocReceive) — falls back to manual prompt if u |
| `open-library` | vision | SHIP | STT accuracy for book titles and author names; Real network latency and result ordering from openlibrary.org |
| `orbit-tap` | games | FIX | Web Audio API tone playback (index.html:128) may not function on R1 device; R1.blinkLED call (index.html:166)  |
| `orientation-keyboard` | audio | SHIP | orientationChange sensor data is device-only; the orientation param passed to drawKeyboard is ignored — letter |
| `outfit-check` | fun | SHIP | Real camera capture quality and angle; Real LLM response quality for outfit analysis; Color harmony and occasi |
| `outfit-rater` | fun | SHIP | LLM outfit rating quality and bias; Real camera capture quality; Score fairness depends on model training |
| `overconfidence-coach-r1` | fun | SHIP | STT accuracy for nuanced plan descriptions; LLM quality for reality assessment vs motivational hype generation |
| `pace-calculator` | fun | SHIP | STT accuracy for spoken numeric values and unit names |
| `pace-runner` | games | SHIP | Accelerometer step detection requires real device motion — emulator cannot verify SPM accuracy; AI motivation  |
| `packing-list` | fun | SHIP-INFRA | LLM response quality and STT accuracy cannot be verified in emulator |
| `pain-log` | health | SHIP | STT transcript quality is device-only; LLM medical suggestion on pain>=7 via window.creation.sendMessage (line |
| `paint-mix-converter` | health | SHIP | STT accuracy for hex codes unpredictable in real device |
| `pantone-hex-lookup` | fun | SHIP | PTT speak-hex via CreationAudioHandler silently no-ops in emulator; hex announcement is device-only; Initial s |
| `pantone-number-lookup` | fun | SHIP | speak() via CreationAudioHandler.postMessage announces Pantone name on scroll — audio only on-device |
| `pantry-keeper` | fun | SHIP | LLM vision accuracy for food item identification cannot be verified in emulator; Camera capture quality and im |
| `paradox-explorer` | vision | SHIP-INFRA | LLM response quality (Socratic depth/appropriateness) cannot be verified in emulator; relies on real LLM backe |
| `park-timer` | vision | SHIP | Speech-to-text recognition accuracy (line 360 data.transcript) cannot be verified in emulator; user must provi |
| `participation-trophy` | creative | SHIP | STT transcript quality cannot be verified in emulator.; LLM response quality (trophy name creativity/appropria |
| `party-dare-roulette` | games | FIX | TTS speak() calls untestable in emulator — dare announcements depend on real CreationAudioHandler |
| `party-spin-wheel` | creative | FIX | TTS speak() calls announce result but real CreationAudioHandler not verifiable in emulator |
| `passive-aggressive-ai` | learning | SHIP | STT transcript quality cannot be verified in emulator.; LLM response quality (appropriateness of shade at inte |
| `password-gen` | games | SHIP | speak() TTS for password readout and confirmation messages requires device STT/TTS bridge; R1.storageSet/Get f |
| `password-strength-meter` | games | FIX | STT accuracy for passwords containing symbols or numbers spoken aloud (e.g. 'exclamation mark') is unpredictab |
| `pasta-school` | fun | SHIP-INFRA | LLM backend (speak) is mocked; real TTS quality untestable |
| `pattern-detective` | creative | SHIP-INFRA | STT answer recognition quality varies by accent and pronunciation; TTS speak() pacing is device-dependent; LED |
| `peak-log` | fun | SHIP | GPS altitude feed mocked in emulator; real geolocation data untestable; Barometric pressure integration not mo |
| `pendulum-physics` | learning | SHIP-INFRA | Real accelerometer tilt required for pendulum to swing — emulator mock fires devicemotion with y=0, so pendulu |
| `percent-calc` | fun | SHIP | Speech-to-text accuracy mocked; real spoken number recognition untestable |
| `periodic-quick-lookup` | learning | SHIP | STT accuracy for spoken atomic numbers is device-only; emulator mocks sttEnded with fixed transcript |
| `periodic-table` | learning | SHIP-INFRA | LLM/speech quality depends on gateway availability and real TTS output quality |
| `personal-coach` | fun | SHIP-INFRA | STT accuracy and LLM coaching quality depend on gateway /api/llm and real device STT.; Session persistence use |
| `pet-butterfly-garden` | vision | SHIP | Speech output quality, species rarity algorithm (all use same emoji 🦋). |
| `pet-hamster-wheel` | fun | FIX | Real accelerometer/tilt input will drive scrollUp/scrollDown; emulator limitation masks single-input path. |
| `pet-rock-evolve` | fun | SHIP | TTS voice quality and realtime speech playback (mocked in emulator). |
| `pet-tiny-companion` | fun | FIX | Accelerometer shake magnitude threshold (>20 m/s²) needs device test to confirm sensitivity is appropriate; LE |
| `pet-translator` | fun | SHIP-INFRA | STT accuracy (CreationVoiceHandler) untestable in emulator; LLM translation quality untestable in emulator; So |
| `pet-virtual-fish` | outdoor | FIX | Fish canvas rendering in emulator screenshots appears blank — canvas draw at (120,141) may not capture correct |
| `pet-watch` | fun | SHIP-INFRA | Vision AI result quality (bowl fill classification accuracy) depends on real camera image and OpenClaw backend |
| `pet-weight-calc` | health | SHIP | STT accuracy (mocked in emulator; real device STT quality depends on hardware/network); Portion calculation as |
| `phantom-tap` | fun | FIX | Audio proximity tone (Web Audio API) may be blocked until user gesture on device; R1.blinkLED calls are SDK-mo |
| `philosophy-101` | fun | SHIP-INFRA | speak() TTS quality is device-only; LLM modern-application response (window.creation.sendMessage line 122) req |
| `philosophy-duel` | fun | SHIP-INFRA | LLM debate quality and authenticity depend on model reasoning; speech clarity for philosophical arguments via  |
| `phonetic-alphabet` | fun | SHIP | Speech synthesis accuracy for NATO code word pronunciation |
| `photo-haiku` | creative | SHIP | Camera capture quality and light conditions; LLM haiku quality (5-7-5 syllable adherence, poetic merit); Speec |
| `photo-journal` | creative | FIX | Camera capture quality and actual image data depend on R1 hardware; STT transcript accuracy depends on on-devi |
| `photo-print-scale` | audio | SHIP | STT accuracy for dimension input (e.g., 'two thousand by fifteen hundred, three hundred'); Speech synthesis fo |
| `phrasebook` | fun | SHIP | speak() TTS calls (index.html:263-265, 294, 296, 302) silently no-op in emulator; audio feedback and pronuncia |
| `physics-calc` | learning | SHIP | LLM answer quality cannot be verified in emulator (mocked LLM); STT transcript accuracy cannot be tested in em |
| `pill-id` | health | SHIP | Camera image quality and LLM vision accuracy cannot be tested in emulator (mocked camera/LLM); Real pill ident |
| `pirate-dm-r1` | fun | SHIP-INFRA | LLM narrative quality and story coherence cannot be tested; Dynamic image generation via pollinations.ai exter |
| `pitch-deck-outliner` | fun | SHIP | LLM deck outline quality and structure accuracy not verifiable (mocked LLM); STT transcript accuracy not testa |
| `pitch-perfect` | audio | SHIP | Web Audio API oscillator playback quality and volume on R1 hardware; Missing script files r1-stats-engine.js,  |
| `pitch-to-deck` | fun | SHIP-INFRA | LLM deck generation quality and format adherence depend on backend LLM capability (not testable in emu); Gatew |
| `pixel-pet` | creative | SHIP | LLM reaction quality for camera mode (R1.sendToLLM, line 1713) — offline fallback strings always display inste |
| `plank-timer` | fun | SHIP | R1.speak() TTS call quality on device not verifiable in emulator; R1.storageGet/Set persistence for saved dura |
| `plant-doctor` | outdoor | SHIP-INFRA | STT transcript quality (onPluginMessage handler at index.html:1515) unverifiable in emulator; OpenClaw camera+ |
| `plant-id-pro` | outdoor | SHIP | Real LLM identification accuracy untestable; emulator uses mock response; real device depends on live LLM qual |
| `plant-light-guide` | outdoor | SHIP | Ambient light level uses placeholder random value (line 309), not actual sensor; real device would read true a |
| `plant-water-calc` | health | FIX | R1.storageSet and speak() calls require gateway; if gateway unavailable, reminder setting fails silently |
| `plot-twist` | fun | SHIP-INFRA | Real STT accuracy depends on device mic and speech model; real LLM quality varies; emulator uses fallback prem |
| `plot-twist-generator` | fun | SHIP | LLM response quality varies by model; app gracefully handles empty/short responses; Speech-to-text accuracy af |
| `pocket-companion` | fun | SHIP-INFRA | STT transcription accuracy for name capture cannot be verified in emulator; LLM observation quality and tone c |
| `pocket-compass` | outdoor | FIX | Real magnetometer/compass heading via DeviceOrientationEvent / R1.startCompass cannot be verified in emulator  |
| `pocket-debater` | fun | SHIP | LLM response quality and debate-format adherence (Socratic/Devil/Cross etc.) cannot be verified in emulator; S |
| `pocket-shrink` | fun | SHIP | LLM response quality and JSON parse success (app handles parse failure gracefully at index.html:1398,1549,1682 |
| `pocket-translator` | fun | SHIP-INFRA | LLM translation quality is provider-dependent; phonetic generation accuracy varies by language |
| `poem-generator` | creative | SHIP | LLM poem quality depends on device Rabbit LLM; STT transcription accuracy is device-only; SpeechSynthesis TTS  |
| `poem-reciter` | creative | SHIP-INFRA | Speech-to-text accuracy affects similarity matching; Levenshtein similarity at 0.7 threshold may be too strict |
| `poison-control` | health | SHIP-INFRA | LLM response quality from gateway affects substance identification accuracy; keyword fallback at lines 566-580 |
| `polymer-clay-scale` | audio | SHIP | STT accuracy (hex parsing from voice) unverifiable in emulator but regex fallback returns 'Unknown' if no matc |
| `pomodoro-r1` | tools | SHIP | spoken transition cues via speak() bridge; LED phase color via setLED() bridge |
| `pong-spin-battle` | games | FIX | Speech feedback (speak()) for score/win events requires TTS on device |
| `posture-alarm` | health | SHIP | speak() TTS voice feedback (CreationAudioHandler) only on device; led() color feedback only on device; acceler |
| `posture-coach` | health | SHIP | Real accelerometer readings required for actual posture detection; emulator mock cannot verify real-world tilt |
| `posture-guard` | health | SHIP | Real accelerometer signal required for actual posture drift detection — emulator mocks devicemotion with stati |
| `posture-timer` | health | FIX | Requires real accelerometer for posture drift calculation; Requires gateway backend for stats/history storage  |
| `prayer-world` | fun | SHIP-INFRA | TTS quality and playback via speak() cannot be verified in emulator; R1.blinkLED LED color feedback per tradit |
| `presence-pulse` | health | SHIP-INFRA | STT transcript quality determines heuristic score accuracy — emulator mock transcript may be empty/short; Open |
| `price-detective` | vision | SHIP-INFRA | STT accuracy unverifiable in emulator; regex must match 'oz/ounce' and dollar amounts |
| `price-per-unit` | fun | SHIP | STT accuracy: user must say price then quantity in clear English; regex expects digits with optional decimals |
| `print-monitor` | fun | SHIP-INFRA | Camera capture quality and LLM vision accuracy for print failure/spaghetti detection cannot be verified in emu |
| `priority-matrix` | fun | SHIP | STT transcript accuracy depends on device STT quality |
| `prism-beacon` | fun | SHIP-INFRA | STT accuracy for whisper recording and relay URL voice entry; LLM whisper polishing quality (PluginMessageHand |
| `procrastination-coach` | vision | SHIP | LLM response quality (humor, plausibility) unverifiable in emulator; STT transcript accuracy device-dependent |
| `product-mockup` | fun | SHIP | Camera capture and actual image composition requires device hardware; STT accuracy device-dependent |
| `production-budget-item` | finance | SHIP | STT regex parsing may fail on varied speech patterns |
| `proposal-drafter` | fun | SHIP | LLM proposal quality (structure, completeness) unverifiable in emulator; STT transcript accuracy device-depend |
| `proximity-ping` | games | SHIP-INFRA | ocSend/ocReceive match detection requires OpenClaw relay to be deployed; without it ping always expires with n |
| `pushup-counter` | fun | SHIP | Real accelerometer shake threshold (delta>1.2g) tuning untestable in emulator — may need calibration on device |
| `puzzle-light-switch` | games | SHIP | speak() TTS feedback for light selection and win is device-only; silently no-ops in emulator |
| `puzzle-match-trio` | games | SHIP | speak() TTS narration is device-only; emulator silently no-ops it |
| `puzzle-pipe-connect` | games | SHIP | speak() via CreationAudioHandler silent in emulator, functional on device |
| `puzzle-sequence-logic` | games | SHIP | STT accuracy for spoken numbers cannot be verified in emulator; startSTT() fires once on game entry; no re-lis |
| `puzzle-slider-shift` | games | SHIP | speak() calls CreationAudioHandler for move announcements — silent in emulator, non-blocking; led() calls igno |
| `qr-reader-r1` | learning | SHIP-INFRA | LLM vision accuracy for QR decoding; real camera image quality; backend gateway availability |
| `qr-studio` | vision | SHIP | STT transcription accuracy via CreationVoiceHandler |
| `quantum-dice` | games | SHIP | Oracle LLM answer quality depends on R1 built-in model via PluginMessageHandler; STT transcript quality (Creat |
| `quick-math` | learning | SHIP | Real STT accuracy for verbal number answers (e.g. 'three seventy six') depends on device speech recognition qu |
| `r1-detective` | vision | SHIP | LLM case generation quality and narrative coherence; STT transcript accuracy for detective commands; LLM adher |
| `r1-legend` | fun | SHIP | AudioContext sword/hit/levelup sounds require user gesture unlock on R1 WebView; R1.storageSet/storageGet save |
| `r1-rogue-cards` | games | FIX | speak() TTS output not audible in emulator |
| `rabbitemon` | games | DEAD | TTS speak() narration via CreationAudioHandler not audible in emu; WebAudio sfx (hit/faint/capture/levelup) no |
| `rain-machine` | fun | SHIP | WebAudio context may require user gesture unlock on device (ensureAudio called at init without gesture; thunde |
| `random-persona-generator` | fun | SHIP | LLM persona generation quality and creativity; JSON parsing robustness on malformed LLM output |
| `range-sidearm` | vision | SHIP-INFRA | R1.speak() quality for countdown/summary readout unverifiable in emulator |
| `rap-battle` | games | FIX | STT transcription quality determines user verse content; LLM comeback quality and judge accuracy unverifiable  |
| `reaction-time` | learning | SHIP-INFRA | Real LED blink timing via R1.blinkLED(); actual user reaction time measurement accuracy |
| `reading-timer` | learning | SHIP | STT accuracy (mock in emulator) |
| `receipt-keeper` | fun | SHIP | LLM receipt parsing quality (mock in emulator); Camera image quality |
| `receipt-scanner` | vision | SHIP | LLM OCR/parsing quality; Camera capture quality |
| `recipe-assist` | fun | SHIP-INFRA | LLM recipe quality and JSON structure adherence cannot be verified in emulator; STT accuracy for recipe names  |
| `recipe-modifier` | fun | FIX | Voice transcription accuracy (mock in emulator) |
| `recipe-random` | fun | SHIP | API availability (online-only, may fail); TheMealDB API consistency |
| `recipe-scaler` | audio | SHIP | STT transcript quality (mock in emulator); LLM scaling accuracy/format |
| `reflex-tap` | fun | SHIP | R1.speak() audio feedback unverifiable in emulator; R1.setLED() color feedback unverifiable in emulator; R1.st |
| `regex-builder` | fun | SHIP | LLM regex quality and correctness cannot be verified in emulator |
| `rental-yield-calc` | fun | FIX | STT accuracy for numerical input |
| `rep-counter` | fun | SHIP | Accelerometer fidelity and motion threshold tuning cannot be verified in emulator; real device motion signatur |
| `repair-vision` | vision | SHIP | Camera image capture quality and LLM vision analysis accuracy cannot be verified in emulator; LLM damage asses |
| `resin-exposure-chart` | creative | FIX | STT wiring (startSTT/stopSTT at lines 353-358) defined but never invoked — intensity input via voice is non-fu |
| `resin-mixing-guide` | fun | SHIP | STT accuracy for resin type recognition |
| `retroactive-resolution-tracker` | learning | SHIP | LLM response quality and comedic tone cannot be verified in emulator (mocked response); STT accuracy depends o |
| `retroactive-story-generator` | games | SHIP | LLM response quality and creativity depend on real window.creation.sendMessage bridge on device; STT accuracy  |
| `reverse-alarm` | vision | SHIP | TTS speak() quality and timing are device-only; R1.storageGet/Set persistence is device-only; emulator mock si |
| `rhyme-finder-advanced` | fun | FIX | STT accuracy depends on device microphone; Rhyme database is mock/toy with only 3 seed words; no real dictiona |
| `rhythm-battle` | games | SHIP | R1.speak() TTS quality for song name announcements and pause/results narration; R1.storageGet/Set persistence  |
| `rhythm-tap-game` | games | FIX | No actual audio/beat track; notes fall at constant speed with no musical synchronization — rhythm element is v |
| `rice-ratio` | fun | SHIP | STT number extraction accuracy depends on device speech recognition |
| `riddle-master-r1` | learning | SHIP | LLM quality for riddle generation and answer judgment cannot be verified in emulator; uses fallback riddle if  |
| `riddle-me` | games | SHIP-INFRA | LLM riddle quality and JSON parse reliability depend on on-device model output; STT transcript accuracy determ |
| `rim-shot` | fun | SHIP | Web Audio API speaker output quality (frequency accuracy, gain envelope) cannot be verified in emulator |
| `rizz-rater` | fun | SHIP | LLM score/critique quality cannot be verified in emulator; app mocks LLM with mock response; STT accuracy for  |
| `road-trip` | fun | SHIP-INFRA | LLM answer quality for 20Q yes/no judging, I Spy clue generation, Name Game validation, Trivia Road questions, |
| `roast-machine` | fun | FIX | LLM roast quality (comedic tone, no offensive output) cannot be verified in emulator; STT accuracy for name/jo |
| `rock-id` | fun | SHIP | LLM answer quality and accuracy cannot be verified in emulator; camera capture fidelity cannot be verified in  |
| `rock-pet` | fun | SHIP | LLM wisdom quality and response latency cannot be verified in emulator; R1.speak() TTS output unverifiable in  |
| `roman-numeral` | fun | SHIP | STT accuracy cannot be verified in emulator |
| `roman-numerals` | fun | SHIP-INFRA | STT spoken-number input requires device microphone (CreationVoiceHandler.postMessage start at index.html:114); |
| `rune-wisdom` | fun | FIX | speak() TTS quality and pronunciation of rune names on real device; devicemotion shake sensitivity varies by p |
| `sacred-number` | fun | SHIP | STT accuracy for spoken birthdates (e.g. 'May 15 1990') cannot be verified in emulator — regex expects MM/DD/Y |
| `safe-companion` | fun | SHIP | real accelerometer step/pace detection (startPaceTracking:444-475); real compass heading (startCompassTracking |
| `safe-cracker` | fun | SHIP | Audio tone feedback (AudioContext) requires device speaker; R1.setLED() proximity feedback unverifiable in emu |
| `safe-zone` | fun | SHIP-INFRA | GPS accuracy and location description quality depend on OpenClaw backend; STT accuracy for zone names, address |
| `sand-mandala` | creative | SHIP-INFRA | r1-backend-client.js missing from app folder — gateway stats/analytics will 404 on device; r1-stats-engine.js, |
| `sat-beacon` | learning | SHIP-INFRA | Offline ISS pass prediction uses simplified circular-orbit approximation—accuracy degrades vs live TLE data; O |
| `savings-milestone` | finance | SHIP-INFRA | STT accuracy for parsing voice goals cannot be verified in emulator; Backend persistence (R1.storageSet) behav |
| `scale-trainer` | audio | SHIP | LLM grading accuracy cannot be verified in emulator; STT accuracy cannot be verified in emulator |
| `schema-to-type` | learning | SHIP | Speech-to-text accuracy and LLM generation quality cannot be fully verified in emulator; Real voice input vs m |
| `science-myth` | learning | FIX | STT accuracy for quiz answer detection cannot be verified; real speech recognition behavior differs from mocke |
| `scrabble-word-checker` | games | FIX | STT speech-to-text is wired (startSTT/stopSTT defined) but never triggered by any input handler — word entry v |
| `scream-rater` | fun | SHIP | LLM response quality and score parsing depend on exact format (X.X/10 — commentary); real LLM creativity canno |
| `script-reader` | learning | FIX | STT accuracy for dictation path; LLM script formatting quality (rawSplit fallback is functional but unformatte |
| `secure-note` | audio | SHIP | STT quality (CreationVoiceHandler) untestable in emulator; LLM note cleanup quality untestable in emulator; LL |
| `seed-spacing` | fun | SHIP | Speech-to-text accuracy on real device cannot be verified in emulator; crop recognition depends on STT output  |
| `seismograph` | fun | SHIP | Real accelerometer Z-axis signal (devicemotion) cannot be exercised in emulator — emulator delivers constant 0 |
| `sensory-deprivation-lite` | fun | FIX | Real audio playback quality and frequency accuracy cannot be verified in emulator (uses web AudioContext mock) |
| `sentient-fridge` | fun | SHIP | STT accuracy for food item names; LLM response quality and humor tone; R1 speak() TTS playback of opinion prev |
| `serendipity` | fun | SHIP | LLM response quality and variety cannot be verified in emulator; STT accuracy for recipe ingredient capture un |
| `serial-keeper` | fun | SHIP | LLM vision extraction quality depends on R1 camera and model accuracy — unknown fields default to 'unknown' gr |
| `serve-scaler` | audio | SHIP | Speech-to-text accuracy on real device cannot be verified |
| `shadow-box` | fun | SHIP | Accelerometer impact counting (IMPACT_THRESH=18, 30Hz) requires real device motion — emulator mock fires stati |
| `shake-dice` | games | SHIP | devicemotion shake detection requires real accelerometer signal — shake threshold (magnitude>15) cannot be ver |
| `shake-shake` | fun | SHIP | Real accelerometer shake magnitude and 30Hz signal quality cannot be verified in emulator; threshold of delta> |
| `shape-sort-puzzle` | games | FIX | Accelerometer tilt cannot be verified in emulator — board rotation is device-only |
| `shipping-weight-calc` | games | FIX | STT accuracy for 'priority'/'overnight' keywords unverifiable in emulator |
| `shoe-lace-length` | fun | SHIP | Speech-to-text accuracy on real device cannot be verified |
| `shop-scout` | fun | SHIP-INFRA | Camera capture quality and product recognition accuracy depend on OpenClaw vision skill running on local machi |
| `shutter-speed-blur` | fun | SHIP | Speech-to-text accuracy for numeric input (mph) not verifiable in emulator; real device audio quality may affe |
| `sign-language-speller` | learning | FIX | speak() TTS quality depends on device audio pipeline |
| `sign-learn` | learning | FIX | STT accuracy for single-letter recognition not verifiable in emulator; real device speech quality may affect l |
| `sign-translator` | fun | SHIP | LLM translation quality and language detection accuracy not verifiable in emulator; real device LLM responses  |
| `signal-tap` | fun | SHIP | STT accuracy for VOICE mode (phrase-to-morse) depends on real device speech recognition; Tone bar visualizer a |
| `simon-says-r1` | games | FIX | AudioContext tone playback requires user-gesture unlock on device; TTS speak() quality unverifiable in emulato |
| `skill-issue-detector` | vision | SHIP | LLM humor quality and percentage accuracy not verifiable in emulator; real device LLM responses may vary wildl |
| `sky-read` | learning | SHIP-INFRA | Real star/constellation identification requires OpenClaw backend with camera capture + LLM vision — offline fa |
| `sleep-door` | wellness | SHIP | Real accelerometer signal quality and sensitivity cannot be verified in emulator — thresholds (TURN_THRESHOLD= |
| `sleep-mixer` | wellness | SHIP | Pink noise uses 7 identical IIR stages (same coefficients) so output is colored-white not true pink; audible q |
| `sleep-optimizer` | wellness | SHIP-INFRA | STT (CreationVoiceHandler) and R1.speak are device-only; emulator mocks both; 4 side-car scripts (r1-stats-eng |
| `slime-pet` | fun | SHIP | Accelerometer shake (lines 283-304) requires real device motion; emulator fires mock devicemotion events but r |
| `slingshot-r1` | fun | SHIP | AudioContext playTone behavior on R1 device hardware; R1.speak TTS announcement quality and timing; R1.setLED  |
| `slow-mo-frame-calc` | fun | SHIP | STT quality and numeric parsing accuracy are device-only; emulator mocks CreationVoiceHandler. |
| `small-talk-pro` | fun | FIX | Roleplay conversation quality depends on unshipped gateway backend; emulator cannot test real AI coaching. |
| `snake-r1` | games | FIX | TTS speak() announcements (speak() lines 191-193) not audible in emu; Real scroll-wheel/swipe turn feel and ti |
| `sneaker-rack` | fun | SHIP | LLM sneaker identification quality depends on real vision model output; STT filter accuracy (CreationVoiceHand |
| `soap-lye-calculator` | fun | SHIP | STT accuracy on chemical weight values is device-only; emulator mocks CreationVoiceHandler. |
| `sober-tracker` | fun | SHIP | LLM response quality for supportive messaging is real device-only; emulator mocks creation.sendMessage. |
| `social-coach` | fun | SHIP | LLM response quality for prep openers/exits/grounding and debrief CBT reflection cannot be verified in emulato |
| `socratic-ai` | vision | SHIP-INFRA | Backend gateway required for LLM-generated questions (current code uses pre-built array, not LLM); emulator ca |
| `socratic-tutor` | learning | SHIP | LLM question quality and pedagogical effectiveness are device-only; emulator mocks creation.sendMessage. |
| `sodium-intake-log` | fun | FIX | STT accuracy depends on device microphone quality and network availability |
| `song-writer` | creative | FIX | STT accuracy for theme capture depends on real /api/stt endpoint; LLM lyric quality depends on real /api/llm e |
| `sonic-bomb` | fun | SHIP-INFRA | STT transcript quality (used as bomb audio payload) cannot be verified in emulator; LLM-generated Midnight Cre |
| `sop-builder` | fun | SHIP | LLM response quality depends on model capability and instruction adherence; STT accuracy device-dependent |
| `sound-id` | audio | SHIP-INFRA | Real audio capture and OpenClaw acoustic analysis unverifiable in emulator; LLM sound identification quality d |
| `sound-journal` | audio | SHIP-INFRA | STT accuracy and LLM response quality depend on device/backend; poetic generation quality unverifiable in emul |
| `sound-scape` | audio | SHIP-INFRA | All audio output requires OpenClaw audio-synth backend — app is silent without it; Agentic custom style (reque |
| `sound-wall` | audio | SHIP-INFRA | All audio playback (set-mix, set-volume, stop-all, fade-out) requires the OpenClaw sound-wall skill with local |
| `soundscape-explore` | audio | SHIP | STT accuracy determines whether spoken guesses match scene names — untestable in emulator; Web Audio ambient t |
| `soundscape-r1` | audio | SHIP | Web Audio synthesis quality and filter characteristics device-dependent; actual sound playback only verifiable |
| `space-dm-r1` | fun | SHIP-INFRA | LLM response quality and JSON compliance unverifiable; image generation via external Pollinations API may be s |
| `space-facts` | learning | SHIP | LLM response quality; Wikipedia fetch availability |
| `space-invaders-r1` | fun | FIX | High score persistence via R1.storageGet/storageSet unverifiable in emulator |
| `space-odyssey-r1` | fun | SHIP | STT accuracy and transcription quality; LLM output variability |
| `spaced-rep` | fun | SHIP-INFRA | Backend API for sync not mocked in emu |
| `spatial-navigator` | outdoor | SHIP | STT transcript quality determines answer recognition accuracy — emulator mock returns canned text only; Compas |
| `speak-math` | learning | SHIP | STT transcription accuracy and alias coverage |
| `spectograph-r1` | fun | FIX | Microphone permission must be granted by the OS/browser on the real R1 device; Audio quality and FFT fidelity  |
| `speech-coach` | fun | SHIP | STT accuracy determines filler/hedge detection quality — cannot verify in emulator; LLM coaching report qualit |
| `speed-reader` | learning | SHIP-INFRA | LLM passage quality and length; Question generation parsing variability; STT availability during Q&A |
| `spice-lab` | fun | SHIP-INFRA | STT accuracy and response quality not verifiable in emulator |
| `spice-rack-matcher` | fun | SHIP | TTS output quality not verifiable in emulator |
| `spin-catch` | fun | FIX | accelerometer-based catcher rotation (S.accelX applied at line 330) cannot be verified without real tilt hardw |
| `spin-picker` | fun | SHIP | STT parsing accuracy depends on device speech-to-text quality |
| `spin-the-wheel` | fun | FIX | STT accuracy determines item names; cannot verify on emulator; Shake gesture (accelerometer) triggers spin; em |
| `split-check` | fun | SHIP | STT number extraction may fail on spoken currency markers ('dollars', 'bucks', etc.) — regex only captures dig |
| `sport-archery-aim` | games | SHIP | speak() TTS feedback (Hit/Miss/game-over announcements) is device-only; silently no-ops in emulator |
| `sport-basketball-shot` | games | SHIP | deviceorientation (gamma tilt steering) requires physical device gyroscope — emulator fires no orientation eve |
| `sport-dart-throw` | creative | SHIP | STT quality and voice recognition of spoken dart scores is device-only; emulator mocks sttEnded with transcrip |
| `sport-golf-swing` | games | SHIP | devicemotion (accelerometer) is device-only; emu cannot simulate real tilt so power/angle stay at defaults (50 |
| `sport-tennis-serve` | games | FIX | Tilt/accelerometer serve aiming promised in description but not implemented — real device would also get rando |
| `spotify-visualizer` | fun | SHIP | All track/artist/BPM data arrives via RabbitOS plugin bridge (onPluginMessage type=playerStatus) — requires Sp |
| `sql-drafter` | fun | SHIP | LLM response quality and SQL correctness not testable in emulator; real backend must generate valid SQL to pro |
| `stamp-album` | fun | SHIP | LLM vision accuracy for stamp identification depends on real camera image quality and model capability; STT vo |
| `standup-bot` | fun | SHIP-INFRA | STT accuracy depends on real CreationVoiceHandler device bridge; LLM structuring quality depends on real Plugi |
| `star-compass` | outdoor | SHIP-INFRA | Real deviceorientation/deviceorientationabsolute accuracy depends on device magnetometer calibration; Star pro |
| `star-magnitude-scale` | audio | FIX | TTS output quality not verifiable in emulator; missing speak() function implementation (line 201 calls undefin |
| `steady-mode` | fun | SHIP | STT voice gate accuracy (used for critical action confirmation — quality depends on real speech recognition);  |
| `steampunk-dm-r1` | fun | SHIP-INFRA | Real LLM narrative quality and image generation fidelity require actual backend; emulated responses are mocked |
| `story-battle` | games | SHIP-INFRA | STT transcript quality determines gameplay fairness; LLM judging quality and JSON parse reliability (regex mat |
| `story-oracle` | games | SHIP | LLM passage quality, coherence, and genre fidelity cannot be verified in emulator; STT transcript accuracy for |
| `story-spark-r1` | games | SHIP | LLM chapter quality and length adherence unverifiable in emulator; STT transcript accuracy unverifiable; fallb |
| `story-starter` | games | SHIP-INFRA | LLM prompt quality and story rating accuracy require live gateway; STT transcript accuracy for voice continuat |
| `story-teller` | games | SHIP-INFRA | LLM feedback quality (hook/specifics/emotional_arc/ending scores and comments) depends on gateway model respon |
| `storyboard-gen` | games | FIX | STT transcription quality cannot be verified in emulator |
| `stress-pulse` | wellness | SHIP-INFRA | Real pulse/biometric sensing not available in emulator |
| `stressometer` | wellness | SHIP-INFRA | Voice analysis quality depends on OpenClaw backend; local fallback is a random-noise heuristic around baseline |
| `string-tuner` | audio | SHIP | Real mic audio quality and background noise immunity cannot be verified in emulator; FFT peak-bin pitch detect |
| `stroop-master` | fun | SHIP-INFRA | speak() TTS quality for result readout is device-only; ScoreTracker persistence via r1-gamification.js require |
| `style-transfer` | creative | SHIP | Real camera capture quality, real STT accuracy, and real style transfer model inference cannot be verified in  |
| `subscription-audit` | fun | FIX | STT accuracy depends on device audio pipeline; LLM analysis quality unverifiable in emulator |
| `sudoku-daily` | games | FIX | speak() TTS feedback requires real R1 audio bridge |
| `sun-angle-almanac` | outdoor | SHIP | Geolocation accuracy depends on device GPS/network; emulator resolves via navigator.geolocation mock or falls  |
| `sun-tracker-r1` | outdoor | FIX | STT accuracy for city names on device; open-meteo network reachability on R1 |
| `sunrise-sunset` | outdoor | SHIP-INFRA | API fetch depends on device network access and may fail offline; gateway requirement unclear |
| `sunrise-sunset-calendar` | outdoor | SHIP | Geolocation accuracy is device/network dependent — emulator uses Kansas fallback (39.5N 98.35W) |
| `superhero-creator` | fun | SHIP-INFRA | LLM-generated hero quality unverifiable in emulator; fallback guarantees functional result |
| `superhero-origin` | fun | SHIP | STT accuracy and LLM quality unverifiable in emulator; core wiring is sound |
| `superpower-assigner` | fun | SHIP | LLM response quality (creativity, humor) cannot be verified in emulator; uses mocked LLM |
| `survival-kit` | health | SHIP | LLM survival-plan/fire-advice quality (sendToLLM); STT transcript accuracy; TTS voice-guidance playback (R1.sp |
| `swarm-node` | vision | SHIP-INFRA | LLM response quality for each agent persona depends on real R1 LLM; STT transcript accuracy drives routing qua |
| `synonym-finder` | fun | SHIP | STT transcript quality is device-only; emulator mock returns fixed text so synonym coverage varies with mock w |
| `tamagotchi-r1` | fun | FIX | STT accuracy for species name recognition (cow/cat/dog/dragon/frog) cannot be verified in emulator |
| `tap-tempo` | fun | SHIP | Web Audio click sound audibility cannot be verified in emulator; relies on playClickSound() via AudioContext |
| `tap-tempo-r1` | fun | SHIP | Web Audio metronome click audibility cannot be verified in emulator |
| `tarot-reading` | games | FIX | Shake detection requires real accelerometer (devicemotion); emulator cannot trigger it; TTS via speak() qualit |
| `tax-total` | finance | SHIP | STT accuracy and parsing edge cases (non-English, complex amounts) cannot be fully verified in emulator |
| `tdee-calc` | fun | SHIP | STT accuracy and speech recognition quality cannot be tested in emulator |
| `temperature-converter` | fun | SHIP | STT accuracy for numeric input cannot be verified in emulator |
| `tempo-sync` | fun | SHIP-INFRA | AudioContext requires user-gesture unlock on device before first beat plays; R1.speak() TTS quality is device- |
| `tetris-r1` | games | SHIP | LED feedback (R1.setLED) and TTS speak() are no-ops in emu; Real high-score persistence depends on device R1.s |
| `text-extractor-pro` | learning | SHIP | LLM vision accuracy and text extraction quality cannot be verified in emulator; Camera capture quality depends |
| `text-quest-r1` | games | SHIP | LLM narration quality and scene coherence depend on real window.creation.sendMessage responses; STT transcript |
| `the-algorithm` | fun | SHIP | LLM response quality and R1.speak TTS audible only on device |
| `theremin-r1` | fun | SHIP | Real accelerometer sensor data quality; Real audio output quality; Real Web Audio API behavior on device |
| `this-day-history` | games | SHIP | Deep Dive (index.html:133-144) calls window.creation.sendMessage for LLM enrichment — mocked in emulator, work |
| `thought-lab` | fun | SHIP-INFRA | LLM response quality and relevance; LLM reasoning depth for philosophical synthesis; Speech synthesis naturaln |
| `threat-scope` | fun | SHIP-INFRA | OpenClaw 'threat-scope' skill must be running on user's machine to fetch live CVE briefs; first-run has no cac |
| `tide-clock` | fun | SHIP | Network availability for NOAA API; Tide data freshness/accuracy |
| `tie-dye-pattern` | creative | FIX | TTS speak() calls require device CreationAudioHandler |
| `tilt-dodge` | games | SHIP | Accelerometer tilt control cannot be verified in emulator — real device tilt feel and sensitivity (moveSpeed=1 |
| `tilt-kaleidoscope` | fun | SHIP-INFRA | Real accelerometer signal required for tilt response; emulator mocks motion with static/simulated values; LED  |
| `tilt-keyboard` | audio | FIX | speak() TTS feedback quality untestable in emulator; R1 physical rotate dial vs tilt ambiguity must be verifie |
| `tilt-lava` | fun | SHIP-INFRA | Real accelerometer signal required for tilt gameplay — emulator mocks devicemotion with zero values so blobs s |
| `tilt-maze` | games | SHIP | Real accelerometer/tilt signal cannot be exercised in emulator (harness flagged devicemotion dead because game |
| `tilt-pour` | fun | SHIP | Real accelerometer required for gameplay — tilt angle stays 0° in emulator so drops never spawn during emulati |
| `time-audit` | fun | SHIP-INFRA | STT accuracy for task name capture; LLM category parsing quality (local keyword fallback activates when LLM un |
| `time-capsule` | wellness | SHIP | STT transcript via CreationVoiceHandler is device-only; emulator yields empty transcript so finishRecording()  |
| `time-traveler-r1` | fun | SHIP | LLM response quality and persona believability (device-only test); STT transcription accuracy (device-only tes |
| `time-until-event` | fun | FIX | STT transcript quality and format cannot be verified in emulator; Storage persistence (R1.storageGet/Set) not  |
| `time-value` | fun | SHIP-INFRA | STT transcription accuracy (gateway/device-dependent); User natural language parsing edge cases (e.g., fractio |
| `times-table` | fun | SHIP | STT accuracy (speech-to-number parsing may fail on unclear speech); Speaker audio quality of problem announcem |
| `timezone-offset-chart` | creative | FIX | STT accuracy for spoken time strings cannot be verified in emulator |
| `timezone-world` | fun | SHIP | R1.speak() output (time announcement via onDoublePTT) is device TTS only; emulator mock silently no-ops |
| `tiny-violin` | fun | SHIP | LLM response quality determines remark wit and severity scoring accuracy; STT accuracy affects complaint parsi |
| `tip-calculator-advanced` | finance | SHIP | STT accuracy depends on device microphone |
| `tip-calculator-voice` | finance | FIX | STT accuracy dependent on device microphone; LLM parse quality |
| `tire-check` | fun | SHIP | STT accuracy; real tire pressure reading must come from user input |
| `todo-speech-logger` | fun | SHIP | STT accuracy depends on real device speech-to-text; emulator mocks this. |
| `tone-gen` | fun | SHIP | Actual audio playback quality and speaker output cannot be verified in emulator. |
| `touch-grass-reminder` | fun | SHIP | LLM response quality and tone calibration depend on real LLM at device time. |
| `tower-stacker-r1` | games | SHIP | speak() TTS feedback on score/game-over is device-only; led() red flash on game-over is device-only |
| `trail-notes` | audio | FIX | Compass bearing accuracy depends on real device accelerometer/magnetometer; emulator mocks this.; STT accuracy |
| `travel-kit` | fun | SHIP-INFRA | Live FX rates require OpenClaw bridge (ocSend/ocReceive); static fallback rates used when unavailable; STT des |
| `triangle-solver` | fun | SHIP | STT accuracy for numeric speech recognition depends on device STT engine. |
| `trigger-log` | fun | SHIP-INFRA | R1.speak() TTS quality/accuracy not verifiable in emulator; R1.setLED() visual feedback not verifiable in emul |
| `trigger-tracker` | fun | SHIP-INFRA | LLM analysis quality (backend /api/llm required); trigger type classification accuracy |
| `trivia-quiz` | games | SHIP | Network required for opentdb.com API fetch; emulator mocks this; real device needs internet; TTS speak() calls |
| `truth-or-dare` | games | SHIP | LLM-generated truth/dare quality unverifiable in emulator (mocked); STT player name recognition accuracy unver |
| `truth-timer` | fun | SHIP-INFRA | Accelerometer signal fidelity (emulator mocks accel; real device varies); tremor baseline validity depends on  |
| `tv-episode-tracker` | fun | SHIP | STT accuracy for 'show episode N' pattern (e.g., 'Breaking Bad episode 5') |
| `two-truths-one-lie-ai` | fun | SHIP | LLM quality of generated truths/lie unverifiable in emulator; STT topic recognition accuracy on real device; s |
| `typing-speed-test` | tools | SHIP | STT accuracy for speech-to-text conversion to words; speech-to-text latency and response quality (emulator use |
| `typing-tuner` | games | SHIP | speak() TTS feedback on correct/incorrect answer requires device STT/TTS bridge; setLED() green/red feedback r |
| `unit-converter-voice` | fun | SHIP-INFRA | LLM conversion accuracy and parsing quality; STT accuracy for spoken conversion requests |
| `unit-density` | fun | SHIP | STT accuracy depends on real speech input (emu mocks it) |
| `unit-economics` | fun | SHIP | LLM response quality depends on real Claude/backend; mock returns generic placeholder |
| `unit-weight-converter` | health | SHIP | STT accuracy depends on real speech input |
| `universe-scale` | audio | SHIP | TTS narration quality/speed depends on device speech engine; LED color changes require physical R1 hardware |
| `upc-lookup` | fun | SHIP | Camera capture and LLM vision analysis depend on real device (emu mocks both); UPC lookup via upcitemdb requir |
| `upholstery-yardage` | vision | SHIP | STT accuracy depends on real speech input |
| `uptime-percentage-calc` | fun | SHIP | STT accuracy depends on real device speech recognition; calculation logic is deterministic |
| `uv-timer` | fun | SHIP | STT accuracy for numeric input; UV index validation range 1-11 depends on correct speech recognition |
| `vent-box` | fun | SHIP | LLM response quality depends on actual Claude API; emulator provides mock response |
| `vet-vault` | health | SHIP-INFRA | LLM answer quality for VA Q&A; STT accuracy for questions/notes; camera DD214 OCR capture (real OpenClaw OCR r |
| `vibe-checker` | fun | SHIP | LLM vibe response quality and JSON parsing robustness depend on actual Claude API |
| `video-fps-duration` | fun | SHIP | STT transcription accuracy unmeasurable; app correctly parses first number from transcript |
| `villain-monologue-writer` | creative | SHIP | LLM response quality/tone cannot be verified in emulator (mocked); STT transcription accuracy unmeasurable; ap |
| `vine-boom` | fun | SHIP | Audio quality/perceptual fidelity unmeasurable in emulator; oscillator synthesis will work on device |
| `vinyl-cut-measurer` | fun | FIX | STT transcription accuracy unmeasurable; app only captures first numeric value |
| `vinyl-vault` | fun | SHIP | LLM vision identification accuracy depends on real model quality; STT filter (CreationVoiceHandler) accuracy c |
| `visual-alarm` | vision | FIX | speak() calls for alarm ready/start/clear/finish rely on R1 TTS bridge — not verifiable in emulator; led('flas |
| `vitamin-reminder` | health | SHIP-INFRA | Speech-to-text accuracy depends on device STT quality; input parsing assumes natural language (commas/and sepa |
| `vocab-builder` | learning | SHIP | Dictionary API availability (api.dictionaryapi.dev) and latency affect definition fetch; fallback renders 'Def |
| `vocab-quiz` | games | FIX | STT accuracy for 'word means definition' parsing depends on real speech recognition quality; TTS spoken prompt |
| `vocabulary-daily` | learning | SHIP | LLM response quality and format vary; parsing assumes 4-line format with [WORD]/[POS]/[DEF]/[EXAMPLE]; malform |
| `vocal-warm-up` | vision | SHIP-INFRA | Web Audio API tone playback requires device audio hardware; R1.speak() TTS quality for exercise-complete annou |
| `voice-aac` | audio | SHIP | TTS output quality and intelligibility on real hardware; STT accuracy for dysarthric speech in dictation mode; |
| `voice-calc` | fun | SHIP-INFRA | LLM JSON parsing quality determines arithmetic accuracy; STT accuracy required for all modes; Live FX rates ne |
| `voice-chess` | games | FIX | STT recognition quality for algebraic notation is device-only; R1.blinkLED feedback is device-only |
| `voice-commit` | fun | SHIP-INFRA | STT accuracy for git command phrases (e.g. 'open PR', 'merge main') on R1 hardware; LLM commit message quality |
| `voice-draft` | fun | SHIP-INFRA | STT accuracy and LLM formatting quality require live device bridges; Machine save (saveToMachine via ocRun/R1. |
| `voice-guide` | fun | SHIP-INFRA | Camera vision quality (scene description accuracy, OCR fidelity, hazard detection) depends on OpenClaw backend |
| `voice-looper` | audio | SHIP | Speech-to-text accuracy and audio playback quality depend on device; emulator provides fallback transcript ('p |
| `voice-novel` | creative | SHIP-INFRA | LLM story continuation quality and genre fidelity unverifiable in emulator; STT accuracy for user prose input  |
| `voice-poem` | creative | SHIP-INFRA | LLM poem quality and adherence to form instructions (haiku syllables, sonnet meter, limerick AABBA) cannot be  |
| `volume-scaler` | audio | SHIP | STT accuracy depends on device audio/network; emulator mocks speech-to-text with placeholder transcript |
| `walk-cast` | fun | SHIP-INFRA | STT transcript quality determines episode description accuracy; OpenClaw walk-cast skill must be deployed and  |
| `walk-pace` | fun | SHIP | Accelerometer step-detection threshold (13g) and window (8s) are tuned for walking; emulator cannot simulate t |
| `wall-sit-timer` | fun | SHIP | R1.speak() TTS audio cues (countdown at 10s intervals, start/end prompts) cannot be verified in emulator; R1.s |
| `warren-keep` | games | FIX | Web Audio synth sounds depend on AudioContext unlock on first touch; Canvas pixel density on R1 screen may dif |
| `wasteland-dm-r1` | fun | SHIP-INFRA | LLM response parsing and image generation (Pollinations API at line 192) require live backend; emulator timeou |
| `water-intake` | health | SHIP-INFRA | Milestone speech-output quality depends on device TTS; emulator mocks CreationAudioHandler.postMessage |
| `water-intake-log` | health | SHIP | TTS quality depends on device speech engine; optional 2-hour hydration reminder (line 339-341) fires only on r |
| `water-target` | games | SHIP | STT accuracy for numeric weight input cannot be verified in emulator; TTS readback of result requires real dev |
| `watering-log` | health | SHIP | TTS quality on device |
| `weather-mood` | wellness | SHIP-INFRA | LLM response quality and latency depend on gateway/device; Open-Meteo API fetch requires HTTPS connectivity |
| `weather-now-r1` | outdoor | SHIP | STT accuracy depends on device microphone and speech engine; real API latency varies |
| `weather-watch` | outdoor | SHIP-INFRA | TTS voice quality and latency (R1.speak line 491, 504); Open-Meteo fetch requires HTTPS; real LED blinking (li |
| `wedding-age-calc` | fun | SHIP | TTS quality on device |
| `week-number` | fun | SHIP | STT accuracy depends on device microphone quality |
| `weekly-review` | fun | SHIP-INFRA | LLM response quality varies; summary generation timeout at 60s |
| `western-dm-r1` | fun | SHIP-INFRA | LLM response quality and JSON parsing robustness critical to gameplay; image generation from Pollinations API  |
| `whack-a-mole-r1` | games | FIX | speak() calls via CreationAudioHandler cannot be verified in emulator |
| `what-if-machine` | fun | SHIP-INFRA | LLM response quality and reasoning accuracy essential to app value |
| `whisper-phone` | fun | SHIP-INFRA | STT accuracy; TTS speech quality; mood categorization subjective |
| `whisper-quiz` | games | SHIP | LLM question quality and JSON parse reliability depend on on-device R1 model output; STT transcript accuracy d |
| `whiteboard-reader` | learning | SHIP | Camera capture quality; LLM OCR accuracy on handwriting; image quality affects transcription fidelity |
| `wikipedia-rabbit-hole` | fun | SHIP | LLM quality of topic extraction cannot be verified in emulator; Wikipedia API availability and response latenc |
| `wind-chill-calc` | fun | SHIP | Speech-to-text accuracy and transcription quality depend on device hardware |
| `windows-xp-startup` | creative | FIX | Web Audio AudioContext playback cannot be verified in emulator — actual chime sound only testable on device |
| `wine-cellar` | vision | SHIP | LLM wine identification accuracy depends on label visibility and model quality; Camera capture quality cannot  |
| `wine-expert` | fun | SHIP-INFRA | Wine backend pairing queries and real LLM responses require gateway; app displays static fallback data only |
| `wine-label` | vision | SHIP | Camera capture and real wine label vision accuracy cannot be verified in emulator; LLM OCR/wine identification |
| `wishlist-keeper` | fun | SHIP | speech-to-text recognition accuracy cannot be verified in emulator |
| `word-chain` | games | SHIP | LLM seed word quality and word validation accuracy untestable in emulator; STT transcript accuracy for word ca |
| `word-fluency` | games | SHIP-INFRA | STT word-boundary accuracy is device-only; emulator mock fires sttEnded with synthetic transcript; speak() TTS |
| `word-gun` | games | SHIP | STT quality determines whether spoken word is captured accurately; LLM judge quality determines fairness of co |
| `word-ladder-ai` | games | FIX | All word entry is via STT (R1.startSTT) — no keyboard fallback; accuracy depends on device STT quality; r1-bac |
| `word-ladder-solver` | games | FIX | Speech feedback via CreationAudioHandler (speak()) cannot be verified in emulator |
| `word-lookup` | games | FIX | STT via CreationVoiceHandler (longPressStart path) cannot be verified in emulator; Spoken phonetic readback vi |
| `word-of-day` | games | SHIP-INFRA | LLM word quality and variety depend on gateway availability; STT accuracy for sentence grading cannot be verif |
| `work-day-counter` | fun | FIX | STT date parsing from natural language (e.g., 'June 30 2026') depends on backend transcript normalization |
| `working-memory` | games | SHIP | STT accuracy for digit recognition is device-only — emulator mock always returns a transcript string; AudioCon |
| `world-builder` | fun | SHIP-INFRA | LLM response quality, coherence across generation steps; speech synthesis (web SpeechSynthesis API reliability |
| `world-clock` | fun | SHIP | STT accuracy for city name recognition (uses CreationVoiceHandler); LLM response quality for unrecognized citi |
| `world-records` | fun | SHIP-INFRA | LLM response quality for challenge generation depends on gateway availability and model quality |
| `would-i-lie` | fun | SHIP-INFRA | LLM statement generation and lie truthfulness depend on gateway response quality; Game relies entirely on LLM— |
| `would-you-rather` | fun | SHIP | TTS quality depends on device speech engine |
| `yoga-pose-sequence` | health | SHIP | TTS quality depends on device speech engine; Auto-timer holds assume user will remain attentive to screen |
| `zen-koan` | fun | FIX | Bell audio (AudioContext) may not play on R1 device without user gesture unlock; STT via R1.input.startSTT is  |
| `zombie-dm-r1` | fun | SHIP-INFRA | LLM narrative quality, JSON parsing robustness, and state validity depend on gateway response; STT accuracy an |
| `zzt-r1` | fun | SHIP | swipe gesture detection depends on R1 hardware touch surface fidelity; LED color calls (setLED) and speak() ca |

## Plus: spot-check a sample of SHIP apps on-device (layout, controls, exit).

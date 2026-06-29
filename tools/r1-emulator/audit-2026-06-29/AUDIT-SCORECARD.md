# Warren Production-Readiness Scorecard — 2026-06-29

**987 apps** · graded 987 · ungraded 0

| Grade | Count | Share |
|---|--:|--:|
| SHIP | 538 | 54.5% |
| SHIP-INFRA | 204 | 20.7% |
| FIX | 242 | 24.5% |
| DEAD | 3 | 0.3% |

_Combined grade = f(emulator tier, functional verdict, infra status). Only SHIP is public-ready with no extra infra._

## SHIP — 538

| slug | category | emu | functional | infra | conf | by | note |
|---|---|---|---|---|--:|---|---|
| `20-questions` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | Complete game loop; dead-input flags are false positives (emulator fires control |
| `accel-test` | fun | WARN | WORKS | STANDALONE | 0.88 | haiku | Harness flagged sideClick as dead but app intentionally listens for it (line 65) |
| `admin` | uncategorized | OK | WORKS | STANDALONE | 0.92 | haiku | Full CRUD for suggestions, apps, activity. sessionStorage auth gate solid. All U |
| `advice-slip` | fun | WARN | WORKS | STANDALONE | 0.87 | haiku | API fetch, storage, TTS integration all wired correctly. sideClick flagged dead  |
| `affirmation-loop` | audio | WARN | WORKS | STANDALONE | 0.9 | haiku | Fully functional standalone app with proper state machine. No real defects. |
| `age-calculator` | fun | WARN | WORKS | STANDALONE | 0.85 | haiku | Robust two-screen calculator with correct age math. scrollDown dead flag is fals |
| `air-guitar-judge` | audio | OK | WORKS | STANDALONE | 0.85 | haiku | Complex multi-screen game with proper state machine and LLM integration. All cor |
| `airhorn` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Dead-simple working app. One-screen, deterministic audio synthesis. |
| `allergy-voice-card` | games | OK | WORKS | STANDALONE | 0.78 | opus | Multi-screen STT+LLM+TTS allergy card; core logic correctly wired, runs on on-de |
| `alliteration-builder` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Clean two-screen flow (home→alliteration); consonant cycling and phrase lookup w |
| `ambient-composer` | audio | OK | WORKS | STANDALONE | 0.95 | haiku | Core audio loop is deterministic and works: scheduling, tempo cycling, play/paus |
| `anagram-finder` | fun | WARN | WORKS | STANDALONE | 0.96 | haiku | scrollUp flagged dead: only implemented in home screen (line 287 guarded by S.sc |
| `animation-frame-chart` | creative | OK | WORKS | STANDALONE | 0.9 | sonnet | Solid standalone calculator; core math and all four input handlers are correctly |
| `anxiety-hamster` | wellness | OK | WORKS | STANDALONE | 0.92 | sonnet | Solid app; accelerometer→frantic→LLM pipeline is correctly wired; innerHTML on t |
| `api-rate-limit-planner` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Fully functional calculator app with working state persistence and proper input  |
| `api-tester-r1` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Multi-screen API testing app with working request history, response display, and |
| `apology-generator` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Functional multi-screen app with working LLM integration (mocked in emulator), p |
| `aqua-dose` | health | OK | WORKS | STANDALONE | 0.96 | haiku | Fully functional health/utility app with correct dosing math, treatment cycling, |
| `argument-settler` | vision | OK | WORKS | STANDALONE | 0.95 | haiku | App correctly implements STT→LLM→verdict flow; all screen transitions and state  |
| `art-appraiser` | creative | WARN | WORKS | STANDALONE | 0.92 | haiku | Core camera→LLM→appraisal flow implemented correctly; scrollUp false positive do |
| `asteroids-r1` | games | OK | WORKS | STANDALONE | 0.95 | sonnet | Complete working asteroid shooter — game loop, collision, splitting, wave progre |
| `astral-chart` | creative | WARN | WORKS | STANDALONE | 0.92 | sonnet | Both screenshots show loading screen due to 1200ms init delay; all dead inputs a |
| `astronomy-tonight` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | Scroll and PTT handlers are correctly wired; dead-input flags are false positive |
| `audio-frequency-chart` | audio | OK | WORKS | STANDALONE | 0.98 | haiku | Complete, working reference tool; all navigation and display logic correct; no d |
| `audio-trim-calc` | audio | OK | WORKS | STANDALONE | 0.96 | haiku | All calc logic sound; STT→parse→display flow correct; storage load/save present; |
| `aurora-art` | creative | OK | WORKS | STANDALONE | 0.88 | sonnet | Core aurora animation is fully self-contained and works; 4 missing-file script t |
| `bake-converter` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | Solid utility app; conversions are correct, STT integration is sound, UI navigat |
| `baking-ratio-scale` | audio | OK | WORKS | STANDALONE | 0.9 | haiku | Clean reference utility; correctly implements baker's ratios for three dough typ |
| `balance-beam` | games | OK | WORKS | STANDALONE | 0.9 | sonnet | Game loop, physics, all screens, and controls are correctly implemented; longDes |
| `barometer-pressure-guide` | vision | OK | WORKS | STANDALONE | 0.95 | haiku | Simple, correct reference tool; pressure forecasting logic is sound and based on |
| `base-converter` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Clean math, correct number base conversion, all inputs wired correctly. |
| `battery-life-chart` | creative | OK | WORKS | STANDALONE | 0.97 | haiku | Simple lookup table with correct indexing, no edge cases, all flows tested. |
| `bead-pattern-scaler` | audio | OK | WORKS | STANDALONE | 0.92 | haiku | Scaling math correct, bounds enforcement solid, input parsing deterministic. |
| `bearing-hunter` | games | OK | WORKS | STANDALONE | 0.88 | sonnet | Solid standalone compass game; contrast CSS fix needed for WCAG AA compliance on |
| `beat-sequencer` | audio | WARN | WORKS | STANDALONE | 0.85 | haiku | Core sequencer logic is sound; contrast is the only real issue (CSS color bump). |
| `beer-og-abv-calc` | fun | OK | WORKS | STANDALONE | 0.96 | haiku | Correct ABV math, sensible simplified IBU estimator, color grading by specific g |
| `bmi-calc` | health | OK | WORKS | STANDALONE | 0.95 | haiku | Two-screen UI (home/calc) loads and switches correctly. All inputs (sideClick, s |
| `bmi-voice` | health | WARN | WORKS | STANDALONE | 0.8 | opus | Standalone BMI math is correct and deterministic for primary feet+inches+lbs inp |
| `boardgame-shelf` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | scrollUp flagged dead is a false positive — showBrowse() correctly changes S.scr |
| `body-fat-est` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Two-screen UI works. Navy formula implementation verified for both genders with  |
| `book-catalog` | fun | WARN | WORKS | STANDALONE | 0.9 | sonnet | Full scan→identify→save→browse→sort→stats loop is correctly implemented; scroll  |
| `boss-button` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Simple two-screen toggle works correctly. No issues detected. |
| `bpm-breathe` | audio | OK | WORKS | STANDALONE | 0.9 | haiku | Core breathing animation and pattern cycling work perfectly. Contrast is fixable |
| `bpm-counter` | audio | OK | WORKS | STANDALONE | 0.92 | haiku | Core BPM tap-and-calculate logic is correct. Contrast is the only issue, easily  |
| `bpm-detector` | audio | OK | WORKS | STANDALONE | 0.9 | haiku | BPM calculation logic is mathematically correct. Reference tempo scroll works. A |
| `bra-size-converter` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Cup cycling works correctly via modulo wrap. All conversions (UK/EU/AU) are appl |
| `brain-guess-age-photo` | creative | OK | WORKS | STANDALONE | 0.95 | haiku | Fully functional game loop with correct scoring logic. Uses mock SVG photos in e |
| `brain-number-cracker` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Core game logic is sound: code generation, hot/cold feedback, and STT bridge all |
| `brain-riddle-vault` | games | WARN | WORKS | STANDALONE | 0.92 | sonnet | scrollDown intentionally no-ops (by design); all 12 riddles, hint reveal, penalt |
| `brain-word-scramble` | games | WARN | WORKS | STANDALONE | 0.9 | sonnet | Full game loop works: random word, scramble display, 30s timer, PTT->STT guess,  |
| `bread-baker-formula` | learning | OK | WORKS | STANDALONE | 0.93 | haiku | Baker's percentage calculator correctly wired to STT input. Ratios hardcoded and |
| `breakout-r1` | games | OK | WORKS | STANDALONE | 0.95 | sonnet | Solid breakout implementation; ball physics, brick collision, level progression, |
| `breakup-text-grader` | games | OK | WORKS | STANDALONE | 0.9 | sonnet | All 6 screens reachable, input wiring correct, parse/render logic sound; core fu |
| `breath-coach` | wellness | WARN | WORKS | STANDALONE | 0.97 | sonnet | longPressEnd handler is intentionally empty (R1 SDK pattern); scrollDown is wire |
| `breathing-box` | wellness | OK | WORKS | STANDALONE | 0.95 | sonnet | Core box-breathing loop and animation are fully correct; only issue is two low-c |
| `brew-ratio` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Complete functional app: ratio math, method cycling, and STT-to-display pipeline |
| `bug-id` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | 4 screens declared and rendered. Camera and LLM bridges properly called. History |
| `buncho` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Pure game logic, no external deps. State machine correct. 2 screens, scroll/PTT/ |
| `bureaucracy-sim` | fun | WARN | WORKS | STANDALONE | 0.85 | haiku | Bundle flagged sideClick as dead on home but that's intentional—home uses longPr |
| `burp-rater` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | 6 screens declared, event handling correct (sideClick, longPressStart/End at lin |
| `burrow-knight` | games | OK | WORKS | STANDALONE | 0.86 | opus | Complete Metroidvania loop: movement, combat, ability gates, boss/victory flow,  |
| `caffeine-calculator` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Core logic correct; STT parsing at line 343 uses regex to extract first number f |
| `calorie-deficit-plan` | health | OK | WORKS | STANDALONE | 0.95 | haiku | Thermodynamic formula correct: 3500 cal per lb deficit, spread over 7 days = dai |
| `camp-notes` | audio | OK | WORKS | STANDALONE | 0.96 | haiku | Clean implementation: 3-screen flow (home→list→editor) fully wired. Storage uses |
| `candle-wax-calc` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | Well-built calc app. Both screens render. Scroll controls depth correctly (±0.1  |
| `capability-demo` | fun | WARN | WORKS | STANDALONE | 0.85 | haiku | Canonical well-built app. Compass sensor (rotate input) cannot signal in emulato |
| `capacitor-code` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Excellent mini-tool. No defects. Logic is simple and correct. Emulator grade=OK  |
| `capital-quiz` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | Solid standalone quiz loop; only defects are two low-contrast helper-text colors |
| `card-binder` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | scrollUp dead-input is a false positive — handler wired at line 883, both scroll |
| `carrot-defense` | vision | WARN | WORKS | STANDALONE | 0.92 | sonnet | Full tower defense loop works: enemy pathing, tower targeting/damage, wave progr |
| `cat-facts` | learning | WARN | WORKS | STANDALONE | 0.85 | haiku | App works. Dead-input flags are false positives. Contrast on hint could be impro |
| `cat-translator-r1` | fun | OK | WORKS | STANDALONE | 0.9 | sonnet | Complete PTT→STT→LLM→display loop; archive and canvas cat face both implemented; |
| `centipede-r1` | fun | OK | WORKS | STANDALONE | 0.92 | sonnet | Simplified centipede (single falling segment per wave, no lateral movement) but  |
| `chakra-balance` | wellness | OK | WORKS | STANDALONE | 0.92 | sonnet | LLM call wrapped in if(false) so app is fully standalone; infra_status should be |
| `chemistry-lab` | learning | WARN | WORKS | STANDALONE | 0.92 | haiku | Core logic sound; dead input flags are false positives (app expects scroll for s |
| `choose-your-fate` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | Full game loop is correct; contrast-only issue is a CSS one-liner; scrollDown fa |
| `chord-machine` | audio | OK | WORKS | STANDALONE | 0.9 | haiku | Audio synthesis logic correct (sine oscillators, envelope); STT fallback to time |
| `chord-whisper` | audio | WARN | WORKS | STANDALONE | 0.92 | sonnet | longPressEnd flagged dead by harness because handleLongPressEnd() is near-empty, |
| `chore-roulette` | fun | WARN | WORKS | STANDALONE | 0.88 | haiku | Spin animation and random selection correct; dead input flags are false positive |
| `chuck-norris` | fun | WARN | WORKS | STANDALONE | 0.85 | haiku | Dead input flags are false positives (sideClick correctly triggers fetchJoke, sc |
| `ci-fire-alarm` | vision | OK | WORKS | STANDALONE | 0.88 | sonnet | Solid CI dashboard; public GitHub API, no private infra; alarm, board, and nav a |
| `circle-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Math correct; no input errors; async storage properly awaited; emulator grade=OK |
| `clawhound-trophy-room` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | Scrolling is intentionally disabled (only home screen scrolls trophy-body div in |
| `client-brief-r1` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | All input handlers wired correctly (sideClick and longPressStart trigger state t |
| `clock-art` | creative | WARN | WORKS | STANDALONE | 0.88 | sonnet | All 5 clock styles render real time; scroll/PTT wiring correct; dead inputs are  |
| `closed-caption-timing` | vision | OK | WORKS | STANDALONE | 0.94 | haiku | App correctly implements timing model: 5 wps baseline, 0.8-1.2 speed factors, an |
| `clothing-care-decoder` | vision | OK | WORKS | STANDALONE | 0.96 | haiku | Symbol lookup, scroll bounds checking, and display all correct. No state corrupt |
| `clothing-size-chart` | creative | WARN | WORKS | STANDALONE | 0.93 | haiku | Size lookup logic is correct; scrollDown intentionally has no action (line 345-3 |
| `cocktail-strength-calc` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Solid standalone calculator. All core logic is correct and all inputs are proper |
| `cognitive-coach` | fun | WARN | WORKS | STANDALONE | 0.88 | sonnet | post-await-fix re-grade — boots confirmed; endSession() correctly marked async a |
| `coin-tray` | finance | WARN | WORKS | STANDALONE | 0.92 | sonnet | scrollUp/scrollDown only respond on browse/stats screens (by design); longPressE |
| `cold-emailer` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Core workflow is complete and all major features (voice capture, email generatio |
| `collection-value` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | Full workflow is implemented: capture→analyze→display result→save→browse history |
| `collector` | fun | WARN | WORKS | STANDALONE | 0.88 | sonnet | All 7 screens implemented correctly; dead inputs are false positives — scroll/si |
| `color-breathe` | wellness | WARN | WORKS | STANDALONE | 0.92 | sonnet | Fully standalone breathing-animation app; all core logic is deterministic canvas |
| `color-of-day` | creative | WARN | WORKS | STANDALONE | 0.95 | haiku | All flagged dead inputs are false positives — the sideClick fires but is guarded |
| `color-poet` | creative | WARN | WORKS | STANDALONE | 0.88 | sonnet | longPressEnd fires a no-op handler by design (app acts on longPressStart); synth |
| `color-quest` | creative | OK | WORKS | STANDALONE | 0.9 | haiku | scrollUp flagged as dead but the handler at line 535-552 is correctly wired; no  |
| `comic-longbox` | fun | WARN | WORKS | STANDALONE | 0.88 | sonnet | scrollUp flagged dead is a false positive — handler at line 896 correctly naviga |
| `compass-draw` | creative | WARN | WORKS | STANDALONE | 0.88 | sonnet | Motion-art app: tilt to draw colored lines by compass direction, PTT to clear —  |
| `compass-quest` | games | OK | WORKS | STANDALONE | 0.9 | sonnet | Fully self-contained tilt compass game; NEEDS_GATEWAY is a false positive from a |
| `complain-o-meter` | fun | WARN | WORKS | STANDALONE | 0.88 | haiku | sideClick is dead because STT/voice handler is emulated but transcript never arr |
| `compliment-cannon` | games | WARN | WORKS | STANDALONE | 0.95 | sonnet | NEEDS_GATEWAY bundle flag is a false positive caused by importing r1-backend-cli |
| `compliment-machine` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | No dead inputs — all wired correctly. Home screen shows count, PTT for complimen |
| `compost-mixer` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Robust STT → calculation → ratio display. All inputs wired correctly; no contras |
| `compression-ratio-test` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Core logic (size input → format cycling → compression estimate) correctly wired; |
| `concrete-mixer` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Pure calculation app; inputs fully wired, math verified, no infra needed. Robust |
| `conspiracy-fact-checker` | learning | OK | WORKS | STANDALONE | 0.92 | haiku | Clean implementation. All 6 screens render and navigate. LLM integration uses co |
| `conspiracy-generator` | fun | OK | WORKS | STANDALONE | 0.91 | haiku | Correct two-stage voice input pattern. State machine (S.inputCount) tracks progr |
| `countdown-days` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | scrollUp/scrollDown flagged dead are intentional—only active when target date ex |
| `cpr-coach` | health | WARN | WORKS | STANDALONE | 0.82 | opus | CPR coach core loop (metronome/counter/30:2 cycle/timer/results) is correct and  |
| `crab-rave` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | sideClick flagged dead is false positive—handler at line 241 wires it correctly  |
| `cryptogram-solver-helper` | finance | OK | WORKS | STANDALONE | 0.88 | sonnet | Solid Caesar cipher tool; all inputs wired; canvas frequency chart functional; S |
| `currency-glance` | fun | WARN | WORKS | STANDALONE | 0.96 | haiku | sideClick flagged dead is false positive—handler at line 251 is correctly wired  |
| `cursed-advice-column` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Multi-screen flow works correctly; storage persists history; all inputs function |
| `dad-joke-api` | fun | WARN | WORKS | STANDALONE | 0.85 | haiku | Contrast fix: change #hint color from #5a4a60 to #9a8a90 or similar. Flagged dea |
| `dad-joke-engine` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Identical architecture to cursed-advice-column; all inputs functional; history p |
| `daily-calendar-view` | vision | OK | WORKS | STANDALONE | 0.98 | haiku | Pure deterministic calendar logic; all inputs verified functional; date persiste |
| `daily-dare` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | Fully standalone — 50 local dares, no backend required; scroll dead-input flags  |
| `database-size-estimate` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Clean single-purpose calculator; scrollUp/scrollDown adjust row count as intende |
| `days-between` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | Scrolls correctly only fire when startDate is set; false-positive from emulator  |
| `deal-checker` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | Solid utility; scrollUp/scrollDown toggle field selection (line 351-363); long p |
| `debate-sparring` | vision | WARN | WORKS | STANDALONE | 0.88 | haiku | Minor UX issue: first-run sideClick on home doesn't initiate debate. Should chec |
| `decibel-reference` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Pure reference app, no backend, no AI; all logic local and correct. |
| `decimal-to-fraction` | learning | OK | WORKS | STANDALONE | 0.9 | sonnet | Core decimal-to-fraction logic is correct and all controls are wired; canvas siz |
| `decision-coin` | finance | OK | WORKS | STANDALONE | 0.85 | haiku | Core logic (random flip, conditional display) is sound. STT variance risk is dev |
| `desert-lookup` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | All 20 deserts loaded statically; scroll clamping is correct math; dead inputs a |
| `desk-cow` | fun | OK | WORKS | STANDALONE | 0.9 | sonnet | Solid virtual pet loop; longPressStart in emulator inputs list is SDK-injected,  |
| `devnotes` | uncategorized | WARN | WORKS | STANDALONE | 0.95 | sonnet | Documentation page, not an interactive R1 app; core purpose (displaying SDK refe |
| `dew-point-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Clean two-screen flow with correct math; uses R1.storage for persistence. No rea |
| `dice-roller-advanced` | games | OK | WORKS | STANDALONE | 0.95 | sonnet | Solid standalone dice roller; all R1 inputs wired and correct; minor label misma |
| `dice-tower` | tools | OK | WORKS | STANDALONE | 0.88 | opus | Dice roller works correctly across all 3 screens; only defect is marketing copy  |
| `digital-cat` | fun | OK | WORKS | STANDALONE | 0.92 | sonnet | Core pet interaction loop (PTT to enter, scroll to offer treats, mood+emoji upda |
| `digital-plant` | outdoor | WARN | WORKS | STANDALONE | 0.88 | sonnet | sideClick flagged dead by harness is a false positive - no plant in initial stat |
| `discount-calc` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | Solid two-screen calculator; math is correct and input handling is robust (valid |
| `dna-explainer` | fun | WARN | WORKS | STANDALONE | 0.85 | haiku | Glossary logic and LLM integration are solid. Three false-positive dead inputs ( |
| `dodger-r1` | games | OK | WORKS | STANDALONE | 0.95 | sonnet | Full game loop correct; tilt + scroll + swipe + PTT all wired; STANDALONE; canva |
| `dog-breeds` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | sideClick is primary input; 2-tap favoriting works. Contrast issue on instructio |
| `dog-years` | vision | OK | WORKS | STANDALONE | 0.95 | haiku | Multi-screen flow works (home→convert). Math verified. No contrast issues. No de |
| `doom-r1` | fun | OK | WORKS | STANDALONE | 0.97 | sonnet | Full raycaster FPS with textures, enemy AI, doors, pickups, win/lose states — al |
| `dragon-tale` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | scrollUp/scrollDown not dead—they scroll the story area (JS modifies scrollTop). |
| `drama-button` | fun | OK | WORKS | STANDALONE | 0.88 | sonnet | Single-purpose PTT sound toy; fully standalone; longPressStart in emu.inputs but |
| `drum-kit-r1` | audio | WARN | WORKS | STANDALONE | 0.88 | haiku | Tap input works fully. Tilt flagged dead correctly—device-only. Contrast on inst |
| `dungeons` | games | OK | WORKS | STANDALONE | 0.95 | sonnet | Full game loop verified: character creation, exploration, combat, rest, death/re |
| `dupe-finder` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Core logic solid: speech-to-item list, LLM-driven duplicate grouping, multi-scre |
| `element-quiz` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | sideClick dead-input is a false positive (emulator fires while busy=true on boot |
| `embroidery-floss-calc` | finance | OK | WORKS | STANDALONE | 0.9 | haiku | Clean calculation app. Math is correct (area * density * cost-per-strand). Multi |
| `emergency-card` | health | WARN | WORKS | STANDALONE | 0.88 | opus | Fully standalone on-device app (STT/TTS/LED/local-storage); bundle NEEDS_GATEWAY |
| `encryption-strength` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Password entropy calculation is mathematically correct; scroll and PTT inputs pr |
| `error-404-motivation` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Multi-screen flow correct; LLM mock returns valid response; state transitions pr |
| `essay-critic` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | Feedback parsing robust; multi-screen navigation correct; history persistence wo |
| `evil-laugh-trainer` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Laugh timing and LLM coaching flow complete; history persistence works; score ex |
| `exchange-rate-snapshot` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Conversion math correct; multi-currency selection wired; STT→storage flow solid. |
| `excuse-factory` | learning | OK | WORKS | STANDALONE | 0.95 | haiku | All deterministic flows verified: screen navigation, storage persistence, LLM me |
| `excuse-grader` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | All logic flows verified: STT → LLM call → response parsing → history save → dis |
| `existential-life-coach` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | Philosopher selection, prompt routing, storage, and screen flow all correct. Mul |
| `expense-splitting` | finance | OK | WORKS | STANDALONE | 0.96 | haiku | All math correct: division, rounding to 2 decimals. Scroll cycling, storage, scr |
| `exposure-triangle` | fun | OK | WORKS | STANDALONE | 0.97 | haiku | EV math verified against APEX standard. All equivalent calculations are mathemat |
| `eyelet-spacing-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Core calculation logic is correct; PTT-driven STT input flow works as designed. |
| `f-stop-aperture-calc` | fun | WARN | WORKS | STANDALONE | 0.98 | haiku | Scroll dead-input flag is false positive; handlers only active on fstop screen,  |
| `fabric-dye-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | All input handlers live; fabric cycling and dye calculation both work correctly. |
| `fabric-shrinkage-calc` | fun | OK | WORKS | STANDALONE | 0.96 | haiku | Core browsing and display logic is correct; no calculation errors. |
| `fabric-yardage-converter` | vision | OK | WORKS | STANDALONE | 0.96 | haiku | Conversion formula and UI input handling both correct; 5% waste margin applied a |
| `fart-suite` | creative | WARN | WORKS | STANDALONE | 0.92 | haiku | sideClick dead-input likely false positive (emulator event mock issue). Core far |
| `field-medic` | health | WARN | WORKS | STANDALONE | 0.92 | sonnet | Fully deterministic protocol reference + TQ timer work standalone; SOAP LLM path |
| `field-memory` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | scrollDown flagged dead because 0 memories exist at test time; handler at line 4 |
| `figure-archive` | vision | WARN | WORKS | STANDALONE | 0.92 | sonnet | scrollUp flagged dead is a false positive — it navigates home->browse and back c |
| `filament-weight-check` | health | WARN | WORKS | STANDALONE | 0.95 | haiku | Density-volume calculation is correct. scrollDown falsepos is intentional (app c |
| `finger-drum` | audio | WARN | WORKS | STANDALONE | 0.88 | sonnet | Solid standalone drum machine; sideClick dead-flag is false positive (intentiona |
| `fitness-leg-lift-counter` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | Core logic is correct: accelerometer polling → motion delta detection → rep coun |
| `fitness-stand-timer` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | Scroll is intentionally unused on home screen; only active on settings screen pe |
| `flag-quiz` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | Full quiz loop works standalone; STT voice path and MC scroll path both correctl |
| `flappy-r1` | games | OK | WORKS | STANDALONE | 0.9 | sonnet | Solid Flappy Bird implementation; all game states work; sideClick is the sole in |
| `flash-card` | games | WARN | WORKS | STANDALONE | 0.92 | sonnet | Dead inputs are all false positives: longPressEnd is intentionally a no-op (line |
| `flashcard-factory` | games | OK | WORKS | STANDALONE | 0.85 | sonnet | All 6 screens reachable, full create-review-navigate loop correctly implemented; |
| `flexibility-timer` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | Fully self-contained stretch timer; scroll/PTT/double-click all wired correctly; |
| `focus-drone` | fun | WARN | WORKS | STANDALONE | 0.88 | sonnet | Solid standalone binaural-beat timer; all controls correctly wired; dead-input f |
| `focus-interval-counter` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Clean Pomodoro logic; all inputs wired correctly. State persists. No issues. |
| `focus-mode` | fun | WARN | WORKS | STANDALONE | 0.95 | sonnet | All dead inputs are intentional no-ops or SDK-abstracted sensor events; full Pom |
| `food-macro-cam` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | Scroll is only dead on home (intentional); active on result/browse. LLM calls ar |
| `food-storage-timer` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | STT→log→expiry-calc flow complete. Warning logic (lines 246-248) fires on calc;  |
| `fortune-cookie-factory` | audio | OK | WORKS | STANDALONE | 0.88 | sonnet | Fully functional fortune-cookie app; shake+PTT both trigger LLM fortune generati |
| `fortune-teller` | audio | WARN | WORKS | STANDALONE | 0.9 | haiku | Functional standalone app. Dead input is false positive (LLM call mocked by emul |
| `frame-matting-calc` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | No dead inputs. All controls responsive. Math correct. Multi-screen flow works.  |
| `frost-checker` | fun | OK | WORKS | STANDALONE | 0.91 | haiku | Zone data complete. Scroll properly toggles spring/fall. STT pattern match solid |
| `fuel-calc` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | Core calculation correct. Multi-screen flow works. All inputs responsive. Numeri |
| `fuel-efficiency-tracker` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | STT fallback spoken feedback present; logic is correct and testable in emulator  |
| `funko-vault` | fun | WARN | WORKS | STANDALONE | 0.82 | sonnet | Full scan-identify-save-browse-stats loop correctly implemented; tip jar long-pr |
| `gallery-index` | uncategorized | WARN | WORKS | STANDALONE | 0.95 | sonnet | Scroll dead-input flags are false positives — handlers exist and call scrollBy o |
| `garden-guide` | vision | WARN | WORKS | STANDALONE | 0.92 | sonnet | Fully functional garden tracker; scroll dead-input flags are false positives (sc |
| `garden-spacing-guide` | vision | OK | WORKS | STANDALONE | 0.93 | haiku | All 3 screens render; multi-screen navigation works; plant calculation is mathem |
| `geography-trivia` | games | WARN | WORKS | STANDALONE | 0.85 | sonnet | All three dead inputs are false positives — sideClick gated by busy during auto- |
| `git-status-pocket` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | 6-screen navigation fully functional. All input handlers (sideClick, longPressSt |
| `glaze-ceramic-mixer` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | 2-screen flow complete. sideClick triggers STT, scrollUp/scrollDown adjust tempe |
| `glove-size-reference` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | 2-screen navigation solid. Scroll input is core mechanic and works correctly. Si |
| `golden-light` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | Scroll handlers exist (382-394) but marked dead by emulator—likely false positiv |
| `gratitude-journal` | wellness | WARN | WORKS | STANDALONE | 0.92 | haiku | Flags are false positives: scroll/click only active when viewing entry history;  |
| `habit-snap` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Fully standalone; emulator shows home+snap screens working; all inputs fire corr |
| `haiku-duel` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | Complete game loop works end-to-end; longPressEnd is intentionally no-op (stopRe |
| `harmonic-chord-finder` | audio | OK | WORKS | STANDALONE | 0.96 | haiku | Fully standalone; all inputs verified working in emulator (sideClick→chord cycle |
| `hash-collision-risk` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Fully standalone; STT uses speech-to-text bridge (mock in emu) but scroll/longPr |
| `hat-size-lookup` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | Dead inputs flagged by emulator (scrollUp/scrollDown) but are actually intended  |
| `haunted-journal` | fun | OK | WORKS | STANDALONE | 0.82 | haiku | Contrast fixable via CSS. Core logic sound. LLM quality caveats noted but logic  |
| `health-breathing-lock` | wellness | OK | WORKS | STANDALONE | 0.9 | sonnet | Clean standalone breathing guide; all 4 inputs wired correctly; canvas animation |
| `heartbeat-art` | audio | OK | WORKS | STANDALONE | 0.88 | sonnet | infra=NEEDS_GATEWAY is a static-analysis false positive; no backend client metho |
| `heat-index-calc` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | Heat index formula verified correct; STT parser robust (regex match /\d+\.?\d*/  |
| `height-reach-calc` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Reach multiplier (1.02) is simplistic assumption but deterministic. Percentile t |
| `hex-color-harmony` | creative | OK | WORKS | STANDALONE | 0.95 | haiku | Core color harmony logic is sound; scrollUp/scrollDown navigate digit index (339 |
| `hobby-knot-tying` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Step cycling and knot selection both functional; quiz feature unimplemented but  |
| `hop-kart` | creative | OK | WORKS | STANDALONE | 0.93 | sonnet | Complete kart racer with working game loop, AI, boost pads, collision, 3-lap tim |
| `hot-potato-timer` | fun | OK | WORKS | STANDALONE | 0.97 | sonnet | Clean standalone game loop; no AI/infra dependencies; both screens render and tr |
| `hot-take-machine` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | sideClick is intentionally mapped to show history, not generate take; PTT/longPr |
| `hrv-tapper` | fun | OK | WORKS | STANDALONE | 0.92 | sonnet | Core tap-to-HRV loop is correct and fully standalone; only issue is low-contrast |
| `humidex-calculator` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | All inputs functional. Math is correct. Two-screen design works: home sets humid |
| `hydro-nudge` | fun | WARN | WORKS | STANDALONE | 0.95 | sonnet | All dead inputs are false positives: longPressEnd is a guard reset (no visible s |
| `icebreaker-cannon-r1` | games | WARN | WORKS | STANDALONE | 0.9 | sonnet | Solid LLM icebreaker generator; all screens reachable; devicemotion false-positi |
| `image-compression-math` | learning | OK | WORKS | STANDALONE | 0.96 | haiku | Two-screen design clean. STT handler robust with fallback message. Scroll works  |
| `improv-prompt-r1` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Fully deterministic flow; emulator confirms all 5 screens render and inputs fire |
| `inception-bwaaah` | fun | OK | WORKS | STANDALONE | 0.97 | haiku | Simple, pure function app; no persistence or LLM. Audio/visual logic correct. |
| `infinite-runner-r1` | games | OK | WORKS | STANDALONE | 0.88 | sonnet | Core runner loop works end-to-end; start/game/game-over flow intact; controls co |
| `insult-shakespeare` | vision | OK | WORKS | STANDALONE | 0.96 | haiku | Well-structured multi-screen flow with STT→LLM→history loop. No logic defects. |
| `interdimensional-menu` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Complex multi-step flow: menu generation→JSON parse→dish selection→experience. L |
| `interval-trainer` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | All timer logic, phase cycling, canvas rendering, and screen transitions are cor |
| `interview-pilot` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | Comprehensive interview coaching app with full fallback content on every LLM cal |
| `investment-timeline` | finance | OK | WORKS | STANDALONE | 0.95 | haiku | Clean calculator with correct financial logic; STT-driven input is functional in |
| `isbn-check-digit` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Textbook validator; correct ISBN check-digit math; STT fallback is robust |
| `iso-film-speed` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Pure reference; no computation, no AI; scroll navigation works cleanly |
| `iss-tracker` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | Robust external API fetch with error handling; dead-input flags are false positi |
| `jet-lag-optimizer` | fun | OK | WORKS | STANDALONE | 0.85 | haiku | Core flow works; LLM gate requires gateway runtime; no UI defects; data persiste |
| `jet-lag-timer` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Solid time-calculation app with proper state management and speak feedback. Two- |
| `jewelry-metal-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Metal calculator works correctly with proper unit conversion (mm³→cm³) and densi |
| `knit-calculator` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | Solid knitting calculator with correct math (cast-on, rows) and multi-modal inpu |
| `knot-guide` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | App correctly implements 3-screen flow (home→capture→result) with proper LLM int |
| `knot-quick-ref` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Static reference app works correctly; 2 knots in database is minimal but logic i |
| `knowledge-map` | outdoor | WARN | WORKS | STANDALONE | 0.82 | sonnet | sideClick dead-input is a false positive — handler only fires when sessionActive |
| `label-lens` | vision | OK | WORKS | STANDALONE | 0.94 | haiku | 3-screen flow (home→capture→result) with comprehensive LLM integration; safety n |
| `landmark-id` | vision | OK | WORKS | STANDALONE | 0.93 | haiku | 4-screen flow (home→capture→result→history) with proper persistent storage integ |
| `lang-spark` | learning | WARN | WORKS | STANDALONE | 0.93 | sonnet | longPressEnd only fires on session screen while listening — false positive; fall |
| `language-immersion` | learning | WARN | WORKS | STANDALONE | 0.9 | haiku | sideClick flagged dead but is intentional: app expects longPressStart to enter l |
| `language-phrase-book` | learning | WARN | WORKS | STANDALONE | 0.95 | haiku | scrollUp flagged dead on home screen; intentional (phrase list only shown on phr |
| `latency-converter` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | All controls responsive. Conversion formulas correct. Emulator grade OK (all inp |
| `latitude-longitude-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Conversion math verified (floor for degrees, fractional remainder for minutes/se |
| `layer-height-calc` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | Calculation formulas correct (nozzle division by quality factor, impact derived  |
| `lead-scorer` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | App correctly implements multi-screen state machine with LLM call, STT input, st |
| `leap-year-checker` | vision | WARN | WORKS | STANDALONE | 0.98 | haiku | Scroll inputs flagged dead by emulator are INTENTIONAL falsepos: they only respo |
| `leather-care-timer` | vision | OK | WORKS | STANDALONE | 0.98 | haiku | Simple reference lookup app. All inputs work as intended. Scroll cycles through  |
| `led-memory` | games | WARN | WORKS | STANDALONE | 0.92 | sonnet | Scroll/PTT dead-input flags are false positives — inputs guard on phase/screen s |
| `led-resistor` | fun | OK | WORKS | STANDALONE | 0.97 | haiku | Correct electronic engineering calculator. E12 nearest-match algorithm is sound. |
| `lego-library` | vision | WARN | WORKS | STANDALONE | 0.88 | sonnet | scrollUp flagged dead is a false positive — handler at index.html:935 routes hom |
| `letter-frequency-analyzer` | fun | WARN | WORKS | STANDALONE | 0.88 | sonnet | Core frequency analysis and bar chart logic are correct; canvas resolution misma |
| `light-speed-calc` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | Physics calculations verified correct; dead input flags are false positives. App |
| `lighting-lumen-guide` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Straightforward static reference tool. Fully functional. |
| `loan-calculator` | finance | OK | WORKS | STANDALONE | 0.92 | haiku | Core calculator logic verified correct. Depends on real STT for principal input  |
| `local-cryptid-finder` | fun | OK | WORKS | STANDALONE | 0.88 | haiku | Core flow and persistence work correctly. LLM quality cannot be verified in emul |
| `logo-voice` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Core flow works; STT→generation→results display all functional. Real image gen r |
| `lore-master` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Multi-screen flow complete; state management (lores array, currentIndex, history |
| `lunar-lander-r1` | games | OK | WORKS | STANDALONE | 0.82 | opus | Complete, correct standalone physics game; only a cosmetic game-over label quirk |
| `macrame-cord-estimate` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Math calculation deterministic and correct; all UI state transitions and persist |
| `macro-split-builder` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Macro calculation formulas correct; storage, state management, and scroll cycle  |
| `magic-8ball-deluxe` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | Full STT→LLM→canvas answer flow is correctly implemented; devicemotion dead-inpu |
| `main-character-mode` | learning | OK | WORKS | STANDALONE | 0.95 | haiku | 6-screen multi-step flow works correctly with proper state management and event  |
| `mantra-flow` | wellness | WARN | WORKS | STANDALONE | 0.92 | sonnet | longPressEnd wired as intentional no-op (line 1511); scrollDown correctly handle |
| `math-lens` | learning | OK | WORKS | STANDALONE | 0.92 | haiku | 4-screen flow with camera integration, LLM vision, and persistent history storag |
| `math-visualizer` | learning | OK | WORKS | STANDALONE | 0.92 | sonnet | All 6 viz modes render correctly with proper math; scroll cycling works; contras |
| `meal-planner` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | 6-screen multi-step STT+LLM flow with proper state transitions and persistent st |
| `medication-guard` | health | WARN | WORKS | STANDALONE | 0.83 | opus | Fully deterministic scheduler/reminder/adherence engine works; LLM/STT only affe |
| `memory-weaver` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | Solid implementation; all four flagged dead inputs are false positives (sideClic |
| `mental-math-flash` | wellness | OK | WORKS | STANDALONE | 0.95 | haiku | Solid math drill app with proper problem generation, answer validation, and mult |
| `mental-math-master` | wellness | WARN | WORKS | STANDALONE | 0.92 | sonnet | post-await-fix re-grade: IIFE wrapper at L33 makes all awaits inside async endSe |
| `menu-decoder` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | Flagged scroll controls as dead only in results/filters screens where they are i |
| `metric-imperial-matrix` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Clean unit converter with correct conversion math. All 6 unit types properly def |
| `minesweep-r1` | games | WARN | WORKS | STANDALONE | 0.92 | sonnet | pointerdown/pointerup dead-input flags are false positives — touch handlers are  |
| `miniature-scale-conv` | audio | OK | WORKS | STANDALONE | 0.95 | haiku | Clean, working scale converter with proper state management and math |
| `mood-lamp` | wellness | WARN | WORKS | STANDALONE | 0.88 | haiku | Core lamp cycling works; dead inputs are false positives (listeners present). Co |
| `mood-map` | wellness | WARN | WORKS | STANDALONE | 0.92 | sonnet | Dead inputs are all false positives: scrollUp/Down navigate to TIMELINE from HOM |
| `moon-phase` | outdoor | WARN | WORKS | STANDALONE | 0.9 | sonnet | Core moon-phase math and canvas rendering are correct; infra_status overridden t |
| `morse-code-trainer` | audio | OK | WORKS | STANDALONE | 0.92 | haiku | Core trainer loop fully functional; relies on STT for guess verification (device |
| `morse-encoder-decoder` | audio | OK | WORKS | STANDALONE | 0.9 | haiku | Encoding/decoding logic is solid. Duplicate event listener adds one unnecessary  |
| `mosaic-tile-counter` | fun | OK | WORKS | STANDALONE | 0.88 | haiku | Math is correct; STT-based input has expected edge cases but app handles mispars |
| `mountain-elevation-ref` | outdoor | WARN | WORKS | STANDALONE | 0.95 | haiku | Scroll inputs are flagged dead because they only work on the peak-list screen (n |
| `move-snap` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | Solid movement reminder app; all inputs correctly wired through SDK; dead-input  |
| `music-bass-rhythm` | audio | OK | WORKS | STANDALONE | 0.92 | haiku | Timing-based scoring logic is correct. Game loop functional: startRound → speak  |
| `music-drum-beat-maker` | audio | WARN | WORKS | STANDALONE | 0.92 | haiku | sideClick flagged dead is false positive: app is touch-based (pads via pointerdo |
| `music-key-finder` | audio | OK | WORKS | STANDALONE | 0.95 | haiku | Core key/mode selection and display logic is correct; STT-based detection is moc |
| `music-name-that-note` | audio | OK | WORKS | STANDALONE | 0.95 | haiku | Note generation, frequency calculation (lines 303-320), and scoring logic all co |
| `mystery-manor` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | Solid single-screen text adventure; scrollUp/scrollDown dead-input flags are fal |
| `myth-buster` | fun | WARN | WORKS | STANDALONE | 0.93 | sonnet | All 8 screens implemented and wired; scroll/longPressEnd flagged dead are false  |
| `n-back` | fun | WARN | WORKS | STANDALONE | 0.93 | sonnet | post-await-fix re-grade — emu bundle FATAL/boots:false is stale; endSession() is |
| `nap-permission-slip` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Core multi-screen flow complete; LLM mocked in emulator. |
| `nato-phonetic` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Deterministic drill logic verified; score tracking works. |
| `never-have-i` | fun | WARN | WORKS | STANDALONE | 0.93 | haiku | scrollUp flagged dead is false positive (only active in game screen, works when  |
| `news-brief-r1` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Live API call confirmed working; graceful error to offline screen (line 336-337) |
| `noir-detective` | vision | WARN | WORKS | STANDALONE | 0.88 | haiku | scrollUp/scrollDown false positives (text scroll works as intended). Contrast fi |
| `nozzle-size-impact` | learning | OK | WORKS | STANDALONE | 0.94 | haiku | Deterministic lookup table verified; all calculations correct. Scroll clamping a |
| `npc-dialogue-box` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | longPressEnd is real dead input; app shows error screen on failure and recovers  |
| `npc-life-sim` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | sideClick flagged dead is false positive; app only responds to sideClick on dial |
| `number-span` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | All inputs working as intended. LLM digit normalization fallback (lines 447-462) |
| `ocean-depth-chart` | creative | WARN | WORKS | STANDALONE | 0.96 | haiku | sideClick is false positive; app only listens to sideClick on home screen (line  |
| `ohms-law` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | All 4 inputs confirmed working. Ohm's Law calculations are mathematically correc |
| `one-switch-typer` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Single-input text entry via scroll+PTT works correctly. All input handlers fire  |
| `open-library` | vision | WARN | WORKS | STANDALONE | 0.85 | haiku | Dead inputs are false positives—app works entirely via STT, scroll only needed a |
| `outfit-check` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | Core loop: capture→send to LLM with JSON prompt→parse result→display scores and  |
| `outfit-rater` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Full capture→rate→persist→browse flow verified. Score clamped 1-10 at line 451.  |
| `overconfidence-coach-r1` | fun | OK | WORKS | STANDALONE | 0.88 | haiku | STT→LLM→storage→display pipeline correct. Regex parsing [ANALYST]/[HYPE] blocks  |
| `pace-calculator` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | Math formulas correct (distance=time/pace, time=distance*pace, pace=time/distanc |
| `pace-runner` | games | WARN | WORKS | STANDALONE | 0.92 | sonnet | Full 4-screen flow (setup→run→cooldown→postrun) is correctly implemented with wo |
| `paint-area` | health | OK | WORKS | STANDALONE | 0.95 | haiku | Fully functional calculator; inputs trigger correctly; no dependencies; clean ma |
| `paint-mix-converter` | health | OK | WORKS | STANDALONE | 0.88 | haiku | All inputs fire; color conversion math correct; pigment mix calculation determin |
| `pangram-builder` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Game loop sound; pangram detection correct (Set.size===26); word list complete ( |
| `pantry-keeper` | fun | WARN | WORKS | STANDALONE | 0.88 | sonnet | Complete pantry tracker with camera scan, LLM identification, expiry warnings, b |
| `paper-size-calculator` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Simple, deterministic reference app. All core logic is purely DOM/state manipula |
| `park-timer` | vision | OK | WORKS | STANDALONE | 0.9 | haiku | Pure timer math and DOM state management. STT parsing is deterministic (regex-ba |
| `participation-trophy` | creative | OK | WORKS | STANDALONE | 0.88 | haiku | Core flow (STT→LLM→parse→store→display→history) is implemented correctly with pr |
| `passive-aggressive-ai` | learning | OK | WORKS | STANDALONE | 0.87 | haiku | Slider logic, intensity parameter passing to LLM, response parsing, and history  |
| `passport-validity-check` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | Pure date math and DOM state management. Validity logic correctly implements the |
| `password-gen` | games | WARN | WORKS | STANDALONE | 0.92 | sonnet | Password generation is purely client-side crypto; all four flagged dead inputs a |
| `peak-log` | fun | WARN | WORKS | STANDALONE | 0.88 | haiku | sideClick flagged dead because geolocation.watchPosition() callbacks don't fire  |
| `percent-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Core calculation logic correct and all inputs wired. Voice parsing uses regex /\ |
| `periodic-pricing` | learning | WARN | WORKS | STANDALONE | 0.95 | haiku | scrollUp flagged dead because at index 0 (first metal = Gold), scrollUp uses Mat |
| `pet-butterfly-garden` | vision | WARN | WORKS | STANDALONE | 0.9 | haiku | Excellent standalone design. Butterfly emoji dedup (line 227-231 emojiMap all 🦋 |
| `pet-rock-evolve` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Cleanest app in batch. Perfect input binding, visual state updates, stage progre |
| `pet-weight-calc` | health | OK | WORKS | STANDALONE | 0.88 | haiku | Excellent health/utility app. Portion formula verified (5kg @ 2.5% = 125g/day, e |
| `phonetic-alphabet` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | Dead sideClick is false positive (home->phonetic transition works in device). Fu |
| `photo-haiku` | creative | OK | WORKS | STANDALONE | 0.88 | haiku | Core logic is complete and correct. No infra required. Four-screen flow works en |
| `photo-print-scale` | audio | OK | WORKS | STANDALONE | 0.82 | haiku | Core calculation works. Standalone with storage fallback. STT robustness is the  |
| `physics-calc` | learning | WARN | WORKS | STANDALONE | 0.85 | haiku | Core physics solver logic verified; sideClick flagged as dead is false positive  |
| `pill-id` | health | OK | WORKS | STANDALONE | 0.92 | haiku | Multi-screen navigation and data flow fully verified. History persistence, safet |
| `pitch-deck-outliner` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | Complete multi-screen flow verified: home→listening→generating→outline. History  |
| `pitch-perfect` | audio | OK | WORKS | STANDALONE | 0.92 | sonnet | infra_status overridden to STANDALONE - bundle flagged NEEDS_GATEWAY due to r1-b |
| `pixel-pet` | creative | WARN | WORKS | STANDALONE | 0.95 | sonnet | Full Tamagotchi loop is deterministic and self-contained; LLM calls are enhancem |
| `planet-finder-r1` | fun | WARN | WORKS | STANDALONE | 0.88 | haiku | scrollUp/scrollDown flagged dead are false positives—correctly implemented at li |
| `plank-timer` | fun | WARN | WORKS | STANDALONE | 0.97 | sonnet | Scroll dead-input flags are false positives — handlers are correctly gated to se |
| `plant-calendar` | outdoor | WARN | WORKS | STANDALONE | 0.95 | haiku | sideClick is dead on home screen by design; intended only for calendar screen na |
| `plant-hardiness-zone` | outdoor | OK | WORKS | STANDALONE | 0.95 | haiku | Simple reference app; no scroll handlers for list navigation but data is there;  |
| `plant-id-pro` | outdoor | WARN | WORKS | STANDALONE | 0.9 | haiku | Scroll flags are false positives: scrollUp/scrollDown are noted as handled nativ |
| `plant-light-guide` | outdoor | WARN | WORKS | STANDALONE | 0.9 | haiku | Scroll handlers exist and work correctly (322-336); flags are likely false posit |
| `plot-twist-generator` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Multi-screen flow complete with storage persistence; all event handlers wired co |
| `plug-guide` | fun | WARN | WORKS | STANDALONE | 0.98 | haiku | Emulator flagged sideClick as dead due to timing or event-listener registration  |
| `pocket-debater` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | Complete, well-structured debate app; all 7 screens reachable; dead inputs are f |
| `pocket-shrink` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | Full CBT toolset works; scroll/longPressEnd flagged dead are intentional design  |
| `poker-hand-ranker` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Clean two-screen poker hand evaluation. Scroll logic works as intended; sideClic |
| `polymer-clay-scale` | audio | OK | WORKS | STANDALONE | 0.85 | haiku | Core logic works. STT→regex→lookup pattern sound. Limitation: only 3 hardcoded c |
| `pomodoro-r1` | tools | WARN | WORKS | STANDALONE | 0.95 | opus | Fully deterministic Pomodoro timer; all 4 inputs genuinely wired (harness false- |
| `posture-alarm` | health | WARN | WORKS | STANDALONE | 0.92 | sonnet | devicemotion flagged dead is a false positive — listener is gated behind creatio |
| `posture-coach` | health | OK | WORKS | STANDALONE | 0.88 | haiku | Posture-check logic sound. Low contrast on gray text: increase FG brightness or  |
| `posture-guard` | health | WARN | WORKS | STANDALONE | 0.9 | sonnet | longPressEnd is intentionally a no-op (line 1038 comment); scrollUp/scrollDown a |
| `price-per-unit` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | Scroll deadInputs are false positives: handlers guard on S.items.length >= 2 (li |
| `print-bed-adhesion` | fun | OK | WORKS | STANDALONE | 0.99 | haiku | Simple deterministic picker with hard-coded prep chart. No backend needed. |
| `priority-matrix` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Logic is deterministic; STT unverifiable in emulator but task assignment logic i |
| `procrastination-coach` | vision | OK | WORKS | STANDALONE | 0.85 | haiku | Core logic (STT→LLM→store→display) is sound; response quality is runtime-only. |
| `product-mockup` | fun | OK | WORKS | STANDALONE | 0.88 | haiku | State machine works: home→product (capture)→context (STT)→result. Mock delay sim |
| `production-budget-item` | finance | OK | WORKS | STANDALONE | 0.9 | haiku | Math logic is correct; STT parsing is heuristic-based but deterministic given tr |
| `proposal-drafter` | fun | OK | WORKS | STANDALONE | 0.85 | haiku | Core logic (STT→LLM→parse→display) is sound; output quality is runtime-only. |
| `pushup-counter` | fun | OK | WORKS | STANDALONE | 0.88 | sonnet | Solid standalone accelerometer counter; 3-screen flow complete; minor lastTs dec |
| `qr-studio` | vision | OK | WORKS | STANDALONE | 0.95 | haiku | Complete multi-screen app with working state machine, storage persistence, and a |
| `quantum-dice` | games | WARN | WORKS | STANDALONE | 0.93 | sonnet | longPressEnd only sets a state flag (no visible DOM change — false positive); de |
| `quick-math` | learning | OK | WORKS | STANDALONE | 0.97 | sonnet | Fully self-contained math trainer; LLM used only as optional evaluator fallback  |
| `r1-detective` | vision | WARN | WORKS | STANDALONE | 0.92 | sonnet | sideClick dead-input is a false positive — single-tap triggers async LLM call th |
| `r1-legend` | fun | OK | WORKS | STANDALONE | 0.95 | sonnet | Full Zelda-lite loop verified: world map, dungeon rooms, 4 weapons, mini-boss, 3 |
| `rain-machine` | fun | OK | WORKS | STANDALONE | 0.93 | sonnet | Clean standalone ambient-rain toy; all inputs wired; canvas animation and audio  |
| `random-persona-generator` | fun | OK | WORKS | STANDALONE | 0.9 | haiku | Solid multi-screen state machine with LLM integration, error boundary (showError |
| `ratio-simplifier` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Pure math logic, no backend dependency. GCD algorithm correct. All inputs routed |
| `reaction-race` | learning | OK | WORKS | STANDALONE | 0.95 | haiku | Complete game loop with proper state machine, sequence validation, and progressi |
| `reading-timer` | learning | OK | WORKS | STANDALONE | 0.95 | haiku | Core logic correct: captures word count via STT, multiplies by WPM, displays res |
| `receipt-keeper` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | Scroll dead-positives are intentional: primary navigation is sideClick in home/r |
| `receipt-scanner` | vision | WARN | WORKS | STANDALONE | 0.93 | haiku | Scroll inputs flagged dead but intentional: primary nav is sideClick. JSON parsi |
| `recipe-random` | fun | WARN | WORKS | STANDALONE | 0.88 | haiku | API call works; step navigation verified. Contrast-only defect. Dead-input flags |
| `recipe-scaler` | audio | OK | WORKS | STANDALONE | 0.94 | haiku | Robust multi-screen flow: home→listening→scaling→recipe or history. STT→LLM→disp |
| `reflex-tap` | fun | OK | WORKS | STANDALONE | 0.93 | sonnet | Clean rhythm game; tap window centered at beat midpoint is intentional design; n |
| `regex-builder` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Regex generation logic is correct; LLM response quality is device-only caveat |
| `rep-counter` | fun | WARN | WORKS | STANDALONE | 0.85 | haiku | Core rep detection logic is correct; devicemotion dead input is expected (accele |
| `repair-vision` | vision | OK | WORKS | STANDALONE | 0.9 | haiku | App logic and UI flow are correct; LLM vision analysis quality is device-only ca |
| `resin-mixing-guide` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Resin ratio lookup is correct; scroll volume adjustment works as expected |
| `resistor-decoder` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Solid color-coding calculator; no device dependencies. |
| `retroactive-resolution-tracker` | learning | OK | WORKS | STANDALONE | 0.92 | haiku | LLM bridge called correctly; emulator mocks all AI output. Device-only QA needed |
| `retroactive-story-generator` | games | OK | WORKS | STANDALONE | 0.92 | sonnet | Clean 6-screen STT→LLM→storage flow; all controls correctly wired; no logic defe |
| `rhythm-battle` | games | WARN | WORKS | STANDALONE | 0.97 | sonnet | scrollUp/scrollDown flagged dead by harness are false positives: scrollUp clamps |
| `rhythm-pattern-master` | audio | OK | WORKS | STANDALONE | 0.96 | haiku | Clean game loop with no device or infrastructure dependencies. |
| `rice-ratio` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Solid cooking calculator with correct ratios; no backend calls. |
| `riddle-master-r1` | learning | OK | WORKS | STANDALONE | 0.95 | haiku | Complete riddle game loop with proper fallback strategy and state management. LL |
| `rim-shot` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Simple pure synthesizer; logic is correct. Audio fidelity is device-only. |
| `ring-size-converter` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Reference data app with correct lookup logic and state management. All inputs wi |
| `rizz-rater` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Complete multi-screen rating system with history persistence. LLM response parsi |
| `rock-id` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | scrollUp flagged dead is intentional—only scrollUp on home screen triggers brows |
| `rock-pet` | fun | OK | WORKS | STANDALONE | 0.88 | sonnet | Solid pet-rock tamagotchi; all screens reachable, canvas animates, wisdom loop c |
| `roman-numeral` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | All inputs wired correctly. Roman numeral conversion algorithm is mathematically |
| `sacred-number` | fun | OK | WORKS | STANDALONE | 0.82 | sonnet | Core numerology math is correct and standalone; daily number works at init; LLM  |
| `sad-trombone` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | sideClick flagged dead is false positive. window.addEventListener('sideClick') a |
| `safe-companion` | fun | OK | WORKS | STANDALONE | 0.86 | opus | Self-contained walking-safety check-in loop with correct emergency-escalation ti |
| `safe-cracker` | fun | OK | WORKS | STANDALONE | 0.93 | sonnet | Fully working standalone safe-cracking game with correct dial mechanics, proximi |
| `scale-trainer` | audio | WARN | WORKS | STANDALONE | 0.88 | haiku | sideClick and longPressEnd false positives. sideClick wired at line 113, longPre |
| `schema-to-type` | learning | OK | WORKS | STANDALONE | 0.95 | haiku | LLM-dependent app with correct generation, storage, and retrieval logic. STT and |
| `scientific-notation-converter` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Pure math calculator; no LLM/STT/camera. Correct numerical conversion logic and  |
| `scream-rater` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | Flagged longPressEnd as dead but it is intentionally only active during screamin |
| `screen-ppi-calculator` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Pure math calculator for display PPI. Correct Pythagorean distance + classificat |
| `secure-note` | audio | WARN | WORKS | STANDALONE | 0.92 | sonnet | All three flagged dead inputs are false positives — they fire correctly in their |
| `seed-spacing` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Two-screen home→spacing flow works; core calculator displays correct spacing val |
| `seismograph` | fun | OK | WORKS | STANDALONE | 0.92 | sonnet | NEEDS_GATEWAY flag is a static-analysis false positive from shared script import |
| `sentient-fridge` | fun | OK | WORKS | STANDALONE | 0.92 | sonnet | Solid standalone LLM-gag app; full STT→LLM→canvas→history loop correctly impleme |
| `serendipity` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | longPressEnd dead-input is a false positive — it only resets a guard flag (state |
| `serial-keeper` | fun | WARN | WORKS | STANDALONE | 0.88 | sonnet | Full scan→analyze→save→browse pipeline correctly implemented; scroll dead inputs |
| `serve-scaler` | audio | OK | WORKS | STANDALONE | 0.95 | haiku | Three-step STT flow (amount→servings→new-servings) correctly calculates and disp |
| `sewing-seam-allowance` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Simple reference lookup with modular array cycling; no STT dependency; sideClick |
| `shadow-box` | fun | WARN | WORKS | STANDALONE | 0.95 | sonnet | longPressEnd only acts when _padRoundListening flag is set and mode is still men |
| `shake-dice` | games | WARN | WORKS | STANDALONE | 0.92 | sonnet | Core dice logic is correct and fully standalone; NEEDS_GATEWAY flag is a false p |
| `shake-shake` | fun | WARN | WORKS | STANDALONE | 0.93 | sonnet | Full game loop works; sideClick/scrollDown dead-input flags are emulator false p |
| `shoe-lace-length` | fun | OK | WORKS | STANDALONE | 0.96 | haiku | Math formula is correct; STT parses numeric input; scroll adjusts eyelets count  |
| `shutter-speed-blur` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Core math function works; PTT input depends on mock STT in emulator. Sound logic |
| `sign-translator` | fun | WARN | WORKS | STANDALONE | 0.88 | haiku | Scroll dead input is false positive: scroll handlers at lines 557-565 deliberate |
| `signal-tap` | fun | OK | WORKS | STANDALONE | 0.92 | sonnet | sideClick flagged dead is a false positive — R1.onPTT translates hardware PTT in |
| `skill-issue-detector` | vision | WARN | WORKS | STANDALONE | 0.85 | haiku | Dead-input sideClick is false positive: line 572-581 addEventListener routes sid |
| `sleep-door` | wellness | WARN | WORKS | STANDALONE | 0.92 | sonnet | longPressEnd handler is intentionally empty (comment at line 1568); all screen t |
| `sleep-mixer` | wellness | WARN | WORKS | STANDALONE | 0.88 | sonnet | All screen-conditional controls are correctly gated; emulator dead-input flags a |
| `sleep-tracker` | wellness | WARN | WORKS | STANDALONE | 0.9 | haiku | Core logic is rock-solid: bedtime→wake toggle correctly computes duration and pe |
| `slime-pet` | fun | OK | WORKS | STANDALONE | 0.92 | sonnet | Solid tamagotchi loop; all core interactions wired and functional; horizontal wa |
| `slingshot-r1` | fun | OK | WORKS | STANDALONE | 0.97 | sonnet | Complete, well-implemented slingshot game with physics, level progression, and a |
| `slow-mo-frame-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Core calculation logic is correct and all inputs wire properly. App delivers ful |
| `sneaker-rack` | fun | WARN | WORKS | STANDALONE | 0.88 | sonnet | Full 5-screen sneaker collection tracker; scrollUp correctly wired (false-positi |
| `soap-lye-calculator` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Calculator logic is sound; all state management and screen transitions work. Des |
| `sober-tracker` | fun | WARN | WORKS | STANDALONE | 0.88 | haiku | Core tracking and motivational messaging loop fully functional. Recovery support |
| `social-coach` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | scroll flagged dead by harness is a false positive — scroll is wired for all 5 a |
| `socratic-tutor` | learning | WARN | WORKS | STANDALONE | 0.88 | haiku | Full dialogue loop implemented with LLM integration, persistence, and screen sta |
| `sop-builder` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Fully functional SOP workflow: STT→LLM→parse→display→persist. All screens reacha |
| `sound-pressure-level` | audio | WARN | WORKS | STANDALONE | 0.95 | haiku | Simple reference app with correct navigation and display logic. No missing featu |
| `soundscape-explore` | audio | OK | WORKS | STANDALONE | 0.82 | sonnet | Self-contained canvas game with correct PTT->STT->score loop; infra flag is a fa |
| `soundscape-r1` | audio | OK | WORKS | STANDALONE | 0.92 | haiku | Functional Web Audio mixer with correct pointer event binding, gain control, and |
| `space-facts` | learning | WARN | WORKS | STANDALONE | 0.92 | haiku | Core logic solid; scroll inputs flagged dead because no topic change detected on |
| `space-odyssey-r1` | fun | WARN | WORKS | STANDALONE | 0.94 | haiku | Complex game loop works. STT mocked in emu; real device gets CreationVoiceHandle |
| `spatial-navigator` | outdoor | WARN | WORKS | STANDALONE | 0.92 | sonnet | post-await-fix re-grade: stale emu FATAL grade ignored per instructions. The cra |
| `speak-math` | learning | WARN | WORKS | STANDALONE | 0.91 | haiku | sideClick flagged dead but actually works: toggles listening in play screen (lin |
| `speech-coach` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | Fully self-contained: deterministic local analysis for all metrics, local report |
| `spice-rack-matcher` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Pure offline spice browser. All inputs wired correctly. Clean, no defects detect |
| `spin-picker` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | Spin mechanism sound. Storage persistence working. Scroll flags likely noise fro |
| `split-check` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Core calculator logic flawless. No dead inputs flagged. Storage and persistence  |
| `spotify-visualizer` | fun | OK | WORKS | STANDALONE | 0.88 | sonnet | Idle animation works standalone; full visualizer requires Spotify plugin message |
| `sql-drafter` | fun | OK | WORKS | STANDALONE | 0.88 | haiku | Deterministic flow tested. LLM mocking in emu prevents verification of query qua |
| `stamp-album` | fun | WARN | WORKS | STANDALONE | 0.9 | sonnet | scrollUp correctly navigates home→browse and browse/stats→home; flagged dead is  |
| `steady-mode` | fun | WARN | WORKS | STANDALONE | 0.92 | sonnet | Well-structured accessibility tuner; all core paths correct; devicemotion dead i |
| `stop-motion-sequence` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Two-screen UI (home/settings) responsive to sideClick and scroll inputs; all cal |
| `story-oracle` | games | WARN | WORKS | STANDALONE | 0.92 | sonnet | sideClick/scrollUp flagged dead due to 400ms double-tap timer and pre-boot genre |
| `story-spark-r1` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | scrollDown/scrollUp correctly gated on chapters.length; flagged dead by emulator |
| `stretch-flow` | health | OK | WORKS | STANDALONE | 0.97 | haiku | Three-screen flow (home/stretching/done) fully functional; stretch timer logic i |
| `string-tuner` | audio | WARN | WORKS | STANDALONE | 0.9 | sonnet | Dead longPressEnd/scrollUp/scrollDown are false positives: they only act when S. |
| `style-transfer` | creative | OK | WORKS | STANDALONE | 0.94 | haiku | Five-screen flow (home/photo/style/generating/result) correctly wired; all scree |
| `suitcase-dimension-check` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Excellent standalone compliance calculator; no infrastructure needed; all inputs |
| `superhero-origin` | fun | OK | WORKS | STANDALONE | 0.88 | haiku | Excellent multi-screen flow; all transitions, storage, and LLM wiring correct; n |
| `superpower-assigner` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Multi-screen flow working correctly; storage persistence and error handling in p |
| `survival-kit` | health | WARN | WORKS | STANDALONE | 0.82 | opus | Fully offline survival DB + correct screen routing/SOS/conditions; LLM is option |
| `tally-counter` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Simple deterministic logic; all inputs mapped and functional; storage persistenc |
| `tap-tempo` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | Reported dead inputs are false positives (sideClick is used at line 380, longPre |
| `tap-tempo-r1` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Simpler variant of tap-tempo. Core BPM calculation from tap intervals works; fin |
| `tax-total` | finance | OK | WORKS | STANDALONE | 0.94 | haiku | Tax calculation logic correct; STT parsing extracts first numeric match from tra |
| `tdee-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Fully functional calculator with correct math and proper input handling via STT  |
| `team-shuffle` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | Scroll flagged dead on result screen but only used on config screen; this is cor |
| `temperature-converter` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | All temperature conversions mathematically correct. Scroll and STT inputs wired  |
| `terms` | uncategorized | OK | WORKS | STANDALONE | 0.98 | haiku | Not a Creation app but a static web document. Serves its purpose as Terms page c |
| `tetris-r1` | games | OK | WORKS | STANDALONE | 0.88 | opus | Fully playable Tetris with correct mechanics/scoring/persistence; only cosmetic  |
| `text-extractor-pro` | learning | WARN | WORKS | STANDALONE | 0.88 | haiku | Scroll dead input is false positive—only used for content scrolling on result/hi |
| `text-quest-r1` | games | WARN | WORKS | STANDALONE | 0.88 | sonnet | Scroll dead-input flags are false positives: scroll only no-ops before first LLM |
| `theremin-r1` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Contrast ratios 3.66 on labels and 2.96 on hint are borderline but readable; ful |
| `this-day-history` | games | WARN | WORKS | STANDALONE | 0.9 | sonnet | History loads from public muffinlabs API (not personal gateway); bundle infra=NE |
| `tide-clock` | fun | WARN | WORKS | STANDALONE | 0.85 | haiku | Core fetch and display logic sound; dead inputs likely due to document event lis |
| `tile-counter` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Fully functional calculator with correct math and responsive UI |
| `tilt-dodge` | games | OK | WORKS | STANDALONE | 0.92 | sonnet | Complete, self-contained tilt-dodge game; all screens, game loop, shield, scorin |
| `tilt-maze` | games | WARN | WORKS | STANDALONE | 0.9 | opus | Complete, correctly-wired tilt maze; accel drives real physics/collision/win log |
| `tilt-pour` | fun | OK | WORKS | STANDALONE | 0.95 | sonnet | Complete tilt-pour game with correct physics, scoring, 5-round progression, and  |
| `time-traveler-r1` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Core logic sound; device testing will validate LLM/STT integration. |
| `time-zone-grid` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Straightforward time-offset calculator; no backend calls. Fully testable in emul |
| `times-table` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | Quiz loop logic is solid. STT parsing covers word/digit forms. Fully functional  |
| `tiny-violin` | fun | OK | WORKS | STANDALONE | 0.88 | sonnet | Core gag works correctly end-to-end; only defect is blue-on-blue text in remark  |
| `tip-calculator-advanced` | finance | OK | WORKS | STANDALONE | 0.95 | haiku | All core logic validated: tip calculation, screen nav, STT parsing, persistence. |
| `tip-jar` | vision | OK | WORKS | STANDALONE | 0.9 | haiku | Functional tip jar with graceful degradation. Requires config before real-world  |
| `tire-check` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Complete tire logging app with proper status classification, navigation, and per |
| `tire-pressure-calc` | fun | OK | WORKS | STANDALONE | 0.98 | haiku | Simple, correct reference app. No external dependencies or complex logic. |
| `tire-tread-depth` | learning | OK | WORKS | STANDALONE | 0.96 | haiku | Correct tread depth checker with visual status indicator and persistence. |
| `todo-speech-logger` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | Core logic is solid: STT→task push works, task toggle works, storage persists. D |
| `tone-gen` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | sideClick is genuinely dead (event fires but handler only triggers screen nav on |
| `touch-grass-reminder` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | LLM calls use mocked bridge in emulator, so actual nudge generation untestable.  |
| `traveler-kit` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | All conversion math correct; currency rates are hardcoded (not live-fetched, int |
| `triangle-solver` | fun | OK | WORKS | STANDALONE | 0.96 | haiku | Pythagorean + trigonometric math is correct for all three cases (leg-leg, leg-hy |
| `truth-or-dare` | games | WARN | WORKS | STANDALONE | 0.95 | sonnet | Complete standalone party game; fallback prompts ensure playability without LLM; |
| `tv-episode-tracker` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | All inputs are actually wired and functional; dead input flags are false positiv |
| `two-truths-one-lie-ai` | fun | WARN | WORKS | STANDALONE | 0.88 | sonnet | Hint text at line 393 swaps PTT and hold actions; one-line CSS/HTML fix. Core ga |
| `typing-speed-test` | tools | OK | WORKS | STANDALONE | 0.95 | haiku | All core logic is present and deterministic. Test timer, word/char counting, and |
| `typing-tuner` | games | WARN | WORKS | STANDALONE | 0.92 | sonnet | All inputs wired correctly; emulator dead-input flags are false positives (strea |
| `unit-density` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Core density lookup + mass calculation works correctly; scroll and STT logic fun |
| `unit-economics` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Full P&L workflow: capture→LLM→parse→display→persist works end-to-end. |
| `unit-scale` | audio | WARN | WORKS | STANDALONE | 0.93 | haiku | Inputs flagged dead are intentional: app requires longPressStart to enter scale  |
| `unit-weight-converter` | health | OK | WORKS | STANDALONE | 0.94 | haiku | Full weight-conversion workflow functional: STT→parse→unit-cycle→all-conversions |
| `universe-scale` | audio | WARN | WORKS | STANDALONE | 0.92 | sonnet | r1-backend-client.js imported but never instantiated — static infra tag NEEDS_GA |
| `upc-lookup` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | Scroll flagged dead on home/capture screens by design; only active on browse/det |
| `upholstery-yardage` | vision | OK | WORKS | STANDALONE | 0.95 | haiku | Yardage calculation logic correct (base÷inchesPerYard×1.1); scroll and STT piece |
| `uptime-percentage-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Clean calculator with proper STT integration and working display logic. |
| `uv-index-reference` | fun | OK | WORKS | STANDALONE | 0.93 | haiku | Reference app with editable skin type and scroll-based UV index selection works  |
| `uv-timer` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Calculator correctly combines STT UV input with scrolled skin type to compute sa |
| `vent-box` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | Core logic sound: sideClick flag is false-positive (handler active for home/insi |
| `verlan-french-translator` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | Core scroll logic works; scrollUp/scrollDown flags are false-positives. Missing: |
| `vibe-checker` | fun | WARN | WORKS | STANDALONE | 0.91 | haiku | sideClick flag is false-positive (handlers at lines 495-501 work for home and ve |
| `video-bitrate-calculator` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Clean two-screen calculator. Math is correct (bitrate model, file size in GB). A |
| `video-fps-duration` | fun | OK | WORKS | STANDALONE | 0.92 | haiku | Clean calculator + optional STT input. Duration math correct. Scroll range bound |
| `villain-monologue-writer` | creative | OK | WORKS | STANDALONE | 0.85 | haiku | LLM-dependent creative app. Core flow correct: STT → LLM → display → persist. Sy |
| `vine-boom` | fun | OK | WORKS | STANDALONE | 0.88 | haiku | Single-screen sound app. Oscillator logic correct (exponential ramp frequency, g |
| `vinyl-vault` | fun | WARN | WORKS | STANDALONE | 0.88 | sonnet | scrollUp-dead is a false positive: handler at line 907 navigates home→browse cor |
| `visa-validity-tracker` | fun | OK | WORKS | STANDALONE | 0.94 | haiku | Clean two-screen tracker. Date math correct (month arithmetic with rollover, exp |
| `vision-rest` | vision | OK | WORKS | STANDALONE | 0.95 | haiku | Timer core logic is correct. Contrast warn (2.96) on hint text is acceptable (ap |
| `vitamin-d-calculator` | health | OK | WORKS | STANDALONE | 0.98 | haiku | Calculation logic is correct and well-tested. Two-screen navigation works. No de |
| `vocab-builder` | learning | WARN | WORKS | STANDALONE | 0.93 | haiku | Core logic works: random word → fetch definition → display + speak → favorite. F |
| `vocabulary-daily` | learning | OK | WORKS | STANDALONE | 0.91 | haiku | Core logic works: LLM prompt → parse → store → display/history/clear. Multi-scre |
| `voice-aac` | audio | WARN | WORKS | STANDALONE | 0.95 | sonnet | Fully functional AAC board; all three dead-input flags are false positives (scro |
| `voice-looper` | audio | WARN | WORKS | STANDALONE | 0.9 | haiku | Core loop-logic is correct: record→parse→loop(iterate + speak + reschedule). sid |
| `volume-scaler` | audio | OK | WORKS | STANDALONE | 0.95 | haiku | STT-dependent input verified in bundle. Storage read/write wrapped in try-catch. |
| `walk-pace` | fun | WARN | WORKS | STANDALONE | 0.92 | haiku | Emulator false-positives on deadInputs; all event handlers wired correctly. Cont |
| `wall-sit-timer` | fun | OK | WORKS | STANDALONE | 0.95 | sonnet | Home screen hint says 'long PTT = start' but longPressStart on home routes to se |
| `wallpaper-calc` | fun | OK | WORKS | STANDALONE | 0.96 | haiku | Two-screen flow: home→calculator. Input validation prevents division by zero (li |
| `water-hardness-scale` | audio | OK | WORKS | STANDALONE | 0.97 | haiku | Storage via R1.storageSet/Get (lines 298-312). Home screen enters hardness scree |
| `water-intake-log` | health | OK | WORKS | STANDALONE | 0.95 | haiku | Solid hydration tracker; storage persists log; all core controls functional in e |
| `water-target` | games | OK | WORKS | STANDALONE | 0.92 | sonnet | scrollUp and scrollDown both toggle lb/kg (same direction) — intentional wheel b |
| `watering-log` | health | WARN | WORKS | STANDALONE | 0.9 | haiku | Plant watering interval logic works correctly. Dead input flags are false positi |
| `weather-now-r1` | outdoor | WARN | WORKS | STANDALONE | 0.92 | haiku | sideClick flagged dead in home/weather screens but is intentionally wired (line  |
| `wedding-age-calc` | fun | WARN | WORKS | STANDALONE | 0.91 | haiku | Anniversary calculation logic correct: time-diff computed in milliseconds then c |
| `week-number` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Solid utility; week calculation correct; STT-driven interface works as designed |
| `whisper-quiz` | games | WARN | WORKS | STANDALONE | 0.92 | sonnet | Complete voice quiz game loop with robust LLM+STT fallbacks; all dead inputs are |
| `whiteboard-reader` | learning | WARN | WORKS | STANDALONE | 0.91 | haiku | Complete photo-to-text pipeline; camera/LLM dependent but correctly structured;  |
| `wikipedia-rabbit-hole` | fun | WARN | WORKS | STANDALONE | 0.9 | haiku | Dead input flags are false positives: app is scroll-controlled and responds corr |
| `wind-chill-calc` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Two-screen flow (home + calc) transitions cleanly; all controls wired correctly. |
| `wine-cellar` | vision | WARN | WORKS | STANDALONE | 0.9 | sonnet | Full wine-cellar pipeline implemented correctly; scrollUp false-positive because |
| `wine-label` | vision | WARN | WORKS | STANDALONE | 0.88 | haiku | Dead input flags (scrollUp/scrollDown) are false positives: app uses sideClick f |
| `wire-gauge` | fun | OK | WORKS | STANDALONE | 0.95 | haiku | Clean reference app with correct data array, proper bounds checking on scroll (M |
| `wire-gauge-jewelry` | fun | WARN | WORKS | STANDALONE | 0.93 | haiku | Dead input flags are false positives: hint at line 214 says 'Scroll to browse ga |
| `wishlist-keeper` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | scrollUp/Down marked dead but are intentionally disabled on home screen (lines 2 |
| `wood-finishing-guide` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | sideClick marked dead but is actually subscribed at line 265 to transition home- |
| `word-chain` | games | WARN | WORKS | STANDALONE | 0.85 | sonnet | sideClick correctly wired (async start call); dead-input flag is a false positiv |
| `word-gun` | games | OK | WORKS | STANDALONE | 0.93 | sonnet | Complete, well-structured word association game with 5 modes, full input handlin |
| `working-memory` | games | WARN | WORKS | STANDALONE | 0.91 | sonnet | post-await-fix re-grade: prior FATAL was await inside non-async IIFE. validateRe |
| `world-clock` | fun | WARN | WORKS | STANDALONE | 0.97 | sonnet | longPressEnd handler is intentionally a no-op (line 1783 comment confirms); all  |
| `would-you-rather` | fun | WARN | WORKS | STANDALONE | 0.95 | haiku | Fully standalone game with no backend. State machine (home/prompt screens) works |
| `yoga-pose-sequence` | health | OK | WORKS | STANDALONE | 0.95 | haiku | Fully functional standalone yoga guide. State persistence, screen transitions, s |
| `zzt-r1` | fun | WARN | WORKS | STANDALONE | 0.95 | sonnet | pointerdown/up dead-input flags are false positives: app intentionally uses R1.o |

## SHIP-INFRA — 204

| slug | category | emu | functional | infra | conf | by | note |
|---|---|---|---|---|--:|---|---|
| `absurd-inventions` | fun | OK | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Core logic sound; LLM fully mocked in emu; dead sideClick is intentional (wait f |
| `absurdity-scale` | audio | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Slider logic correct; 5-scenario loop and profile logic verified; profile classi |
| `active-listen` | learning | WARN | WORKS | NEEDS_GATEWAY | 0.82 | haiku | 5-screen flow logic verified; LLM async/await wired; sideClick dead is false-pos |
| `ai-sommelier` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All logic correct; dead on a real device without the OpenClaw ai-sommelier skill |
| `alter-ego` | fun | OK | WORKS | NEEDS_GATEWAY | 0.92 | haiku | LLM-dependent app but local logic is sound: STT→prompt→LLM→speak chain is wired  |
| `ambient-iq` | audio | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Scroll flagged dead in idle view is a false positive — scroll correctly calls en |
| `ambient-oracle` | creative | WARN | WORKS | NEEDS_GATEWAY | 0.85 | sonnet | Core ambient soundscape + canvas visualization works fully offline; NEEDS_GATEWA |
| `app-template` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.88 | haiku | Template app with correct R1 SDK structure; scrollUp/scrollDown/pointerdown flag |
| `attention-test` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.93 | sonnet | post-await-fix re-grade: endSession() is declared async at line 104 in current s |
| `balance-trainer` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.82 | sonnet | Core accelerometer balance-test loop is fully functional; infra=NEEDS_GATEWAY is |
| `band-name-gen` | fun | OK | WORKS | NEEDS_GATEWAY | 0.8 | haiku | Core logic is solid; generation and browsing work; contrast fix is one-line CSS  |
| `barcode-lookup` | vision | WARN | UNTESTABLE_IN_EMU | NEEDS_GATEWAY | 0.5 | haiku | Low contrast on hint text (ratio 3.45) but more critical: entire value prop depe |
| `battle-buddy` | games | WARN | WORKS | NEEDS_OPENCLAW | 0.82 | opus | Health/safety check-in app: local status/picker/pulse/settings logic correct and |
| `bird-call-id` | audio | WARN | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Contrast ratio 3.28 meets WCAG AA for large text. All scrolling/button inputs wi |
| `body-double` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Primary STT+LLM+TTS rehearsal loop is fully implemented and correct; OpenClaw is |
| `bread-master` | learning | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Timer logic is correct, but white-on-white contrast bug makes recipe text unread |
| `breath-pacer` | wellness | OK | WORKS | NEEDS_GATEWAY | 0.88 | haiku | Breathing logic is fully functional: phase cycling, rep counting, timer all corr |
| `budget-voice` | finance | OK | WORKS | NEEDS_GATEWAY | 0.85 | haiku | App boots and renders. STT wiring works in emu mock. Depends on gateway for real |
| `caffeine-tracker` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Functional core; NEEDS_GATEWAY flag suggests backend sync but not visible in cod |
| `calendar-aura` | vision | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Full demo fallback with 5 realistic events; all OpenClaw calls have local storag |
| `caption-mirror` | vision | OK | WORKS | NEEDS_OPENCLAW | 0.86 | opus | All deterministic logic (nav, phrase library, TTS dispatch, history, LED config) |
| `character-creator` | learning | WARN | WORKS | NEEDS_GATEWAY | 0.8 | haiku | State machine is correct. LLM dependency is documented (NEEDS_GATEWAY). Scroll w |
| `chess-coach` | games | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Solid self-contained chess engine; OpenClaw enhances difficulty 4-5 only and has |
| `chord-mood` | audio | OK | WORKS | NEEDS_GATEWAY | 0.82 | sonnet | Core mood-browse and chord-play are fully standalone; gateway only needed for se |
| `cocktail-master` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Core logic works but depends on gateway (transcribeAudio API). Severe contrast d |
| `color-match` | creative | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Dead sideClick is real — app requires camera capture which is device-only. Logic |
| `community-pulse` | health | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All control handlers and screen logic are correctly implemented; app is fully bl |
| `concept-explainer` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.8 | haiku | Logic is correct; sideClick falsepos (mocked LLM); contrast fixable via CSS colo |
| `conflict-navigator` | outdoor | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Multi-screen NVC flow correct; scrollDown/scrollUp falsepos confirmed (gated to  |
| `conspiracy-buster` | fun | OK | WORKS | NEEDS_GATEWAY | 0.85 | haiku | sideClick and scrollDown are intentionally unused in current UI; app is single-a |
| `constellation-guide` | learning | WARN | WORKS | NEEDS_GATEWAY | 0.88 | haiku | All inputs are correctly wired but flagged dead because emu does not mock compas |
| `context-bridge` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Scroll flagged dead only because home boots with 0 contexts; scroll is fully wir |
| `contract-scan` | learning | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Fully wired multi-screen contract analyzer; dead scroll/longPressEnd are false p |
| `crisis-companion` | wellness | WARN | WORKS | NEEDS_OPENCLAW | 0.82 | opus | Only BattleBuddy ping needs OpenClaw; it has a real catch fallback to call 988/9 |
| `crypto-ticker-r1` | finance | WARN | WORKS | NEEDS_BACKEND | 0.96 | haiku | Depends on external CoinGecko API (https://api.coingecko.com); core logic is cor |
| `currency-live` | fun | WARN | WORKS | NEEDS_BACKEND | 0.94 | haiku | All three flagged-dead inputs are actually wired and functional: scrollUp/Down a |
| `cyberpunk-dm-r1` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.9 | haiku | All flagged-dead inputs are false positives—game flow requires LLM response firs |
| `debate-prep` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Inputs appear empty in bundle (inputs=[]) but code correctly wires sideClick (li |
| `debt-freedom` | finance | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Core calculator logic is correct and deterministic; infra blocking public use. |
| `decision-log` | fun | OK | WORKS | NEEDS_GATEWAY | 0.88 | haiku | Core journaling and state machine (decision→context→options) works. LLM analysis |
| `dream-decoder` | fun | OK | WORKS | NEEDS_GATEWAY | 0.88 | haiku | Multiple contrast issues on dream-related text elements. Core logic verified. Re |
| `dream-logger` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Primary flow (record->STT->LLM->parsed dream entry->persist) works standalone; O |
| `echo-mirror` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Core loop is solid; scroll/longPressEnd flagged dead are false positives — all t |
| `email-triage` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All client logic is correct and complete; app is non-functional without the Open |
| `energy-audit` | fun | OK | WORKS | NEEDS_GATEWAY | 0.88 | sonnet | Core tracking loop (rate/log/chart) is fully STANDALONE; gateway only needed for |
| `escape-artist` | games | WARN | WORKS | NEEDS_OPENCLAW | 0.9 | sonnet | Complete, well-structured escape room assistant; all screens and inputs wired co |
| `etymology-hunter` | games | WARN | WORKS | NEEDS_GATEWAY | 0.82 | sonnet | Core logic correct; blocked on gateway for content; contrast and onPluginMessage |
| `exchange-voice` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Core conversion math verified. STT bridging is gateway responsibility. Public ex |
| `fact-checker` | learning | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Core fact-check flow is STANDALONE-viable (LLM bridge only); OpenClaw adds web s |
| `ferment-timer` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.95 | haiku | Core logic correct (elapsed days, progress %, checklist display). Contrast fail  |
| `feynman-method` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Core logic works: session init, dialogue append, exchange count up to 5, rating/ |
| `first-aid-pro` | health | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Core logic sound: triage via LLM, step navigation, stats recording. Dead inputs  |
| `first-impression` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.9 | haiku | sideClick intentional: home→STT (line 405-407), result→read-aloud (408-412). Cor |
| `flight-plan` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Core pre/post checklist, incident log, and flight log are fully standalone and c |
| `food-timer-pro` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Timer logic is robust; completion detection, progress calc, and multi-timer hand |
| `forager-guide` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Core plant navigation works; all dead inputs are false positives caused by infra |
| `fractal-cam` | learning | OK | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Palette extraction and local IFS fractal preview are fully standalone; OpenClaw  |
| `future-letter` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.88 | haiku | DeadInputs are false positives; all controls wire correctly in code; stateful FS |
| `gait-tracker` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.82 | haiku | Deadinput is false positive; logic is sound but health-fitness apps benefit from |
| `game-bridge` | games | OK | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Full-featured game companion; all local logic is correct; core value unlocks whe |
| `ghost-writer` | creative | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | All flagged dead inputs are false positives; sideClick/longPressEnd/scroll are f |
| `gift-brainstorm` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Scroll inputs are correctly dead when no ideas loaded; becomes functional once i |
| `gig-tracker` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Solid voice-first gig tracker; all core flows work offline with local R1 storage |
| `gratitude-chain` | wellness | OK | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Fallback LLM handler (lines 382-391) ensures app works even without gateway. Dyn |
| `gratitude-loop` | audio | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Core journaling loop is fully standalone; OpenClaw dependency is export-only. Bo |
| `grid-lights` | fun | OK | WORKS | NEEDS_GATEWAY | 0.95 | haiku | Game mechanics are correct. Infra=NEEDS_GATEWAY indicates backend dependency (st |
| `grip-power` | fun | OK | WORKS | NEEDS_GATEWAY | 0.88 | haiku | Contrast is auto-fixable. Logic is sound; wiring to actual accelerometer/pressur |
| `grocery-voice` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.9 | haiku | sideClick flag is false positive: sideClick only re-activates STT when listener  |
| `gyro-painter` | health | WARN | WORKS | NEEDS_GATEWAY | 0.88 | sonnet | Core gyro-paint loop is fully functional and standalone; gateway dependency is s |
| `habit-scientist` | wellness | OK | WORKS | NEEDS_GATEWAY | 0.83 | opus | Core habit CRUD/streak/progress/chart logic is correct and deterministic with LL |
| `habit-seed` | fun | OK | WORKS | NEEDS_GATEWAY | 0.92 | haiku | Storage-backed state machine works correctly; LLM fallback present (line 283) so |
| `haiku-poet` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.88 | haiku | sideClick is flagged dead but is correctly wired (line 118: document.addEventLis |
| `hand-steadiness` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | devicemotion flagged as dead input but is correctly wired; app will work on real |
| `hangman-r1` | games | WARN | WORKS | NEEDS_GATEWAY | 0.88 | sonnet | All 3 dead inputs are false positives — scroll correctly cycles letters (updateD |
| `heart-sense` | health | WARN | WORKS | NEEDS_OPENCLAW | 0.9 | sonnet | scrollDown flagged dead is a false positive — wired identically to scrollUp for  |
| `heartbeat-meditation` | audio | WARN | WORKS | NEEDS_GATEWAY | 0.9 | sonnet | Core tap-to-BPM and breathing animation loop fully implemented; dead inputs are  |
| `home-safety` | fun | OK | WORKS | NEEDS_GATEWAY | 0.88 | haiku | Infra=NEEDS_GATEWAY because lines 507-514 call window.creation.speak which reach |
| `horror-dm-r1` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Escalate=true because this is an LLM-critical game; while architecture is correc |
| `idea-vault` | fun | OK | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Full capture/tag/save/browse/review loop works standalone; export is OpenClaw-ga |
| `impossible-list` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.95 | haiku | Core logic solid; gateway infra blocks device-only testing. Contrast needs CSS f |
| `interview-ace` | fun | OK | WORKS | NEEDS_GATEWAY | 0.93 | haiku | Core: question selection, STT capture, heuristic scoring all work. Gateway infra |
| `invisible-friend` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.8 | haiku | Core logic sound; LLM gate is unshipped; contrast remediation is CSS color fix |
| `joke-machine` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.8 | haiku | Core logic sound; LLM gateway needed to ship; fallback joke prevents crash; main |
| `journey-log` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Solid multi-screen travel journal; core record+AI-shape loop works standalone; O |
| `jump-counter` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Accelerometer-driven app with solid event handling, time math, and fallback rend |
| `language-origin` | learning | WARN | WORKS | NEEDS_GATEWAY | 0.9 | sonnet | Core browse loop is fully standalone and correct; LLM word-fetch is additive and |
| `lateral-puzzles` | games | OK | WORKS | NEEDS_GATEWAY | 0.82 | sonnet | Core lateral-thinking loop is correctly implemented; analytics sidecar scripts h |
| `learn-language-pro` | learning | OK | WORKS | NEEDS_GATEWAY | 0.92 | haiku | Core lesson generation, display, and STT-powered practice flow is correctly impl |
| `letter-avalanche` | fun | OK | WORKS | NEEDS_GATEWAY | 0.88 | sonnet | Fully playable falling-letter tap game; gateway dependency is stats reporting on |
| `life-log` | wellness | WARN | WORKS | NEEDS_GATEWAY | 0.82 | opus | Journaling logic, storage, filter and narrative gating all correctly implemented |
| `live-debrief` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Dead inputs are all false positives: longPressEnd is intentionally a no-op (long |
| `local-lore` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All logic correct; app is fully gated on NEEDS_OPENCLAW — ships when the local-l |
| `lofi-machine` | fun | OK | WORKS | NEEDS_GATEWAY | 0.88 | sonnet | Core lo-fi beat engine is fully self-contained Web Audio; NEEDS_GATEWAY flag is  |
| `logic-master` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.92 | sonnet | post-await-fix re-grade: prior FATAL was stale — endSession was already async (l |
| `lost-in-music` | audio | OK | WORKS | NEEDS_GATEWAY | 0.85 | sonnet | Solid offline-first music ambient app; Spotify path is aspirational but graceful |
| `love-notes` | audio | WARN | WORKS | NEEDS_GATEWAY | 0.92 | haiku | Flagged dead inputs are false positives—scroll listeners only active in results/ |
| `meeting-mind` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All local logic (recording, timer, STT loop, timestamps, scroll browsing, histor |
| `memory-match` | games | OK | WORKS | NEEDS_GATEWAY | 0.88 | sonnet | Core card-flip memory game loop is fully correct; analytics/stats scripts drive  |
| `memory-pal` | games | WARN | WORKS | NEEDS_OPENCLAW | 0.84 | opus | Core save/recall is STANDALONE (LLM+STT+storage); only optional export needs Ope |
| `micro-adventure` | games | WARN | WORKS | NEEDS_GATEWAY | 0.88 | sonnet | Dead inputs are false positives — all three inputs are correctly gated on state; |
| `micro-poem` | creative | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Functional end-to-end poem generation flow works. Multiple contrast issues (3 fa |
| `mind-palace-pro` | fun | OK | WORKS | NEEDS_GATEWAY | 0.8 | haiku | Ambitious 6-screen memory palace app with correct orchestration of LLM calls, ST |
| `minstrel-dj` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | longPressEnd correctly fires (line 1953) but only clears a boolean flag — no DOM |
| `mood-tracker` | wellness | WARN | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Local mood tracking works fully; LLM insight is enhancement on doubleSideClick,  |
| `mpg-meter` | fun | OK | WORKS | NEEDS_BACKEND | 0.9 | haiku | App depends on STT backend (uses_stt=true, hasAI=true). Core math logic (miles/g |
| `music-chord-progression` | audio | OK | WORKS | NEEDS_BACKEND | 0.9 | haiku | Chord recognition logic is sound: substring match against chord names (lines 341 |
| `name-that-tune` | audio | WARN | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Core UX flow (STT→LLM→parse→display→score→browse) is correct. Contrast fixable v |
| `negotiation-coach` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Dead scrollUp/scrollDown are false positives: both are wired (lines 2279-2357) a |
| `net-recon` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | All scroll/sideClick dead-input flags are false positives — scroll only activate |
| `night-sky` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Fully self-contained offline astronomy app; OpenClaw only upgrades location accu |
| `night-watch` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Push notification (ocSend) is fire-and-forget with silent catch at line 1528; co |
| `op-sec-check` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | longPressEnd is correctly wired for add-view voice recording stop (index.html:14 |
| `packing-list` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | App core logic sound; gateway dependency by design; hint text contrast low but r |
| `paradox-explorer` | vision | OK | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Gallery and screen state logic works; LLM integration correctly fires but backen |
| `pasta-school` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.95 | haiku | Contrast bug is mechanical CSS fix; core pasta navigation logic is sound. |
| `pattern-detective` | creative | WARN | WORKS | NEEDS_GATEWAY | 0.91 | sonnet | post-await-fix re-grade — stale FATAL/boots=false bundle entry discarded; endSes |
| `pendulum-physics` | learning | OK | WORKS | NEEDS_GATEWAY | 0.88 | sonnet | Solid tilt-physics game; core loop, scoring, and UI all correct; infra dependenc |
| `periodic-table` | learning | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Scroll works correctly (falsepos). Wikipedia fetch + TTS core flow functional. N |
| `personal-coach` | fun | OK | WORKS | NEEDS_GATEWAY | 0.8 | haiku | Emulator boots cleanly; no inputs fire because STT mocked. Real device testing r |
| `pet-translator` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.9 | sonnet | Describe and mood modes fully standalone; sound degrades gracefully to STT; phot |
| `pet-watch` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | scrollDown false-positive: handleHomeScrollDown uses a 500ms timer+count pattern |
| `philosophy-duel` | fun | OK | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Clean implementation. Requires NEEDS_GATEWAY for LLM. No standalone fallback for |
| `pirate-dm-r1` | fun | WARN | UNTESTABLE_IN_EMU | NEEDS_GATEWAY | 0.45 | haiku | ESCALATE: Boot failure prevents any testing. Examine network timeouts in emu har |
| `pitch-to-deck` | fun | OK | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Core flow: pitch→gateway LLM→deck render verified. Client-side logic sound. Requ |
| `plant-doctor` | outdoor | OK | WORKS | NEEDS_OPENCLAW | 0.9 | sonnet | Full offline fallback for all three OpenClaw paths; scroll dead-input flags are  |
| `plot-twist` | fun | OK | WORKS | NEEDS_GATEWAY | 0.85 | haiku | App has working fallback logic (lines 75-76, 101-105); core premise→generate→dis |
| `pocket-translator` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | All input handlers wired correctly; emulator dead-input flags are false positive |
| `poem-reciter` | creative | WARN | WORKS | NEEDS_GATEWAY | 0.88 | haiku | OpenAI API failure is intentional fallback; similarity-based grading is solid; p |
| `poison-control` | health | WARN | WORKS | NEEDS_GATEWAY | 0.82 | haiku | This is a health/emergency app; all event handlers are wired and verified correc |
| `prayer-world` | fun | OK | WORKS | NEEDS_GATEWAY | 0.88 | sonnet | Solid standalone prayer browser; all navigation logic correct; contrast fix is a |
| `presence-pulse` | health | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Full standalone fallback chain (estimateScores + DRILL_PROMPTS + buildFallbackCo |
| `price-detective` | vision | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Core price comparison logic works end-to-end. Button click wired correctly. STT  |
| `print-monitor` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All logic is correct and complete; blocked on OpenClaw infra for all live functi |
| `prism-beacon` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Solid multi-screen wellness app; standalone path works; community features gate  |
| `proximity-ping` | games | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All local logic correct; ocSend/ocReceive gracefully skipped so app runs solo; r |
| `qr-reader-r1` | learning | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Core logic correct; sideClick dead because emulator mocks camera + LLM; real dev |
| `range-sidearm` | vision | WARN | WORKS | NEEDS_OPENCLAW | 0.95 | sonnet | scrollUp dead-input is false positive: drillIdx=0 on init, Math.max(0,-1)=0 re-r |
| `reaction-time` | learning | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Core timing logic correct; sideClick dead in emu because mocked; depends on back |
| `recipe-assist` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Core recipe+cooking flow is complete and correct; OpenClaw dependency is isolate |
| `riddle-me` | games | WARN | WORKS | NEEDS_GATEWAY | 0.85 | sonnet | All dead-input flags are false positives caused by mocked LLM never populating c |
| `road-trip` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.93 | sonnet | Fully functional 8-game collection; sideClick false-positive (async launch not d |
| `safe-zone` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Fully functional safety app; all 12 screens reachable, logic correct; dead scrol |
| `sand-mandala` | creative | OK | WORKS | NEEDS_GATEWAY | 0.85 | sonnet | Core sand-particle creative function fully works standalone; gateway dependency  |
| `sat-beacon` | learning | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All four emulator-flagged dead inputs are false positives: sideClick/scroll fire |
| `savings-milestone` | finance | OK | WORKS | NEEDS_GATEWAY | 0.85 | haiku | No scroll inputs declared, so no false-positive dead inputs. Button clicks and S |
| `shop-scout` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All logic correct; dead-input flags are false positives — scrollUp/scrollDown na |
| `sky-read` | learning | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Full offline fallback on all OpenClaw paths; moon/menu/log/tonight all functiona |
| `socratic-ai` | vision | WARN | WORKS | NEEDS_GATEWAY | 0.8 | haiku | Deterministic Socratic loop works correctly; button text contrast fix is CSS col |
| `sonic-bomb` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.85 | sonnet | Fully functional social prank app contingent on OpenClaw relay being live; longP |
| `sound-id` | audio | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Scroll up/down dead-input flags are false positives — handlers exist for home/re |
| `sound-journal` | audio | WARN | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Complete sonic journal feature set. Infra=NEEDS_GATEWAY indicates backend LLM de |
| `sound-scape` | audio | WARN | WORKS | NEEDS_OPENCLAW | 0.85 | sonnet | longPressEnd is wired (index.html:1119-1125) but only acts when recording=true — |
| `sound-wall` | audio | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | UI, browse, mix management, vol arc, timer countdown, preset CRUD, and mode stat |
| `space-dm-r1` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.88 | haiku | Game loop fully functional: STT→LLM→parse JSON→update state→render+speak+image.  |
| `spaced-rep` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.88 | haiku | sideClick truly dead (prompt() blocked in emu). Standalone app works fully offli |
| `speed-reader` | learning | OK | WORKS | NEEDS_GATEWAY | 0.87 | haiku | Complex multi-screen flow works. Word timing correct (471 adjustedMs = 60s/WPM). |
| `spice-lab` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | App needs gateway to call LLM for reverse-mode spice recommendation (onDoubleSid |
| `standup-bot` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Scroll flagged dead is a false positive — scrollUp/scrollDown both open the dest |
| `star-compass` | outdoor | OK | WORKS | NEEDS_GATEWAY | 0.85 | sonnet | Core compass and star-pointer logic is self-contained and correct; missing gatew |
| `story-battle` | games | WARN | WORKS | NEEDS_GATEWAY | 0.82 | sonnet | Full 2-player STT+LLM-judge game loop is correctly wired; blocked only by NEEDS_ |
| `story-starter` | games | WARN | WORKS | NEEDS_GATEWAY | 0.82 | sonnet | Core loop correct and wired; app is gated on NEEDS_GATEWAY (no standalone fallba |
| `story-teller` | games | WARN | WORKS | NEEDS_GATEWAY | 0.88 | sonnet | sideClick flagged dead is a false positive — hold-to-record PTT model means side |
| `stress-pulse` | wellness | WARN | WORKS | NEEDS_GATEWAY | 0.88 | haiku | Core logic is sound; sideClick is not dead (line 112), false positive due to how |
| `stressometer` | wellness | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Full 4-screen flow works; local fallback guarantees a reading even without OpenC |
| `stroop-master` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.92 | sonnet | post-await-fix re-grade — prior haiku verdict BROKEN/boots=false was stale pre-f |
| `sunrise-sunset` | outdoor | WARN | WORKS | NEEDS_GATEWAY | 0.7 | haiku | Contrast issue on buttons; otherwise functional. Gateway dependency unresolved. |
| `superhero-creator` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.78 | haiku | Good fallback design; LLM wiring correct; minor contrast issue on label |
| `swarm-node` | vision | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | longPressEnd flagged dead is intentional — handleHoldEnd is a documented no-op ( |
| `thought-lab` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Core loop functional; depends on gateway for LLM—will ship once backend availabl |
| `threat-scope` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All logic correct and fully wired; blocked only by NEEDS_OPENCLAW infra — ships  |
| `tilt-kaleidoscope` | fun | OK | WORKS | NEEDS_GATEWAY | 0.92 | sonnet | Pure tilt-art app; kaleidoscope canvas logic is complete and correct; NEEDS_GATE |
| `tilt-lava` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | sonnet | Core tilt-lava physics is fully self-contained; broken aux script paths fail sil |
| `time-auction` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Core auction logic fully functional; bundle declares NEEDS_GATEWAY but game itse |
| `time-audit` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Full-featured time tracker with robust local fallback; OpenClaw dependency is ex |
| `time-value` | fun | OK | WORKS | NEEDS_GATEWAY | 0.88 | haiku | Gateway required for STT; core calculation logic is sound. UI shows placeholder  |
| `travel-kit` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.93 | sonnet | Comprehensive standalone travel toolkit; OpenClaw only needed for live FX rates; |
| `trigger-log` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.95 | sonnet | scrollUp/scrollDown flagged dead are false positives — both wired at :1650-1653  |
| `trigger-tracker` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Core logic is sound; requires production gateway /api/llm endpoint for LLM-based |
| `truth-timer` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Dead inputs are false positives: sideClick/longPressEnd ARE wired (lines 604/601 |
| `unit-converter-voice` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Dead inputs are false positives: sideClick is wired (line 74) but triggers STT w |
| `vet-vault` | health | OK | WORKS | NEEDS_OPENCLAW | 0.85 | opus | Deterministic logic (eligibility, nav, notes, deadlines-with-builtin-fallback) a |
| `vitamin-reminder` | health | WARN | WORKS | NEEDS_GATEWAY | 0.92 | haiku | Core function works: voice input → parse → add supplements → mark taken → streak |
| `vocal-warm-up` | vision | OK | WORKS | NEEDS_GATEWAY | 0.9 | sonnet | Core timer+audio+navigation loop is fully standalone; gateway only needed for op |
| `voice-calc` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | All 5 modes correctly implemented; OpenClaw dependency is FX-rates-only with har |
| `voice-commit` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Fully correct implementation; all ops gated behind NEEDS_OPENCLAW bridge with gr |
| `voice-draft` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | All dead inputs are false positives — handlers registered at init() lines 1482-1 |
| `voice-guide` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Well-structured accessibility app; all logic correct; dead inputs are false posi |
| `voice-novel` | creative | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | Full collaborative storytelling loop is correctly implemented; OpenClaw dependen |
| `voice-poem` | creative | WARN | WORKS | NEEDS_OPENCLAW | 0.92 | sonnet | Core voice→poem loop is fully implemented and standalone; OpenClaw dependency is |
| `walk-cast` | fun | WARN | WORKS | NEEDS_OPENCLAW | 0.88 | sonnet | All deterministic logic is correct; app is fully blocked on OpenClaw infrastruct |
| `wasteland-dm-r1` | fun | WARN | UNTESTABLE_IN_EMU | NEEDS_GATEWAY | 0.88 | haiku | FATAL: boot timeout during init. infra dependency unshipped; cannot grade logic  |
| `water-intake` | health | WARN | WORKS | NEEDS_GATEWAY | 0.93 | haiku | Declared NEEDS_GATEWAY but has no gateway calls in code; appears to be a metadat |
| `weather-mood` | wellness | OK | WORKS | NEEDS_GATEWAY | 0.88 | haiku | Core logic correct: Open-Meteo fetch + LLM prompt wiring work. Infra=NEEDS_GATEW |
| `weather-watch` | outdoor | OK | WORKS | NEEDS_GATEWAY | 0.93 | haiku | Weather threat detection, guide display, and scroll logic all correctly implemen |
| `weekly-review` | fun | OK | WORKS | NEEDS_GATEWAY | 0.92 | haiku | Core logic solid; contrast issue is mechanical CSS fix; LLM synthesis makes it f |
| `what-if-machine` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | Clean scenario-browser with functional LLM integration; contrast is only defect |
| `whisper-phone` | fun | OK | WORKS | NEEDS_GATEWAY | 0.92 | haiku | Solid multi-screen flow with persistent storage; one low-contrast text element;  |
| `wine-expert` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Core wine reference loop is solid; but marked NEEDS_GATEWAY per bundle and R1 br |
| `word-fluency` | games | WARN | WORKS | NEEDS_GATEWAY | 0.93 | sonnet | post-await-fix re-grade: endSession is declared async (line 70) — await inside i |
| `word-of-day` | games | WARN | WORKS | NEEDS_GATEWAY | 0.85 | sonnet | All inputs correctly wired and guarded by STATE; dead-input flags are false posi |
| `world-builder` | fun | OK | WORKS | NEEDS_GATEWAY | 0.9 | haiku | App structure sound; LLM gateway dependency noted but fallbacks present; contras |
| `world-records` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.85 | haiku | Core logic correct—state/display/input wiring solid. Dead inputs are expected (a |
| `would-i-lie` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.8 | haiku | Functional game with LLM dependency. Scroll and click logic wired correctly. Sco |
| `zombie-dm-r1` | fun | WARN | WORKS | NEEDS_GATEWAY | 0.8 | haiku | Complex game with sound narrative loop. State machine (choices→LLM→parse→update→ |

## FIX — 242

| slug | category | emu | functional | infra | conf | by | note |
|---|---|---|---|---|--:|---|---|
| `2048-r1` | games | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Core game loop works; premature game-over when board has sparse tiles with no ad |
| `affirmation-alarm` | wellness | WARN | PARTIAL | NEEDS_GATEWAY | 0.8 | haiku | Core logic works but WCAG contrast fails and time-window logic too narrow for pr |
| `age-in-months` | fun | WARN | BROKEN | STANDALONE | 0.75 | haiku | App structure is sound but depends on unverified custom bridge. scrollUp/scrollD |
| `allergy-log` | health | WARN | PARTIAL | STANDALONE | 0.82 | opus | Core logging persists data correctly, but every voice interaction throws because |
| `ancestor-wisdom` | fun | OK | PARTIAL | NEEDS_GATEWAY | 0.9 | sonnet | Quote display works correctly; scroll browsing is broken (always relative to loa |
| `animal-kingdom` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.65 | haiku | LLM bridge API mismatch and control wiring bugs; buttons work but voice flow is  |
| `anxiety-aid` | wellness | WARN | PARTIAL | NEEDS_GATEWAY | 0.72 | haiku | Logic is sound but control wiring suspects: scroll/longPress handlers are addEve |
| `apology-craft` | fun | OK | PARTIAL | NEEDS_GATEWAY | 0.8 | haiku | Contrast fails detected (ratio 4.26, WCAG AA requires 4.5); need to brighten Ste |
| `art-daily` | creative | WARN | PARTIAL | STANDALONE | 0.78 | haiku | Core logic works, but low-contrast hint text (ratio 2.22) fails WCAG; sideClick  |
| `aspect-ratio-scaler` | audio | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core GCD math and PTT flow work; height-only-via-keyboard and blank-ratio-on-ent |
| `astro-daily` | games | OK | PARTIAL | STANDALONE | 0.92 | sonnet | App works as a deterministic daily horoscope viewer; the promised personalized L |
| `avatar-forge` | vision | OK | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | App structure is sound; core defect is infrastructure dependency, not code logic |
| `battleship-r1` | games | WARN | PARTIAL | STANDALONE | 0.92 | sonnet | Game loop runs but hit/miss cells are invisible making the core gameplay unverif |
| `bedtime-story` | games | OK | PARTIAL | NEEDS_GATEWAY | 0.9 | sonnet | Story generation and TTS work; chapter navigation is broken due to incorrect R1. |
| `big-red-button` | fun | OK | BROKEN | STANDALONE | 0.98 | haiku | Single undefined function breaks init; fix is mechanical wrapper. Core button+so |
| `binaural-lab` | audio | OK | PARTIAL | NEEDS_GATEWAY | 0.85 | sonnet | Core binaural audio loop is fully standalone and correct; double-click LLM descr |
| `birthstone-finder` | fun | OK | BROKEN | STANDALONE | 0.97 | sonnet | Navigation to the birthstone detail screen is wired but showScreen() is never in |
| `blood-pressure-log` | health | WARN | PARTIAL | STANDALONE | 0.82 | opus | Logging/persistence/status work but the 'set reading' flow is blind (no value di |
| `bmi-interactive` | learning | OK | PARTIAL | STANDALONE | 0.85 | haiku | Bug: scrollUp/scrollDown modify height but not weight. To fix: add scroll-mode t |
| `body-battery` | fun | OK | BROKEN | NEEDS_GATEWAY | 0.92 | sonnet | Core health-tracking value is zero — every logged reading is random noise, not u |
| `boiling-point-altitude` | outdoor | OK | BROKEN | STANDALONE | 0.88 | haiku | Formula error: 100 - (altitude_m/300) is oversimplified. Replace with Antoine eq |
| `book-club` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | scrollDown dead-input is likely a false positive: lines 514-517 wire scrollDown  |
| `book-pages-tracker` | fun | WARN | PARTIAL | STANDALONE | 0.85 | haiku | Scroll marked dead because no books exist to select; this is a real defect not a |
| `brain-logic-gates` | fun | OK | BROKEN | STANDALONE | 0.95 | sonnet | Core logic is a no-op: output = input always; gate selection and computation are |
| `breath-metronome-biofeedback` | wellness | OK | PARTIAL | STANDALONE | 0.85 | sonnet | Navigation, target-rate adjustment, canvas, and session storage all work; only t |
| `breath-trainer` | wellness | OK | BROKEN | STANDALONE | 0.88 | sonnet | Core circle animation loop logic is structurally broken; the breathing guidance  |
| `breathing-pattern-timer` | wellness | OK | PARTIAL | STANDALONE | 0.9 | sonnet | App boots and UI works but all breathing patterns produce identical animation —  |
| `broadcast-color-check` | creative | OK | PARTIAL | STANDALONE | 0.95 | sonnet | Core broadcast-safe logic is correct but only the red channel is scrollable; G a |
| `bubble-level-game` | games | OK | PARTIAL | NEEDS_GATEWAY | 0.88 | sonnet | Core tilt-game loop is solid; target placement bug makes ~15% of rounds unwinnab |
| `business-name` | fun | OK | PARTIAL | NEEDS_GATEWAY | 0.55 | haiku | Control wiring error (non-standard R1 SDK pattern). Contrast is auto-fixable CSS |
| `calm-engine` | wellness | WARN | PARTIAL | STANDALONE | 0.88 | sonnet | Core stress-tracking and breathing loop fully functional; only dynamic color fee |
| `calorie-voice` | health | OK | PARTIAL | STANDALONE | 0.88 | haiku | Core nutrition logic works; accessibility barrier prevents WCAG compliance. Line |
| `calories-burned-estimate` | health | OK | PARTIAL | STANDALONE | 0.72 | haiku | MET formula logic is sound but UI state management completely broken. Scroll whe |
| `campfire-timer` | outdoor | WARN | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | Core timer function is correct. NEEDS_GATEWAY blocks real deployment. Contrast r |
| `card-flip-memory` | games | OK | BROKEN | STANDALONE | 0.92 | sonnet | Core match mechanic is broken by a one-line logic inversion; game is unwinnable  |
| `checkers-r1` | games | OK | PARTIAL | STANDALONE | 0.9 | sonnet | Playable checkers loop works end-to-end; AI difficulty and mandatory-jump enforc |
| `chore-tracker` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | sideClick flagged dead because chores array stays empty (async bug), so handlers |
| `cloud-spotter` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.72 | haiku | Core function is wired correctly but infrastructure-dependent. Contrast failure  |
| `cocktail-fallback` | fun | WARN | PARTIAL | STANDALONE | 0.95 | haiku | Scroll browsing is core to the app's value prop but the handlers are empty stubs |
| `color-contrast-checker` | creative | OK | BROKEN | STANDALONE | 0.97 | sonnet | Core math is wrong on two levels: luminance calculation and hex-digit input; app |
| `color-temperature-ref` | creative | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core scroll+display logic works; color swatch is broken for 6/8 light sources du |
| `compass-r1` | outdoor | WARN | PARTIAL | STANDALONE | 0.82 | sonnet | Core compass logic is correct; defect is speak-on-every-tick vs speak-on-PTT mis |
| `compliment-lab` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | scrollDown dead input is real; compliments screen reached but voice→transcript→L |
| `compound-interest` | fun | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Math and canvas are correct; the input-entry UX is entirely absent, making the a |
| `compound-magic` | fun | OK | PARTIAL | STANDALONE | 0.82 | sonnet | Core math and STT flow are correct; broken script paths are harmless (no runtime |
| `concept-art` | creative | OK | PARTIAL | NEEDS_GATEWAY | 0.85 | haiku | Flow/UX are correct; core image-gen logic unimplemented. Waiting on gateway. |
| `connect-four-r1` | games | WARN | BROKEN | STANDALONE | 0.92 | sonnet | Game loop and controls work but win detection is permanently broken — game never |
| `conversation-depth` | learning | WARN | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | Dead inputs flagged but NOT false positives—they ARE wired (lines 438-463) but e |
| `cornell-notetaker` | audio | WARN | PARTIAL | NEEDS_GATEWAY | 0.7 | haiku | Contrast fix is auto-fixable but logic fix requires refactoring. Dead scroll inp |
| `countdown-timer-pro` | fun | OK | PARTIAL | STANDALONE | 0.85 | haiku | Core timer logic (parsing, storage, progress calc) is correct but missing animat |
| `crossword-mini` | games | WARN | PARTIAL | NEEDS_GATEWAY | 0.88 | sonnet | Core crossword loop is correctly implemented; only defect is header advertising  |
| `crowd-control` | fun | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Core loop works; canvas stays black on crowd screen entry until first scroll — o |
| `daily-wallpaper` | fun | OK | PARTIAL | STANDALONE | 0.8 | haiku | Voice input capture works; state flow correct; but core value (unique wallpaper  |
| `daylight-hours-tracker` | fun | WARN | PARTIAL | STANDALONE | 0.92 | sonnet | Canvas visualization is a stub — solar math was never implemented; navigation sh |
| `debate-me` | fun | WARN | BROKEN | NEEDS_GATEWAY | 0.88 | haiku | Contrast issue: white text (rgb(255,255,255)) on coral background (rgb(255,127,8 |
| `decibel-meter` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | Core accelerometer→variance→level logic works; sideClick likely emulator test ar |
| `desk-chicken` | fun | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core tamagotchi loop works; pet() mode advertised by scroll UI but never actuall |
| `dialogue-writer` | creative | OK | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | Logic is sound but infra-gated. Dialogue parsing could fail on unparseable STT i |
| `dice-blackjack-duo` | games | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core blackjack dice loop works; missing-doubles bonus is the only gap vs stated  |
| `dinner-decider` | fun | WARN | BROKEN | NEEDS_GATEWAY | 0.65 | haiku | Spin logic is sound; input wiring broken in emulator. Suggests addEventListener  |
| `distance-on-map` | outdoor | OK | PARTIAL | STANDALONE | 0.8 | haiku | Logic is solid; data is missing. Not broken, but severely limited. Low priority  |
| `doc-scanner` | vision | WARN | PARTIAL | STANDALONE | 0.88 | sonnet | Core scan/analyze/save/browse/delete loop is solid; only defect is missing scrol |
| `drink-mixer` | fun | OK | PARTIAL | STANDALONE | 0.85 | haiku | Core mechanics work (screen switch, scroll, speak). Content incomplete—app is a  |
| `drum-circle` | audio | OK | PARTIAL | NEEDS_GATEWAY | 0.85 | sonnet | Core browse/play loop works; practice mode scoring logic is broken and 4 script  |
| `drum-machine` | audio | WARN | PARTIAL | NEEDS_OPENCLAW | 0.88 | sonnet | Grid, BPM, slots, live-play, and pattern generation logic are all correct; audio |
| `ear-trainer` | vision | WARN | PARTIAL | STANDALONE | 0.85 | haiku | Contrast issue is real; core game loop works but labels fail WCAG AA. sideClick  |
| `echo-perfect` | fun | WARN | BROKEN | NEEDS_GATEWAY | 0.9 | haiku | Critical: SDK API calls missing, buttons invisible due to contrast (white on whi |
| `egg-balance` | fun | OK | PARTIAL | NEEDS_GATEWAY | 0.88 | sonnet | Core tilt-balance game loop is correct; two minor defects (NaN best-time display |
| `email-master` | fun | OK | PARTIAL | NEEDS_GATEWAY | 0.8 | haiku | Contrast on buttons is low but borderline readable (3.87 vs 4.5). Core flow work |
| `emoji-memory-game` | games | OK | BROKEN | STANDALONE | 0.95 | sonnet | Core match loop is logically inverted — S.selected always null, PTT-to-flip mech |
| `empathy-trainer` | wellness | OK | PARTIAL | NEEDS_GATEWAY | 0.85 | haiku | LLM integration relies on NEEDS_GATEWAY backend. All event handlers and screen t |
| `escape-room-r1` | games | WARN | PARTIAL | NEEDS_GATEWAY | 0.85 | sonnet | Game skeleton is solid but the JSON parser regex will silently drop valid LLM re |
| `eulogy-writer` | creative | OK | PARTIAL | NEEDS_GATEWAY | 0.72 | haiku | Core flow is sound but contrast and race condition lower confidence; NEEDS_GATEW |
| `fitness-situp-counter` | fun | WARN | PARTIAL | STANDALONE | 0.82 | sonnet | App boots and navigates correctly; core motion-counting logic has a real over-co |
| `flavor-science` | learning | WARN | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | Static topic library works; voice Q&A is stub. High-contrast failure on explanat |
| `focus-flow` | fun | OK | PARTIAL | NEEDS_OPENCLAW | 0.92 | sonnet | Focus timer and all nav fully work; audio is silently dropped without OpenClaw — |
| `fractal-dj` | learning | WARN | PARTIAL | NEEDS_OPENCLAW | 0.88 | sonnet | Fractal engine and all controls are correctly implemented; core value requires O |
| `frogger-r1` | games | WARN | BROKEN | STANDALONE | 0.95 | sonnet | Core game loop is structurally present but missing obstacle population and has o |
| `frost-date-calculator` | fun | OK | PARTIAL | STANDALONE | 0.75 | haiku | App boots and scrolls work, but core function (lookup frost dates) fails for ~99 |
| `gcd-lcm-finder` | fun | WARN | BROKEN | STANDALONE | 0.99 | haiku | User intent requires two-number input but implementation only allows one. Must a |
| `geography-capitals` | learning | OK | PARTIAL | STANDALONE | 0.91 | haiku | Navigation and display logic work perfectly; this is purely a data-completeness  |
| `glow-worm-bioluminescence` | games | OK | BROKEN | STANDALONE | 0.95 | sonnet | Solar math is entirely a placeholder returning angle labels; the displayed times |
| `gregorian-julian-converter` | learning | OK | BROKEN | STANDALONE | 0.99 | haiku | Core logic is missing—this is not a deployment blocker, but a feature blocker. A |
| `guitar-chord-voicings` | audio | OK | PARTIAL | STANDALONE | 0.92 | sonnet | App boots and navigation works but is an incomplete stub: 33/35 chord combos sho |
| `guitar-string-note` | audio | WARN | PARTIAL | STANDALONE | 0.85 | haiku | Dead input is real: sideClick in tuner screen fires but playTone() fails silentl |
| `gyro-clock` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.85 | sonnet | Core gyro-clock rendering works (confirmed in screenshot); broken script srcs ar |
| `handwriting-notes` | audio | WARN | PARTIAL | STANDALONE | 0.92 | sonnet | App is fully functional except deleting a note crashes with ReferenceError; one- |
| `hangman-offline` | games | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Game loop works; scrollDown-during-game speaks undefined values — minor UX defec |
| `health-drink-quest` | games | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core drink-logging loop works; streak feature is a stub and header badge is stal |
| `heartbeat-counter` | audio | WARN | BROKEN | STANDALONE | 0.9 | haiku | Triple-handler collision breaks core tap-to-count flow. Mechanical fix required. |
| `herb-curing-timer` | fun | OK | PARTIAL | STANDALONE | 0.88 | haiku | Functional skeleton present but incomplete UX: no method selection, no visible c |
| `hexadecimal-color-names` | creative | OK | PARTIAL | STANDALONE | 0.92 | haiku | RGB conversion works correctly (lines 283-290); hex increment logic correct (lin |
| `hobby-plant-grow-game` | games | OK | BROKEN | STANDALONE | 0.95 | sonnet | Controls and navigation work; all promised game mechanics (visual growth, wiltin |
| `hobby-recipe-jumble` | fun | WARN | PARTIAL | STANDALONE | 0.78 | haiku | Game loop runs but core guessing mechanic is flawed—expects player to say cuisin |
| `horse-racing-sim` | games | OK | PARTIAL | STANDALONE | 0.9 | sonnet | Core PTT-accelerate mechanic unimplemented; PTT resets race instead; AI horses h |
| `human-body-facts` | learning | WARN | PARTIAL | STANDALONE | 0.75 | haiku | Contrast failure is the primary issue. Dead inputs likely stem from emulator moc |
| `hydration-alarm` | health | WARN | PARTIAL | STANDALONE | 0.72 | haiku | Health app with contrast and input bugs. Scroll is essential for interval adjust |
| `hydration-reminder-r1` | health | WARN | PARTIAL | STANDALONE | 0.9 | sonnet | Core logging+reminder loop works; bottle canvas is orphaned from screen layout a |
| `i-ching` | fun | OK | PARTIAL | STANDALONE | 0.9 | sonnet | Core shake-to-hexagram loop works but incomplete hexagram table means 40% of rea |
| `image-creator` | fun | WARN | BROKEN | NEEDS_GATEWAY | 0.88 | haiku | Otherwise logic flow is correct. The typo 'backend' vs 'gateway' is a show-stopp |
| `interval-timer-r1` | fun | WARN | PARTIAL | STANDALONE | 0.9 | sonnet | Timer counts internally but display freezes at initial workDuration; scroll conf |
| `invention-story` | games | WARN | PARTIAL | NEEDS_GATEWAY | 0.82 | sonnet | Core LLM story fetch wiring is correct; Browse-by-Era scroll logic is broken (de |
| `invisible-maze` | games | OK | PARTIAL | STANDALONE | 0.85 | sonnet | Core maze and movement logic solid; double-axis touch bug makes the invisible ma |
| `joke-api` | fun | WARN | PARTIAL | STANDALONE | 0.7 | haiku | Logic is correct but input wiring mismatch between bundle detection and actual a |
| `knife-angle` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.88 | sonnet | Core angle-guidance display works; speak() ReferenceError breaks voice feedback  |
| `language-coach` | learning | WARN | PARTIAL | NEEDS_GATEWAY | 0.55 | haiku | Architecture is sound (language selection → STT → translation → playback) but cr |
| `language-etymology` | learning | WARN | PARTIAL | STANDALONE | 0.6 | haiku | Core logic executes (screen transition, speak, index bounds) but UX is broken. S |
| `last-light` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.7 | haiku | Contrast fixes auto-fixable (e.g., #ccc or #ddd for text). Dead-input escalation |
| `legend-of-warren` | vision | WARN | PARTIAL | STANDALONE | 0.75 | haiku | Core gameplay loop works; player can navigate and trigger LLM narration. Contrac |
| `letter-blast-word` | games | OK | PARTIAL | STANDALONE | 0.9 | sonnet | Game loop, canvas render, timer, sideClick/longPressStart all work; the word-gam |
| `life-chapter` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.85 | haiku | Dead sideClick intentional (app is voice-first), but contrast fails WCAG AA. Wor |
| `life-dashboard` | vision | OK | PARTIAL | NEEDS_GATEWAY | 0.75 | sonnet | Core rating+radar flow is STANDALONE and correct; insight feature correctly gate |
| `life-pulse` | health | WARN | PARTIAL | NEEDS_OPENCLAW | 0.82 | sonnet | Core card-browsing and drill logic is correct; only the OC fetch stall prevents  |
| `lip-sync-battle` | games | WARN | PARTIAL | NEEDS_GATEWAY | 0.85 | sonnet | App is structurally correct but dead without gateway Spotify bridge; contrast an |
| `loan-tracker` | finance | WARN | PARTIAL | STANDALONE | 0.78 | haiku | Browse-by-scroll is broken (shifts instead of browsing). App will delete loans u |
| `marble-maze` | games | OK | BROKEN | STANDALONE | 0.95 | sonnet | Maze walls never render or collide due to nested-array vs flat-index mismatch; g |
| `math-drill` | learning | WARN | PARTIAL | STANDALONE | 0.8 | haiku | Core logic sound but scroll dead-input flagging is real—controls unavailable onc |
| `med-reminder` | fun | WARN | BROKEN | STANDALONE | 0.82 | opus | Health app: every voice cue and the voice add-med entry point throw (undefined s |
| `meditation-bell-r1` | wellness | WARN | BROKEN | STANDALONE | 0.92 | sonnet | setInterval accumulation bug in tick() makes the bell fire uncontrollably second |
| `meditation-timer-simple` | wellness | WARN | PARTIAL | STANDALONE | 0.75 | haiku | Timer logic functional but progress bar fills incorrectly and scroll is disabled |
| `meeting-timer` | fun | WARN | BROKEN | NEEDS_GATEWAY | 0.88 | haiku | Meeting timer logic is sound (lines 86-139 correctly track speaker advancement a |
| `memory-match-r1` | games | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core match loop is solid; flip counter display never updates mid-game, and promi |
| `memory-palace` | games | OK | PARTIAL | STANDALONE | 0.82 | sonnet | Place flow has a name-capture + list-growth bug making it store only one item wi |
| `memory-strength-test` | games | OK | PARTIAL | STANDALONE | 0.82 | sonnet | Core game loop logic is correct but input UX is broken for a device with no guar |
| `mental-health-911` | wellness | WARN | PARTIAL | NEEDS_GATEWAY | 0.88 | sonnet | Core crisis info (988 hotline) is hardcoded and visible; box breathing timer is  |
| `metronome-pro-r1` | fun | OK | BROKEN | STANDALONE | 0.92 | sonnet | Triple sideClick listener race immediately stops the metronome on first press; c |
| `minesweeper-r1` | games | OK | BROKEN | STANDALONE | 0.95 | sonnet | Core minesweeper loop (mine placement, flood-fill reveal, win/lose detection) is |
| `missile-command-r1` | games | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Core shoot/collide/gameover loop is sound but cities are invisible and difficult |
| `mood-predictor` | wellness | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Input flow is stuck after step 1; toggle-only steps (exercise/social/outdoor) ha |
| `moon-phase-calendar` | outdoor | WARN | PARTIAL | STANDALONE | 0.9 | sonnet | App boots and navigates correctly; moon phase names and canvas rendering are bot |
| `morse-chat` | audio | WARN | BROKEN | STANDALONE | 0.9 | sonnet | Core loop broken — morse input accumulates but decodeMorse/log push are unreacha |
| `motion-painter` | creative | OK | PARTIAL | STANDALONE | 0.85 | opus | Core tilt painting works standalone; both PTT features (save+clear) are dead due |
| `music-frequency-match` | audio | WARN | PARTIAL | STANDALONE | 0.75 | haiku | Core pitch-detection logic is correct (lines 304-317), but game control is broke |
| `mythology-daily` | fun | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core daily-story display works; scroll browsing loops back to same neighbor on r |
| `mythos-dm-r1` | fun | WARN | BROKEN | NEEDS_GATEWAY | 0.99 | haiku | Cannot boot; infra blocker. HP color (rgb(224,64,64) on #14110a) has contrast 4. |
| `name-picker` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.8 | haiku | No data blocker—once names added, app works. Contrast is auto-fixable CSS. STT d |
| `number-guessing` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.7 | haiku | Game design depends heavily on unverifiable STT + unshipped gateway backend. Cor |
| `olympic-records` | fun | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Core browse loop works for 2 stub records; the 'compare your time' centrepiece i |
| `orbit-tap` | games | OK | PARTIAL | STANDALONE | 0.85 | sonnet | Core tap-score loop works; target arcs orbit independently of planet visuals due |
| `orientation-keyboard` | audio | WARN | BROKEN | STANDALONE | 0.92 | sonnet | Core input loop is unfinished stub: scroll does not navigate, selectedLetter is  |
| `pain-log` | health | WARN | PARTIAL | NEEDS_GATEWAY | 0.7 | haiku | Core parse+storage logic correct but input routing broken; escalate to check dev |
| `pantone-hex-lookup` | fun | OK | PARTIAL | STANDALONE | 0.95 | sonnet | Mechanics (scroll, canvas swatch, screen transitions) work correctly but the Pan |
| `pantone-number-lookup` | fun | OK | BROKEN | STANDALONE | 0.95 | haiku | Core browse logic sound but data layer missing entirely; user sees same color fo |
| `party-dare-roulette` | games | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Core spin mechanic works but dare list is skeletal (3 items) and scroll confirm/ |
| `party-spin-wheel` | creative | OK | PARTIAL | STANDALONE | 0.82 | sonnet | Wheel renders and picks a winner but displays as oval due to missing canvas size |
| `password-strength-meter` | games | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Core strength logic is sound but toLowerCase() on transcript permanently breaks  |
| `periodic-quick-lookup` | learning | OK | PARTIAL | STANDALONE | 0.92 | haiku | Core lookup and display logic is correct. Data structure is incomplete—this is a |
| `pet-hamster-wheel` | fun | WARN | PARTIAL | STANDALONE | 0.75 | haiku | Energy system works; mood emoji changes (line 264); persistence functional. scro |
| `pet-tiny-companion` | fun | WARN | PARTIAL | STANDALONE | 0.9 | sonnet | Core pet loop and canvas render work; PTT play is broken by undefined speak() ca |
| `pet-virtual-fish` | outdoor | OK | PARTIAL | STANDALONE | 0.82 | sonnet | Core feed-grow-shrink loop works; timeMultiplier speed feature is wired to audio |
| `phantom-tap` | fun | OK | PARTIAL | NEEDS_GATEWAY | 0.82 | sonnet | Core game loop is solid and self-contained; main defects are missing auxiliary g |
| `philosophy-101` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.7 | haiku | Core logic works but dead inputs are false positives from init timing. Standalon |
| `photo-journal` | creative | WARN | PARTIAL | STANDALONE | 0.92 | sonnet | Photo capture works end-to-end but photos are never saved into journal entries — |
| `phrasebook` | fun | WARN | PARTIAL | STANDALONE | 0.75 | haiku | Core rendering logic is correct, but app is unusable without sideClick. Home scr |
| `plant-water-calc` | health | OK | PARTIAL | NEEDS_GATEWAY | 0.8 | haiku | Core calc logic is correct; multi-step form flows properly. Infra dependency (NE |
| `pocket-companion` | fun | OK | BROKEN | NEEDS_GATEWAY | 0.97 | sonnet | Single-character space in template literal at showScreen() breaks all screen tra |
| `pocket-compass` | outdoor | WARN | PARTIAL | STANDALONE | 0.92 | sonnet | Saved screen is unreachable — no scroll handler fires showScreen('saved') from h |
| `poem-generator` | creative | OK | PARTIAL | NEEDS_GATEWAY | 0.7 | haiku | Core LLM integration and poem generation logic is sound; only event handler atta |
| `pong-spin-battle` | games | OK | BROKEN | STANDALONE | 0.95 | sonnet | Core mechanic (alternating-turn paddle control) is wired but the turn variable i |
| `posture-timer` | health | WARN | PARTIAL | NEEDS_GATEWAY | 0.65 | haiku | Calibration logic solid but post-baseline monitoring broken in emulator. deadInp |
| `puzzle-block-rotation` | games | OK | BROKEN | STANDALONE | 0.97 | sonnet | App is a named stub — game screen shows only static 'Level 1 / Goal Height 5' la |
| `puzzle-light-switch` | games | OK | BROKEN | STANDALONE | 0.95 | sonnet | Core gameplay loop is unplayable: selection cursor never initializes and has no  |
| `puzzle-match-trio` | games | OK | BROKEN | STANDALONE | 0.88 | sonnet | Board renders and scroll/PTT navigation work, but the match-3 mechanic is unimpl |
| `puzzle-pipe-connect` | games | OK | BROKEN | STANDALONE | 0.97 | sonnet | Win condition checks for pipe chars that the rotation cycle never produces; game |
| `puzzle-sequence-logic` | games | OK | BROKEN | STANDALONE | 0.95 | sonnet | S.patternType never assigned; core guess-check is always wrong (default branch 2 |
| `puzzle-slider-shift` | games | OK | BROKEN | STANDALONE | 0.95 | sonnet | Puzzle starts solved every time, grid layout is broken, and the move-swap logic  |
| `r1-rogue-cards` | games | OK | PARTIAL | STANDALONE | 0.86 | opus | Playable battle loop but unloseable, Block is a no-op, and reward screen shows s |
| `rap-battle` | games | OK | PARTIAL | NEEDS_GATEWAY | 0.85 | sonnet | Logic skeleton is sound but the judge phase has a race that skips rounds on-devi |
| `recipe-modifier` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.85 | haiku | Control flow logic correct but broken by missing DOM element. Gateway-dependent  |
| `rental-yield-calc` | fun | OK | PARTIAL | STANDALONE | 0.8 | haiku | Core math is correct but runtime error in STT callback will prevent voice confir |
| `resin-exposure-chart` | creative | OK | PARTIAL | STANDALONE | 0.75 | haiku | App logic is structurally correct but physics model is wrong, making calculation |
| `reverse-alarm` | vision | WARN | PARTIAL | STANDALONE | 0.68 | haiku | Core snooze logic works; home→set-alarm transition broken (dead sideClick input) |
| `rgb-to-hsv` | fun | WARN | BROKEN | STANDALONE | 0.97 | sonnet | CMYK shows NaN on initial black state; HSV S/V values always display as 0 or 1 ( |
| `rhyme-finder-advanced` | fun | WARN | PARTIAL | STANDALONE | 0.62 | haiku | STT + lookup logic sound but toy data + UI/implementation mismatch. |
| `rhythm-tap-game` | games | OK | PARTIAL | STANDALONE | 0.82 | sonnet | Core tap loop is structurally sound but canvas size bug makes hitting notes unre |
| `river-length-rank` | fun | WARN | BROKEN | STANDALONE | 0.92 | haiku | Logic error: scroll navigation state (currentIndex) is tracked but never used in |
| `roast-machine` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.88 | haiku | Core roast logic works via buttons; PTT wiring bug (line 110 wrong context). Con |
| `roman-numerals` | fun | WARN | BROKEN | NEEDS_GATEWAY | 0.95 | haiku | Event handler scope bug blocks all user input. Contrast ratio 2.66 fails WCAG AA |
| `rune-wisdom` | fun | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core rune cast+browse loop works; PTT wisdom and double-click narrative are dead |
| `science-myth` | learning | WARN | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | Core myth/truth display works; quiz mode STT listening wired but contrast issues |
| `scrabble-word-checker` | games | WARN | PARTIAL | STANDALONE | 0.88 | sonnet | Core check/score logic is correct; word entry mechanism is broken (STT never hoo |
| `script-reader` | learning | WARN | PARTIAL | NEEDS_OPENCLAW | 0.88 | sonnet | All teleprompter logic is correctly implemented; PARTIAL only because the primar |
| `seasonal-event-calendar` | vision | WARN | PARTIAL | STANDALONE | 0.7 | haiku | Scroll navigation intended but display logic doesn't implement per-item renderin |
| `sensory-deprivation-lite` | fun | OK | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | Game loop logic is correct; status text contrast fail is fixable with CSS color  |
| `shape-sort-puzzle` | games | OK | BROKEN | STANDALONE | 0.95 | sonnet | Score never increments; no slots exist; tilt just rotates the whole board — core |
| `shipping-weight-calc` | games | OK | PARTIAL | STANDALONE | 0.95 | sonnet | Core cost math and STT service selection work; scroll field cycling is broken le |
| `shoe-size-convert` | fun | OK | BROKEN | STANDALONE | 0.99 | haiku | Lookup table structure is present but unused correctly; fix requires clarifying  |
| `sign-language-speller` | learning | OK | PARTIAL | STANDALONE | 0.95 | sonnet | Canvas blank on sign screen entry until first scroll; trivial one-line fix requi |
| `sign-learn` | learning | WARN | PARTIAL | STANDALONE | 0.82 | haiku | Dead-input flagging is false positive: scroll is intentionally disabled during q |
| `simon-says-r1` | games | OK | BROKEN | STANDALONE | 0.92 | sonnet | Core game loop is broken — player can watch the sequence but sideClick confirm g |
| `sleep-optimizer` | wellness | OK | PARTIAL | NEEDS_GATEWAY | 0.65 | haiku | App boots and renders but core sleep-logging is fake (always 7/7). Appears funct |
| `small-talk-pro` | fun | WARN | PARTIAL | NEEDS_GATEWAY | 0.78 | haiku | Script selection and display fully functional; roleplay backend incomplete. Cont |
| `snake-r1` | games | OK | PARTIAL | STANDALONE | 0.82 | opus | Solid standalone snake with correct loop/score/highscore, but apple y-range (28) |
| `sodium-intake-log` | fun | WARN | PARTIAL | STANDALONE | 0.85 | haiku | Core logic functional but meal recognition is brittle and would fail in real use |
| `song-writer` | creative | OK | PARTIAL | NEEDS_GATEWAY | 0.82 | sonnet | Core song-generation flow is architecturally correct but fragile: STT fetch has  |
| `space-invaders-r1` | fun | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Playable shoot-em-up but sound crashes on every shot and clearing all aliens lea |
| `spectograph-r1` | fun | WARN | PARTIAL | STANDALONE | 0.88 | sonnet | Two bugs: waveform array overread past frequencyBinCount (fftSize vs frequencyBi |
| `spin-catch` | fun | WARN | PARTIAL | STANDALONE | 0.92 | sonnet | Game loop and catch mechanics work; missing lose condition makes game infinite a |
| `spin-the-wheel` | fun | WARN | PARTIAL | STANDALONE | 0.82 | sonnet | Core spin-the-wheel loop works end-to-end; only defect is canvas default 300x150 |
| `sport-archery-aim` | games | WARN | BROKEN | STANDALONE | 0.88 | sonnet | Arrow scoring checks hit position only after arrow leaves the bottom of canvas,  |
| `sport-basketball-shot` | games | OK | BROKEN | STANDALONE | 0.92 | sonnet | Ball is permanently invisible due to canvas resolution mismatch; no scoring syst |
| `sport-dart-throw` | creative | WARN | BROKEN | STANDALONE | 0.92 | sonnet | Game renders and navigates correctly but the throw mechanic (PTT->STT->score ded |
| `sport-golf-swing` | games | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Core promised mechanic (accelerometer swing) is entirely absent from source; can |
| `sport-tennis-serve` | games | WARN | PARTIAL | STANDALONE | 0.9 | sonnet | App boots and scores work but tilt mechanic is a stub — core promise of skill-ba |
| `star-magnitude-scale` | audio | WARN | PARTIAL | STANDALONE | 0.75 | haiku | Missing speak() definition is a critical bug but easily fixed. Star data stubbed |
| `storyboard-gen` | games | OK | PARTIAL | STANDALONE | 0.95 | sonnet | Flow and STT wiring work; panel generation is a stub that ignores user input ent |
| `subscription-audit` | fun | OK | PARTIAL | NEEDS_GATEWAY | 0.75 | haiku | Core logic sound but blocked on unshipped infrastructure; emulator cannot verify |
| `sudoku-daily` | games | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Grid renders and all controls work; win detection is logically broken because th |
| `sun-angle-almanac` | outdoor | OK | BROKEN | STANDALONE | 0.97 | sonnet | All three core calculation functions are explicit stubs returning constants; the |
| `sun-tracker-r1` | outdoor | WARN | PARTIAL | STANDALONE | 0.88 | sonnet | Two arithmetic/parsing bugs corrupt the day-length display and sunrise/sunset ti |
| `sunrise-sunset-calendar` | outdoor | OK | BROKEN | STANDALONE | 0.95 | haiku | Trivial fix: integrate solar math library or API; current stubs make the entire  |
| `synonym-finder` | fun | WARN | PARTIAL | STANDALONE | 0.85 | haiku | App boots and renders but core synonym lookup is severely crippled by hardcoded  |
| `tamagotchi-r1` | fun | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core input controls work but Tamagotchi is missing time-based stat decay (the ge |
| `tarot-reading` | games | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core shake-draw-speak loop works standalone; LLM deeper-insight feature is inten |
| `tempo-sync` | fun | OK | BROKEN | NEEDS_GATEWAY | 0.95 | sonnet | Handler overwrite in init() kills all user inputs; two-line fix restores full fu |
| `the-algorithm` | fun | OK | BROKEN | STANDALONE | 0.91 | haiku | Logic is sound but input handlers are reversed vs. documented UI hints. Simple 2 |
| `tide-time-reference` | fun | OK | PARTIAL | STANDALONE | 0.8 | haiku | Navigation and screen logic fully functional, but data model incomplete; users c |
| `tie-dye-pattern` | creative | OK | PARTIAL | STANDALONE | 0.9 | sonnet | Pattern screen opens blank on every visit; requires first scroll to render; canv |
| `tilt-keyboard` | audio | OK | PARTIAL | STANDALONE | 0.78 | sonnet | Core letter-selection loop works but tilt-vs-rotate mismatch means stated UX (ti |
| `time-capsule` | wellness | OK | BROKEN | NEEDS_GATEWAY | 0.9 | opus | Renders fine but every input is dead, speak() throws, and no voice is ever recor |
| `time-until-event` | fun | WARN | PARTIAL | STANDALONE | 0.92 | sonnet | Countdown logic and display are correct; STT-only entry path is broken for natur |
| `timezone-business-hours` | fun | WARN | PARTIAL | STANDALONE | 0.85 | haiku | Scroll inputs work as designed; core bug is timezone-aware business-hours calcul |
| `timezone-offset-chart` | creative | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Canvas blank on entry is the main UX failure; offset math bug makes the chart la |
| `timezone-world` | fun | WARN | BROKEN | NEEDS_GATEWAY | 0.98 | haiku | Event listener target is wrong (document vs window). Fix is 1-line mechanical ch |
| `tip-calculator-voice` | finance | WARN | PARTIAL | NEEDS_GATEWAY | 0.65 | haiku | Core parse logic works but result never shown to user. Requires backend gateway. |
| `tower-stacker-r1` | games | OK | BROKEN | STANDALONE | 0.92 | sonnet | Core stacking loop is structurally broken: blocks disappear immediately due to i |
| `trail-notes` | audio | WARN | PARTIAL | NEEDS_GATEWAY | 0.72 | haiku | App records/plays notes correctly, but UI navigation is incomplete (scroll can s |
| `tremor-filter-typer` | creative | WARN | BROKEN | STANDALONE | 0.97 | sonnet | Keyboard canvas is intentionally blank (empty renderKeyboard stub); only 3 keys  |
| `trivia-quiz` | games | WARN | BROKEN | STANDALONE | 1 | haiku | Critical bug: scrollUp/scrollDown intentionally dead (app uses pointerdown on an |
| `uuid-generator-r1` | fun | WARN | PARTIAL | STANDALONE | 0.92 | sonnet | UUID generation logic is correct but canvas text is invisible due to missing fil |
| `vinyl-cut-measurer` | fun | OK | PARTIAL | STANDALONE | 0.78 | haiku | Core math correct. Scroll wiring works for manual width/height adjustment. But S |
| `visual-alarm` | vision | WARN | PARTIAL | STANDALONE | 0.88 | sonnet | Core strobe loop works; rate adjustment works; missing time-setting UI contradic |
| `vocab-quiz` | games | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Core quiz loop works; broken UX promise — quiz-screen PTT marks correct instead  |
| `voice-chess` | games | OK | BROKEN | NEEDS_GATEWAY | 0.95 | sonnet | Chess board renders correctly but the game loop is a stub — moves are logged but |
| `warren-keep` | games | OK | PARTIAL | STANDALONE | 0.82 | sonnet | Core roguelike loop works but multi-room traversal is unimplemented — stair gati |
| `whack-a-mole-r1` | games | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core loop and screen flow work but reticle x/hit-zone mismatch makes whacking ne |
| `windows-xp-startup` | creative | OK | PARTIAL | STANDALONE | 0.88 | sonnet | Chime wiring is correct; only the canvas size default causes the splash animatio |
| `word-ladder-ai` | games | WARN | PARTIAL | STANDALONE | 0.82 | sonnet | Core word-ladder logic is solid and fully offline; STT-only input is intentional |
| `word-ladder-solver` | games | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Core loop and controls work; single missing length-check produces invalid word n |
| `word-lookup` | games | WARN | PARTIAL | STANDALONE | 0.95 | sonnet | One-character variable name typo (defPos vs posDiv) breaks definition rendering; |
| `work-day-counter` | fun | WARN | PARTIAL | STANDALONE | 0.8 | haiku | Core logic functional but % calculation has bug; date input workflow design uncl |
| `zen-koan` | fun | OK | PARTIAL | STANDALONE | 0.92 | sonnet | Koan browser and 3-min timer work; insight LLM feature is permanently disabled b |

## DEAD — 3

| slug | category | emu | functional | infra | conf | by | note |
|---|---|---|---|---|--:|---|---|
| `rabbitemon` | games | FATAL | PARTIAL | STANDALONE | 0.82 | opus | Solid, fully-built creature collector/battler; one real crash bug: scroll-up in  |
| `steampunk-dm-r1` | fun | FATAL | WORKS | NEEDS_GATEWAY | 0.92 | haiku | All inputs are properly wired; they are dead because the app is purely LLM-drive |
| `western-dm-r1` | fun | FATAL | WORKS | NEEDS_GATEWAY | 0.88 | haiku | LLM-dependent game with correct state machine; emulator's dead-input harness inc |


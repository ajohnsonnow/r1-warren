# Remediation Backlog — 2026-06-29

173 apps need fixes (FIX + DEAD). Sorted by severity.

| slug | grade | sev | auto-fix | summary | evidence |
|---|---|---|:-:|---|---|
| `puzzle-block-rotation` | FIX | critical |  | Entire game mechanic is unimplemented stub. Needs: block shape definitions, board grid sta | index.html:297-299 startGame() is an empty stub ('// Impleme |
| `music-frequency-match` | FIX | high | Y | Two fixes required: (1) replace oscillator-fed analyser with getUserMedia microphone strea | index.html:343-347 longPressEnd handler is syntactically cor |
| `shape-sort-puzzle` | FIX | high |  | Game is a visual shell: no puzzle mechanic implemented. Needs slot/target positions, shape | startGame() (index.html:238-245) places 16 random emoji shap |
| `tremor-filter-typer` | FIX | high |  | renderKeyboard() must draw a full QWERTY layout on the canvas; handleTap() key map must ma | index.html:338-343 renderKeyboard() is a stub — only ctx.cle |
| `voice-chess` | FIX | high |  | makeMove() is a stub — it logs moves and toggles turn but never applies piece moves to FEN | index.html:146-162 makeMove() accepts any STT string and onl |
| `2048-r1` | FIX | medium | Y | canMove() must also return true when any grid cell is 0 (empty); add emptyCells check befo | merge() at index.html:241-271 correctly slides/merges tiles  |
| `affirmation-alarm` | FIX | medium | Y | Contrast ratio 1.93 on 5 button labels (white on #2ed573 green) fails WCAG AA (need 4.5:1) | index.html:79-88 affirmations array defined; 113-121 checkAl |
| `allergy-log` | FIX | medium | Y | Replace 4 bare speak(...) calls (lines 117,124,130) with R1.speak(...) to stop ReferenceEr | STT->log loop persists+renders (index.html:104-120 saveLog u |
| `ancestor-wisdom` | FIX | medium |  | Fix scroll navigation: track currentIndex separately and update it in handleScrollDown/Up  | displayQuote() lines 124-136 correctly picks a day-based quo |
| `anxiety-aid` | FIX | medium | Y | (1) All three scroll/long-press inputs flagged dead despite being wired in lines 146-166—l | lines 65-69: techniques array with 3 entries; lines 71-77: s |
| `astro-daily` | FIX | medium | Y | The 'full reading' feature (second PTT press) is permanently disabled by if (false) at lin | generateDailyReading() (index.html:156-192) correctly produc |
| `avatar-forge` | FIX | medium |  | Core flow works (capture→generating→result screens) but relies on unshipped backend for ac | index.html:148-152 receives onPluginMessage with cameraFrame |
| `battleship-r1` | FIX | medium |  | Add CSS for .hit (e.g. background:#c8705a) and .miss (e.g. background:#2a3a5a) so shot his | Hit/miss CSS classes are never defined (index.html:126-133 o |
| `bedtime-story` | FIX | medium | Y | Fix chapter advance: R1.sideClick should check state.phase and call nextChapter() when pha | Chapter advance wired incorrectly: index.html:200 sets R1.si |
| `birthstone-finder` | FIX | medium |  | Scroll handlers must call showScreen('birthstone') on first scroll (or any scroll) so the  | showScreen() is defined (index.html:279) but never called; s |
| `blood-pressure-log` | FIX | medium |  | Add live systolic/diastolic display to home screen; provide a way to INCREASE diastolic (c | Logging+persistence work (index.html:254-268,310-313) and ge |
| `bmi-interactive` | FIX | medium | Y | Scroll controls height only; weight adjustment missing. Description says 'scroll to set he | index.html:302-304 calculateBMI() formula is correct (metric |
| `book-club` | FIX | medium |  | Core flow (capture book, ask Q, capture A, display) works in emulator. LLM calls will fail | index.html:251-269 startNewDiscussion() initializes state; i |
| `book-pages-tracker` | FIX | medium |  | Cold-start book creation broken: scrollUp/scrollDown cannot add first book. Either add an  | index.html:329-349 handles STT 'page' input correctly, but c |
| `breath-metronome-biofeedback` | FIX | medium |  | Breath detection threshold inverted: fires at gravitational rest (9.8-10.2 m/s²) rather th | UI navigation and scroll-to-adjust-rate work correctly (inde |
| `breathing-pattern-timer` | FIX | medium |  | Implement pattern-specific phase timing in animateBreath(): 4-7-8 = 4s inhale / 7s hold /  | index.html:289-310: animateBreath() oscillates a canvas circ |
| `broadcast-color-check` | FIX | medium |  | scrollUp/scrollDown only increment/decrement S.rgb[0] (red); add a channel-selector so use | scrollUp/scrollDown only mutate S.rgb[0] (red channel) at in |
| `calorie-voice` | FIX | medium | Y | Increase color contrast for #cal-label (line 21) and .hint (line 28). Current browns too d | Lines 99-101: LLM call with structured prompt requesting CAL |
| `calories-burned-estimate` | FIX | medium | Y | (1) Fix formula: change '/ 200' to nothing — use MET * weight * duration for total kcal (l | Fix succeeded: scroll handlers now use S.field integer state |
| `campfire-timer` | FIX | medium |  | All four inputs are actually used (startSession via sideClick on line 127, endSession via  | Lines 49-62 (audio alert function), 70-88 (updateDisplay che |
| `checkers-r1` | FIX | medium |  | AI is random-only (no minimax/difficulty levels); mandatory jump enforcement missing; desc | Board init correct (index.html:221-237). Move/jump validatio |
| `cocktail-fallback` | FIX | medium | Y | Implement scrollUp/scrollDown handlers to cycle through filtered substitutions (line 277–2 | index.html:295 captures STT transcript correctly; line 256 f |
| `compliment-lab` | FIX | medium | Y | Line 391 uses R1.sendToLLM (private helper, may not exist) instead of window.creation.send | Lines 365-377 handle sideClick to start describe screen and  |
| `concept-art` | FIX | medium |  | App shows UI flow correctly but image generation call is missing; needs backend integratio | index.html:118-140 define render() flow: captures STT (line  |
| `conversation-depth` | FIX | medium | Y | Line 425: Add defensive split validation. Change `const [question, hint] = response.split( | selectTopic() (line 404) and selectLevel() (line 412) naviga |
| `cornell-notetaker` | FIX | medium | Y | In stopRecording() (index.html:400-407) remove pendingMode=null; let the sttEnded branch o | index.html:347-385 onPluginMessage dispatcher is now a singl |
| `countdown-timer-pro` | FIX | medium | Y | Add requestAnimationFrame loop to decrement remaining time and update progress bar display | lines 336-354 parse STT duration and store endTime; line 345 |
| `daily-wallpaper` | FIX | medium |  | App description promises 'custom wallpaper' generation but only displays mood-mapped emoji | index.html:110-116 (sttEnded handler captures mood transcrip |
| `decibel-meter` | FIX | medium |  | sideClick is wired but flagged dead by harness; likely emulator's sideClick event not firi | devicemotion listener (line 52-79) captures accelerometer x/ |
| `dialogue-writer` | FIX | medium |  | Core dialogue generation logic works in emulator with fallback; real device blocked by uns | index.html:99-119 generateDialogue() sends prompt to LLM at  |
| `drum-circle` | FIX | medium |  | Fix 4 missing script 404s (use shared/ paths or remove); fix practice scoring logic (nextB | Pattern visualization draws correctly (index.html:127-163);  |
| `drum-machine` | FIX | medium |  | Add Web Audio API synthesis fallback (OscillatorNode/noise bursts per drum type) so the se | Sequencer tick engine (index.html:891-913), cell toggle (ind |
| `ear-trainer` | FIX | medium | Y | Fix contrast: Score/Streak text (rgb(106,106,106) on rgb(10,10,12)) needs lighter foregrou | Lines 73-77: playInterval() generates two notes at semitone  |
| `email-master` | FIX | medium | Y | Contrast ratio 3.87 (rgb(236,72,153) on rgb(42,42,78)) is below WCAG AA 4.5:1. Pink button | Lines 47-110: generateEmail() maps voice input to template t |
| `empathy-trainer` | FIX | medium |  | Contrast issue: hint text 'Press PTT to respond with your voice' (rgb(127,116,121) on rgb( | Lines 365-373: loadScenarios() populates S.scenarios array w |
| `escape-room-r1` | FIX | medium |  | Fix regex at line 65: replace `/{[^}]+}/` with a proper JSON extraction (e.g., find first  | Game loop logic (timer lines 82-102, attempt tracking lines  |
| `eulogy-writer` | FIX | medium | Y | Contrast fail on MEMENTO MORI (ratio 4.24 vs WCAG AA 4.5 minimum): change #9b59b6 to light | Lines 161-216: onPluginMessage handles STT (line 162) and LL |
| `fitness-situp-counter` | FIX | medium |  | checkMovement() lacks debounce/phase state machine: one situp fires many rep++ calls. Add  | checkMovement() at index.html:352-366 fires every 100ms and  |
| `focus-flow` | FIX | medium |  | Add Web Audio API fallback (OscillatorNode for binaural tones, AudioBufferSourceNode brown | Timer tick/countdown logic correct (index.html:1116-1132); P |
| `fractal-dj` | FIX | medium |  | App is permanently idle without OpenClaw Spotify skill. Consider adding a demo/simulation  | index.html:1722-1730 enterIdleFractal() sets deterministic f |
| `gyro-clock` | FIX | medium | Y | Remove or stub the 4 non-existent external script references (r1-stats-engine.js, r1-backe | index.html:79 compass->hourAngle correct; index.html:90 tilt |
| `health-drink-quest` | FIX | medium |  | Streak counter never advances (no date logic); always shows 0 days. drinks-badge header el | logDrink() at index.html:306 correctly increments S.drinksLo |
| `herb-curing-timer` | FIX | medium |  | Add UI to select room-temp vs bundled method (e.g., longPress toggles method). Modify star | Lines 246-251 define herb database with name, roomTempTime,  |
| `hexadecimal-color-names` | FIX | medium | Y | getColorName() missing a comprehensive color-name lookup table (e.g., X11 or CSS color nam | Lines 345-350 incrementHex correctly adjusts R/G/B channels; |
| `hobby-recipe-jumble` | FIX | medium | Y | Guess logic checks cuisine type, not recipe name; only 3 recipes in pool; scrollDown is em | Lines 248-253 define only 3 recipes (tiny dataset). Lines 28 |
| `horse-racing-sim` | FIX | medium |  | sideClick during active race should boost S.horses[0].speed or position rather than callin | Race loop (index.html:332-343) advances AI horses with rando |
| `human-body-facts` | FIX | medium | Y | Contrast ratio 2.33 on hint text fails WCAG AA (line 21 hint). Fix: change #5a4a50 to high | index.html:47-57 fact() calls R1.sendToLLM() for system[si], |
| `i-ching` | FIX | medium |  | Add the missing 26 hexagram entries to the HEXAGRAMS table (only 38 of 64 are defined; 26  | index.html:146-156 addLine() builds 6-bit code; index.html:1 |
| `interval-timer-r1` | FIX | medium |  | Fix inverted scroll phase guard (change !== 'work' to a pre-start flag); fix updateDisplay | startTimer() (index.html:287) tracks remainingTime locally b |
| `invention-story` | FIX | medium | Y | (1) Fix Browse-by-Era scroll: the scrollDown/scrollUp handlers must navigate the era list  | index.html:107-118 fetchInventionStory sends prompt via wind |
| `invisible-maze` | FIX | medium |  | Touch handler applies both X and Y delta per tap (index.html:199-203); split into two sepa | Maze generation (index.html:83-97) and movement logic (index |
| `joke-api` | FIX | medium | Y | Three dead inputs flagged (sideClick, scrollDown, scrollUp) but code shows they are bound  | fillCache (lines 37-44) fetches 3 jokes from public API; sho |
| `knife-angle` | FIX | medium |  | Define speak() function (wrap window.R1.speak or window.speechSynthesis, or no-op graceful | Angle math correct: index.html:251-252 atan2(x,y)*180/PI+90. |
| `language-etymology` | FIX | medium |  | Redesign screen to show one word at a time; make scrollUp/scrollDown advance through words | Lines 192-200: word database with 2 entries (book, computer) |
| `letter-blast-word` | FIX | medium |  | checkWord() scores per-letter but description promises word-formation; S.dictionary is ini | checkWord() (index.html:282-288) only checks if a single let |
| `life-chapter` | FIX | medium | Y | Fix low-contrast hint text (rgb(85,85,85) → rgb(150,150,150) or higher). Core logic works  | index.html:239-244: window.creation.sendMessage() calls LLM  |
| `life-dashboard` | FIX | medium |  | Remove or create the 4 phantom script imports (r1-stats-engine.js, r1-backend-client.js, r | index.html:178-241 drawRadarChart() correct radar math; inde |
| `life-pulse` | FIX | medium | Y | ocReceive timeout of 45s causes emulator to hang on loading; add Promise.race with a short | Card navigation logic correct (index.html:1165-1202); stub f |
| `lip-sync-battle` | FIX | medium |  | Add a demo/fallback track so the game is usable standalone; fix Score Me button contrast ( | index.html:88-94 — entire track/BPM/lyrics flow gated on gat |
| `marble-maze` | FIX | medium |  | Fix levels[].walls data structure: flatten to [x1,y1,x2,y2,...] OR update draw loop to rea | index.html:36-39: levels[].walls stores nested arrays [[x1,y |
| `math-drill` | FIX | medium | Y | Fix hint text contrast ratio 2.48 (line 27: rgb(74,84,95) on rgb(10,16,20)); scroll events | Line 41-50 generates problems by difficulty; line 70-81 chec |
| `meditation-bell-r1` | FIX | medium |  | Replace setInterval-inside-tick with a single setInterval assigned before tick() calls; st | tick() at index.html:339 calls setInterval(tick,1000) on eve |
| `memory-palace` | FIX | medium |  | Two logic bugs: (1) item name never stored before LLM call fires, response handler uses wr | Place/Recall buttons wired at index.html:172-195. STT flow w |
| `memory-strength-test` | FIX | medium |  | Replace text-input answer entry with scroll-wheel digit selection (scroll to cycle 0-9 per | index.html:256-282 startGame/checkAnswer loop is correct; se |
| `mental-health-911` | FIX | medium | Y | Call startBoxBreathTimer() when box breathing technique becomes active (in showTechnique() | 3 screens fully implemented (index.html:346-462). sideClick  |
| `missile-command-r1` | FIX | medium |  | Fix bases drawn at y=280 on a <=256px canvas (use canvas.height-2 instead of hardcoded 280 | Game loop, collision detection, and scoring work correctly ( |
| `moon-phase-calendar` | FIX | medium |  | Replace month-relative phase algorithm with a proper synodic-cycle calculation anchored to | getMoonPhase() at index.html:258-265 computes daysSinceNew a |
| `morse-chat` | FIX | medium |  | Fix commit logic in longPressEnd: remove the trailing-space append pattern and instead tra | index.html:348-358: after each longPressEnd the dot/dash is  |
| `motion-painter` | FIX | medium |  | Rewire PTT: replace window.onPluginMessage=fn/msg.event with window.addEventListener('side | Tilt painting correctly wired: devicemotion->handleMotion mo |
| `mythology-daily` | FIX | medium |  | Fix scroll index tracking: introduce a currentIndex variable updated by handleScrollDown/U | index.html:119-136 date-based story selection and display wo |
| `number-guessing` | FIX | medium |  | All 3 inputs dead. sideClick should trigger STT listen, but emulator mocks may block. Scro | Lines 52-84: pickSecret() initializes secretNumber, currentG |
| `olympic-records` | FIX | medium |  | Fix STT capture flow (PTT on home should start STT, not navigate; navigate on sideClick af | Record browsing works (index.html:318-334 scroll handlers ca |
| `party-dare-roulette` | FIX | medium |  | Expand dare list from 3 to a real party set (~30+); implement scrollUp=complete/scrollDown | index.html:257 random dare pick works; index.html:207-213 on |
| `pet-hamster-wheel` | FIX | medium |  | App expects bidirectional scroll (accel left/right) but scrollDown dead in emu signals pos | index.html:267-313 sideClick starts session; scrollUp/scroll |
| `phantom-tap` | FIX | medium |  | 4 gateway JS scripts (r1-stats-engine.js, r1-backend-client.js, r1-tipjar.js, r1-gamificat | index.html:86-96 generates 5 hidden buttons; :127-147 checks |
| `photo-journal` | FIX | medium | Y | saveEntry() at line 630 omits 'photo: S.currentPhoto' from the entry object; add 'photo: S | saveEntry() at index.html:630-645 builds entry object with i |
| `plant-water-calc` | FIX | medium | Y | Contrast ratio 3.28:1 on buttons (white on teal #16a085) below WCAG AA 4.5:1; also depends | Lines 36-46: plants/soils/sizes arrays and 3D frequencies ar |
| `pocket-compass` | FIX | medium | Y | Add scrollDown handler on home/compass screens to navigate to saved screen, matching the h | Compass draw logic (index.html:316-387) is correct; heading- |
| `pong-spin-battle` | FIX | medium |  | Add turn-switching logic: after each scroll input fires, toggle S.playerTurn between 1 and | S.playerTurn initialized to 1 (line 189) and never toggled a |
| `posture-timer` | FIX | medium |  | Dead devicemotion input after baseline calibration suggests event listener not persisting  | Lines 97-130 setBaseline() averages 10 devicemotion readings |
| `r1-rogue-cards` | FIX | medium |  | Add enemy-attack/lose path (decrement playerHp + game-over->restart with fresh deck), impl | Loop works (drawHand 344, playCard Attack reduces enemyHp 36 |
| `rabbitemon` | DEAD | medium |  | Clamp/modulo the route index at line 969 (e.g. ((S.worldPos.y % ROUTES.length)+ROUTES.leng | Full game loop is implemented and correct (starter pick 1040 |
| `rap-battle` | FIX | medium | Y | Fix double nextRound() call in judgeRound(): remove the unconditional setTimeout at line 1 | Core loop correct (index.html:62-162); round/score/win logic |
| `recipe-modifier` | FIX | medium | Y | Missing #substitutions element in HTML; line 215 tries to populate non-existent DOM node.  | Lines 110-181: substitutionLibrary fully defined with 6 modi |
| `rental-yield-calc` | FIX | medium | Y | Line 393: yieldPercentage undefined in onPluginMessage. Recalculate before speak: const yi | Calculation at line 311-312 correct: yieldPercentage = (S.re |
| `resin-exposure-chart` | FIX | medium | Y | 3 issues: (1) sideClick on settings must cycle resin types through a predefined array and  | Formula fixed at index.html:297 — now correctly `3600 * S.th |
| `rgb-to-hsv` | FIX | medium |  | Fix rgbToCmyk to guard k===1 (return {c:0,m:0,y:0,k:100}); multiply hsv.s and hsv.v by 100 | Three compounding defects: (1) index.html:336-340 rgbToCmyk  |
| `rhyme-finder-advanced` | FIX | medium |  | (1) Replace mock database with real rhyme API or comprehensive word list. (2) Either remov | Lines 325-344 define findRhymes() and mock getRhymes() with  |
| `rhythm-tap-game` | FIX | medium |  | Fix canvas intrinsic dimensions: on startGame and on resize set canvas.width = canvas.offs | Game loop (index.html:266-292) and scorePoints (index.html:3 |
| `river-length-rank` | FIX | medium | Y | Scroll handlers update currentIndex but updateRiversDisplay() ignores it and renders full  | index.html:212 data bug: S.rivers[0].length = 6 (should be ~ |
| `roast-machine` | FIX | medium | Y | Line 110 should be window.addEventListener('sideClick', ...) not document.addEventListener | index.html:72-88 generateRoast() calls window.creation.sendM |
| `rune-wisdom` | FIX | medium |  | Wire sideClick and doubleSideClick LLM prompts to window.creation.sendMessage (remove the  | Shake detection (index.html:129-137), castRunes/displaySprea |
| `science-myth` | FIX | medium | Y | Fix contrast ratios (MYTH/TRUTH text to bg, button text to bg meet WCAG AA 4.5:1); verify  | Lines 77-88 hardcoded myth/truth pairs; displayMyth (99-108) |
| `scrabble-word-checker` | FIX | medium |  | Wire STT: call startSTT() on sideClick and handle CreationVoiceHandler result to set S.wor | updateDisplay() at index.html:314-327 correctly checks dicti |
| `seasonal-event-calendar` | FIX | medium | Y | updateCalendarDisplay renders entire event list every frame, ignoring currentIndex. Should | Lines 194-206: events array hardcoded with 10 dates; updateC |
| `sensory-deprivation-lite` | FIX | medium | Y | Low contrast on status text 'Close your eyes. Listen...' (ratio 3.66; lines 33-66 show #66 | index.html:117-137 playPattern() generates and plays tone se |
| `shipping-weight-calc` | FIX | medium |  | scrollIndex never increments; add a tap/click or sideClick cycle to advance the active fie | calculateCost() line 296-306 correctly computes cost from ra |
| `simon-says-r1` | FIX | medium |  | Fix sideClick confirm guard: track selected quadrant in S.selectedQuadrant (already mainta | index.html:330 sideClick confirm checks `S.playerSequence.le |
| `snake-r1` | FIX | medium |  | Fix vertical coordinate mismatch: derive grid rows from actual canvas height (~24) or clam | Full loop works (move/eat/grow/die index.html:253-296, growt |
| `sodium-intake-log` | FIX | medium |  | Meal database is too small (only 3 entries). Must expand sodiumData object or call a nutri | index.html:284-293 sideClick handler starts STT & showScreen |
| `song-writer` | FIX | medium |  | Add try/catch around recordTheme() fetch so network failure sets a default theme instead o | buildSong() at index.html:181 POSTs to /api/llm and parses J |
| `space-invaders-r1` | FIX | medium | Y | Fix audio context bug (use new AudioContext() not canvas ctx); add wave-clear detection to | Game loop, movement, and firing all wire correctly (index.ht |
| `spectograph-r1` | FIX | medium |  | Fix drawWaveform to iterate i<analyserNode.frequencyBinCount (not fftSize) to avoid Uint8A | index.html:241 drawWaveform iterates i<analyserNode.fftSize  |
| `spin-catch` | FIX | medium |  | endGame() is never called; add a miss counter (items that escape radius 100 without being  | endGame() defined at index.html:409 but never called anywher |
| `sport-tennis-serve` | FIX | medium |  | Wire accelerometer (DeviceMotionEvent or R1 accel bridge) to replace Math.random() power/a | index.html:280-281 serve power/accuracy are Math.random() on |
| `star-magnitude-scale` | FIX | medium | Y | BUG 1: Line 201 calls speak('Star Magnitudes ready...') but speak() is never defined as a  | Lines 142-179: showStar() renders star data correctly (lines |
| `storyboard-gen` | FIX | medium |  | Panel content is placeholder: S.story transcript is captured but never used; panels always | generateStoryboard() lines 156-165 builds 4 panels with hard |
| `subscription-audit` | FIX | medium |  | Add offline fallback mode or hardcoded sample subscriptions for offline testing; document  | Lines 47-62 parse subscription name/cost correctly; lines 64 |
| `sudoku-daily` | FIX | medium |  | Store a separate answers[] array alongside puzzles[] with the complete solution; update ch | checkSolved() at index.html:267-270 compares S.grid[i] !== S |
| `sun-tracker-r1` | FIX | medium | Y | Fix formatDayLength: divide daylight_duration by 3600 before floor/round (line 590). Fix f | index.html:617-635 geocode+sun fetch correct; index.html:589 |
| `tamagotchi-r1` | FIX | medium |  | Add setInterval stat-decay loop (hunger/happiness/energy drain over time); call drawTamago | Controls feed (scrollUp:341), play (scrollDown:352), rest (l |
| `tarot-reading` | FIX | medium |  | Side-button 'explore deeper' LLM path is hard-disabled (if(false) at line 193); wire to wi | Shake-to-draw loop fully implemented (index.html:144-175): d |
| `tide-time-reference` | FIX | medium | Y | tideData incomplete: only New York populated, 9 locations have no tide entries—results in  | Lines 231-235: screen switching works; Lines 280-305: sideCl |
| `tilt-keyboard` | FIX | medium |  | (1) Replace 'rotate' listener with DeviceMotion/accelerometer for actual tilt-based row se | index.html:261-269 subscribes 'rotate' (scroll-wheel dial ev |
| `time-until-event` | FIX | medium |  | STT date parser (index.html:345) only accepts ISO YYYY-MM-DD; extend regex/NLP to parse na | Countdown math (index.html:258-263) is correct. Canvas progr |
| `timezone-business-hours` | FIX | medium | Y | Business-hours logic uses UTC hours (line 279) instead of city-local hours. Must extract h | Lines 264-268: Only 2 cities in array. Lines 270-296: scroll |
| `timezone-offset-chart` | FIX | medium | Y | Call drawTimezoneChart() inside showScreen() when navigating to timezone screen (index.htm | drawTimezoneChart() is never called when showScreen('timezon |
| `tip-calculator-voice` | FIX | medium | Y | Missing LLM response handler to display calculation result. Contrast ratio 3.45 fails WCAG | index.html:56-59 sends STT to LLM via window.creation.sendMe |
| `trail-notes` | FIX | medium | Y | Contrast fails on buttons (3.28:1, below WCAG AA 4.5:1); scroll inputs don't integrate mea | index.html:44-58 (onPluginMessage STT handler wires transcri |
| `uuid-generator-r1` | FIX | medium | Y | Add ctx.fillStyle='#c0d0f0' before fillText calls in drawCanvas(); set explicit canvas wid | index.html:117-138 drawCanvas() never sets ctx.fillStyle bef |
| `vinyl-cut-measurer` | FIX | medium |  | STT handler only extracts width from transcript, never height; user must manually scroll t | index.html:274-279 updateDisplay() correctly converts width* |
| `warren-keep` | FIX | medium |  | Add room-switching logic: when hero walks near corridor/adjacent room boundary, update S.c | Game loop, FOV, enemy AI, combat, pickups, shop, death/win a |
| `whack-a-mole-r1` | FIX | medium |  | Fix reticle hit-detection x-axis (use reticle x or center all moles at x=120 and draw reti | Reticle drawn at x=10 (index.html:212-214) but hit detection |
| `word-lookup` | FIX | medium | Y | index.html line 624: rename `defPos` to `posDiv` to fix ReferenceError that silently drops | index.html:624 uses undeclared variable `defPos` inside show |
| `work-day-counter` | FIX | medium |  | Fix percentComplete formula (line 297); clarify date input format (natural language vs. IS | index.html:296-297: percentComplete formula is mathematicall |
| `zen-koan` | FIX | medium |  | Remove `if (false)` guard at index.html:198 and wire recordInsight() to window.creation.se | Koan display (index.html:92-103, 115-121) and meditation tim |
| `art-daily` | FIX | low | Y | Contrast ratio 2.22 on hint text (#5a4830 on #100d0a); recommend brighten hint to ~#7a6050 | Lines 38-62: load() function fetches from artic.edu API with |
| `aspect-ratio-scaler` | FIX | low | Y | (1) Add scrollDown binding to adjust height when a 'focus' toggle cycles between width/hei | GCD simplification correct (index.html:293-297); sideClick→i |
| `binaural-lab` | FIX | low |  | Implement or remove the longPressStart stub (index.html:247-249); add a no-gateway fallbac | startSession (index.html:160-204) creates stereo Web Audio o |
| `boiling-point-altitude` | FIX | low | Y | Fix misleading hint 'scroll = unit'; add unit-toggle input (e.g. parse 'meters'/'feet' in  | Fix succeeded: index.html:273-288 now uses barometric formul |
| `bubble-level-game` | FIX | low | Y | moveTarget() must constrain target center to within bubble-reachable radius (~85px from ca | index.html:69-106 updateBubble correctly moves bubble via de |
| `calm-engine` | FIX | low | Y | Fix broken template literal on lines 1033-1041 (color should be a computed value not a str | Full loop wired correctly: startListening (index.html:1143), |
| `card-flip-memory` | FIX | low | Y | Two low-severity bugs: (1) Guard updateHighScores() in scroll handlers with if(S.screen=== | Fix confirmed: index.html:285 guard changed from `S.selected |
| `color-temperature-ref` | FIX | low | Y | Fix tempToRGB blue channel: for temp<=6500 the formula should handle temp<1900 clamp and u | index.html:286-306: drawColorSwatch calls tempToRGB, but lin |
| `compass-r1` | FIX | low | Y | speak() fires on every compass tick (line 250) instead of on PTT press — wire sideClick on | index.html:293 R1.startCompass fires updateCompass on every  |
| `compound-magic` | FIX | low | Y | Fix four script src paths (remove bare filenames or prefix with ../../shared/); update sta | calculateCompound() at index.html:56-63 uses correct FV form |
| `crossword-mini` | FIX | low |  | Add puzzles 2-3 to samplePuzzles array and implement puzzle navigation, or change header t | Scroll handlers at index.html:117-125 cycle currentLetter A- |
| `crowd-control` | FIX | low | Y | Call updateDisplay() inside showScreen() when transitioning to 'crowd' so canvas and react | Navigation home→crowd via sideClick works (index.html:273-27 |
| `desk-chicken` | FIX | low | Y | sideClick handler (line 301-305) should branch on actionCycle to call pet() when actionCyc | index.html:301-305 sideClick always calls squawk()+feed() re |
| `dice-blackjack-duo` | FIX | low |  | Add doubles detection in rollDice or a separate rollPair() that returns {total, isDouble}; | index.html:337-358 scrollUp/scrollDown handlers correctly im |
| `distance-on-map` | FIX | low |  | City pairs dataset is incomplete (only 2 entries). Navigation logic is correct but limited | index.html:263-267 defines cityPairs array with only 2 hardc |
| `doc-scanner` | FIX | low | Y | Add 'case home: showBrowseScreen(); break;' to both scrollDown and scrollUp listeners (ind | Full scan→analyze→save→browse→delete pipeline correctly impl |
| `egg-balance` | FIX | low | Y | Fix bestTime NaN: use parseInt(R1.storageGet('egg-best') ?? '0', 10) // 0 to handle non-nu | Physics loop (index.html:73-95) correctly applies accel, fri |
| `flavor-science` | FIX | low | Y | Line 31-33: 'text' color #fff on 'background' #0a0a0a ratio=1.0 fails WCAG. Change backgro | index.html:95-156: 15 topics defined; renderScreen() display |
| `guitar-string-note` | FIX | low | Y | Call updateDisplay() inside showScreen('tuner') or unconditionally at end of init so tuner | index.html:310-331 getAudioCtx() lazily creates and reuses A |
| `handwriting-notes` | FIX | low | Y | index.html:878 — rename showBrowseScreen() to renderBrowse() to fix delete-note ReferenceE | Capture→LLM vision flow correct (index.html:621-667). Save/b |
| `hangman-offline` | FIX | low | Y | Fix S.wrongGuesses/S.maxWrong undefined refs in scrollDown handler (line 360) — replace wi | Core STT letter-guess loop is correct (index.html:371-390);  |
| `hydration-reminder-r1` | FIX | low | Y | Move canvas#bottle-canvas inside #screen-settings (or both screens) with position:absolute | longPressStart logs 250ml and updates streak correctly (inde |
| `meditation-timer-simple` | FIX | low | Y | Scroll inputs are genuinely dead after timer starts; progress calculation bug on line 250  | Line 246-252 updates display and progress bar; line 254-265  |
| `memory-match-r1` | FIX | low |  | (1) Update flip counter in renderBoard() or flipCard() — one line fix. (2) Either implemen | Match logic correct (index.html:280-298: board[idx1]===board |
| `name-picker` | FIX | low | Y | App requires adding names via STT before scroll/delete inputs activate. Emulator starts em | Lines 49-56 load/save names correctly. Lines 58-73 renderNam |
| `orbit-tap` | FIX | low | Y | Align planet visual starting angle with TargetZone startAngle so arc targets visually foll | Game loop at index.html:141-145 runs correctly; pointerdown  |
| `party-spin-wheel` | FIX | low |  | Set canvas width and height attributes to match CSS (180x180) to fix oval rendering; fix s | index.html:322-348 spin fires on longPressStart and does pic |
| `password-strength-meter` | FIX | low | Y | Remove toLowerCase() at index.html:343 so uppercase letters from STT transcripts can satis | calculateStrength (index.html:252-278) correctly evaluates e |
| `pet-tiny-companion` | FIX | low | Y | speak() is undefined — remove the two speak() calls (lines 226 and 291) or define a no-op  | Pet face draws correctly (index.html:180-221); decay loop ru |
| `pet-virtual-fish` | FIX | low |  | timeMultiplier is announced but never applied: setInterval (line 264) fires at fixed 1000m | Feed loop works: sideClick on canvas (line 243) sets lastFed |
| `script-reader` | FIX | low |  | Primary load path (OpenClaw) is blocked until OpenClaw ships; dictation path with rawSplit | Auto-scroll timer (index.html:946-968) correctly advances li |
| `shoe-size-convert` | FIX | low | Y | S.system is initialized 'US' (line 255) and no input ever changes it; subtitle advertises  | index.html:307-316 updateDisplay() fixed: line 312 now does  |
| `sign-language-speller` | FIX | low | Y | Add updateDisplay() call immediately after showScreen('sign') in the sideClick handler (li | index.html:283-291: sideClick handler calls showScreen('sign |
| `sign-learn` | FIX | low | Y | Contrast failure at lines 42 and 48: hint text (ratio 2.43 and 3.96) below WCAG AA (4.5).  | index.html:46 LETTERS constant contains all 26 letters; line |
| `small-talk-pro` | FIX | low | Y | Contrast ratio 4.47:1 on 'Practice Now' label is borderline WCAG AA (target 4.5:1); change | Lines 401-432: selectContext() correctly renders scripts fro |
| `spin-the-wheel` | FIX | low | Y | Set canvas pixel dimensions explicitly on resize (canvas.width = canvas.offsetWidth; canva | Spin animation and winner selection logic correct (index.htm |
| `tie-dye-pattern` | FIX | low | Y | Call drawPattern(ctx) and updateInstructions() at end of showScreen('pattern') or initiali | index.html:241-255 drawPattern/updateInstructions never call |
| `visual-alarm` | FIX | low |  | Time setting is advertised but not implemented: add scrollUp/scrollDown handler on home sc | startAlarm() at index.html:266 correctly runs strobeInterval |
| `vocab-quiz` | FIX | low |  | In the sideClick quiz handler, after marking correct, call startSTT() to allow continuous  | parseWordDef() at index.html:332-347 correctly splits 'X mea |
| `windows-xp-startup` | FIX | low | Y | Set explicit width/height attributes on #splash canvas (or set them in JS to canvas.width= | sideClick handler at index.html:198 calls playChime() (two o |
| `word-ladder-ai` | FIX | low | Y | Fix button contrast (white text on white-ish translucent bg, ratio=1.0 per emulator); fix  | index.html:100-111 defines 10 hardcoded puzzles with pre-com |
| `word-ladder-solver` | FIX | low | Y | Add word-length equality guard to isValidStep() (index.html:411): if (word1.length !== wor | isValidStep() at index.html:411-418 has no word-length equal |

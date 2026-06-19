# Outstanding 164 — Final Push to 999
## Rabbit R1 Apps — Premium Quality Standard

---

## DEVICE RULES (mandatory — violations crash apps)

- Viewport: `width=240, initial-scale=1.0, maximum-scale=1.0, user-scalable=no`
- Body: `width:240px; height:282px; overflow:hidden`
- IIFE: ALL code in `(function(){"use strict"; ... function init(){} init(); })();`
- R1StatsConfig OUTSIDE IIFE, before it
- 5 shared scripts before inline: `../../shared/r1-sdk-helpers.js`, `r1-stats-engine.js`, `r1-backend-client.js`, `r1-tipjar.js`, `r1-gamification.js`
- `getElementById('id')` NEVER `getElementById('#id')`
- Web Audio: fresh `new AudioContext()` + `new OscillatorNode` per tone
- `R1.storageGet/Set` not localStorage
- `window.onPluginMessage = fn` (assignment, not addEventListener)
- `R1.blinkLED` returns cleanup fn — never await/catch
- Guard sensors: `e.alpha ?? 0`, `e.accelerationIncludingGravity?.x ?? 0`
- NO keyboard-only controls
- HTTPS named domains only

## QUALITY STANDARD FOR THIS BATCH

These are the BEST apps in the collection. Every app must:
1. Have a reason to exist that nothing else covers
2. Use at least 2 R1 inputs meaningfully
3. Have LED feedback that adds to the experience
4. Use TTS as a primary output (not an afterthought)
5. Store meaningful state with `R1.storageSet`
6. Feel polished: clear screen layout, good typography (14px body, 16-18px headers)

---

## BATCH 1 — Soul & Inner Life

### 1. `morning-oracle`
A daily practice app. On first open each day: LED white glow, TTS asks one deep question (from a rotating 365-question set — hardcode 50, LLM generates the rest on demand seeded by day number). `sideClick` = start STT to speak your answer (up to 60s). LLM responds with one reflection sentence. Stores answer + date. `doubleSideClick` = TTS reads back last 3 days' Q&A pairs as a narrative. Screen: question text (large, centered), day number.
Category: Wellness

### 2. `stoic-daily`
Daily Stoic practice in 3 acts. On open: TTS reads a Stoic passage (30 hardcoded from Marcus Aurelius, Epictetus, Seneca). `sideClick` = start reflection mode: LLM asks "How does this apply to your life today?" STT response. `longPressStart` = evening review: "Did you live by this today?" STT response. LED: morning=blue, reflection=white, evening=gold(white dim). Canvas: simple Roman column decoration. Category: Wellness

### 3. `evening-reflect`
Structured evening review. 5 questions, one per `sideClick`: (1) "What was your biggest win today?" (2) "What was your biggest challenge?" (3) "What did you learn?" (4) "Who did you help?" (5) "What's your intention for tomorrow?" Each answer via STT, stored with date. `doubleSideClick` = weekly summary via LLM. LED dims from bright white to off over the session as the day winds down. Category: Wellness

### 4. `fear-ladder`
Exposure therapy tool. `sideClick` = STT to describe a fear. LLM creates a 10-step exposure ladder from least to most scary. Store in `R1.storageSet`. Each day: TTS reads the current step, asks "Did you try it?" `sideClick` = yes (advance), `scrollDown` = not yet (repeat). LED green on each step completion. Progress shown as bar. Category: Health

### 5. `values-compass`
Discover and live your values. Step 1: `sideClick` → STT describe 3 things you're proud of. LLM infers 5 core values. Step 2: Daily check-in — "Did you act on [top value] today?" Quick yes/no via sideClick. Track 30-day adherence per value. Show values list + streaks. `doubleSideClick` = LLM tells you which value you neglect most. LED: living your values = green, neglecting them = red briefly. Category: Wellness

### 6. `buddhist-bell`
Mindfulness interval bell. A pure bell tone (Web Audio: sine with long reverb tail) sounds every N minutes. `scrollUp`/`scrollDown` = set interval (5/10/15/20/30/45/60 min). `sideClick` = start/stop. At each bell: brief mindfulness prompt via TTS (50 hardcoded prompts, shuffle). LED: gentle white pulse at bell. Shows: time to next bell (MM:SS countdown), session duration, bell count. Category: Wellness

### 7. `gratitude-insight`
Advanced gratitude journal. `sideClick` = STT 3 gratitudes (speak all three, separated by pause). LLM analyzes: finds pattern across today + last 7 days ("You're often grateful for people, rarely for yourself"). TTS delivers insight. Stores everything. `doubleSideClick` = 30-day gratitude map: LLM describes your gratitude landscape. Show today's entries on screen. Category: Wellness

### 8. `intention-keeper`
Morning intention + accountability. On open before noon: `sideClick` = STT your one intention for the day. LLM reformulates it as a specific commitment ("I will exercise" → "I will walk for 20 minutes before 6pm"). On open after 5pm: asks "Did you keep your intention?" STT response. LLM gives compassionate feedback. Tracks 30-day completion rate. LED: morning=blue, evening=green(kept)/amber(not kept). Category: Wellness

### 9. `one-good-thing`
Micro-journaling. The entire app does one thing: at end of day, `sideClick` to speak one good thing that happened. LLM stores it. After 7 days: TTS reads all 7 good things as a story ("This week you noticed..."). After 30 days: LLM reveals the hidden theme in your good things. Minimal screen: just a number (day streak) and the last entry. LED: soft white for 3 seconds after logging. Category: Wellness

### 10. `breath-4-7-8`
Dr. Weil's 4-7-8 breathing. Canvas: a glowing orb that expands (4s inhale), holds (7s), contracts (8s exhale). Colors: blue=inhale, white=hold, green=exhale. LED matches. TTS counts: "Breathe in... 2... 3... 4... Hold... 2... 3... 4... 5... 6... 7... Out... 2... 3..." `sideClick` = start/stop. Shows: cycle count, total session time. After 4 cycles: TTS "Well done. Notice how you feel." Category: Health

---

## BATCH 2 — Music Lab

### 11. `melody-hummer`
Hum a melody into the mic (`longPressStart`/`End` = record). LLM receives the transcript and interprets "humming pattern" to identify or describe the melody. Then: plays an approximation via Web Audio (LLM returns note sequence as JSON array of {freq, duration}). Shows note names on screen. `sideClick` = replay. `doubleSideClick` = TTS names the melody if it's a known song. Category: Music

### 12. `chord-mood`
Chord progression generator by emotion. `scrollUp`/`scrollDown` = cycle moods: Happy (I-IV-V-I), Sad (i-VI-III-VII), Tense (i-bII-i-V), Dreamy (I-V-vi-IV), Epic (i-VI-III-VII), Jazz (IIm7-V7-Imaj7), Blues (I7-IV7-V7). `sideClick` = play current progression via Web Audio (arpeggiated piano tones). `longPressStart` = hold down chord (strum). Shows chord names. `doubleSideClick` = TTS explains the emotional theory behind the progression. Category: Music

### 13. `lofi-machine`
Procedural lo-fi hip-hop generator. Web Audio: (1) kick drum pattern (noise burst, 80ms), (2) hi-hat (high-pass noise, alternating), (3) bass note (sine, low freq changing on 4-bar cycle), (4) chord pad (3 detuned sine waves for vintage feel). `sideClick` = start/stop. `scrollUp`/`scrollDown` = BPM (60-90). `longPressStart` = change chord key. LED: slow blue pulse at 1/2 tempo. Show: BPM, key, beat position (1-4). Category: Music

### 14. `binaural-lab`
Precision binaural beat generator. Two oscillators: left=base freq, right=base+delta. `scrollUp`/`scrollDown` = delta frequency (0.5-40 Hz). Long-press scroll = change base freq (100-300 Hz). Presets via `doubleSideClick`: Delta(2Hz sleep), Theta(6Hz creative), Alpha(10Hz relaxed), Beta(20Hz focused), Gamma(40Hz cognitive). TTS explains each state. Shows: base freq, beat freq, current brainwave state. Timer. `sideClick` = start/stop. Category: Ambient

### 15. `drum-circle`
Learn world rhythm patterns. Scroll through traditions: West African, Brazilian Samba, Cuban Clave, Indian Tabla, New Orleans Second Line. Each tradition has 3 patterns. `sideClick` = TTS explains the pattern, then plays it via Web Audio. `longPressStart` = slow tempo to learn. `doubleSideClick` = practice mode: app plays pattern with one beat missing, you tap `sideClick` at the right moment. Score: accuracy ±50ms = perfect. LED flash on each beat. Category: Music

### 16. `vocal-warm-up`
Singer's vocal warm-up routine. 8 exercises: lip trills, sirens, scales, arpeggios, tongue twisters, vowel purity, breath support, resonance. `sideClick` = start current exercise (TTS + Web Audio plays the target). `scrollDown` = next exercise. LED: blue during exercise, green when complete. Timer per exercise (30-60s). Final TTS: "Warm-up complete! Your voice is ready." Category: Music

### 17. `music-theory-2`
Deep music theory via voice. `sideClick` = STT. Ask any music theory question: "What's the circle of fifths?", "How do I write a ii-V-I?", "What makes minor sound sad?" LLM gives a clear answer. TTS reads it. If it involves notes, plays them via Web Audio. Hardcode 30 essential theory facts as fallback. `scrollDown` = browse theory topics. Category: Learning

### 18. `pitch-perfect`
Pitch training game. Web Audio plays a tone. TTS asks "Is this higher or lower than the last one?" `scrollUp` = higher, `scrollDown` = lower. 20 rounds. Tracks your pitch discrimination ability. After 5 sessions: LLM analyzes improvement trend. `doubleSideClick` = absolute pitch test (name the note). LED: green=correct, red=wrong. Category: Music

### 19. `song-writer`
Voice-to-song builder. `sideClick` = STT to speak a theme/story. LLM generates: title, verse 1 (4 lines), chorus (2 lines), verse 2 (4 lines), bridge (2 lines). TTS sings/reads each section as you advance with `sideClick`. Shows each section on screen. `longPressStart` = save song to `R1.storageSet`. `doubleSideClick` = TTS reads saved songs. Category: Creative

### 20. `tempo-sync`
BPM-based workout/activity synchronizer. Fetches Spotify `playerStatus` BPM. Calculates ideal running cadence (BPM × 2 = steps/min), cycling cadence, jump rope pace. Shows: Spotify BPM, activity recommendation, sync percentage. LED flashes at exactly the beat. `scrollDown` = switch activity type. `sideClick` = tap your own tempo to compare. TTS: "Your running at 78% of the beat — speed up slightly." Category: Health

---

## BATCH 3 — Body Science

### 21. `reaction-time`
Precise reaction time trainer. Screen goes dark. Random delay 1-4 seconds. Screen flashes + LED white. `sideClick` immediately. Measures ms between flash and press. 10 trials. Shows: mean, best, worst, standard deviation. Historical best from `R1.storageSet`. After 7 days: LLM trend analysis. Compare to population norms (200ms = average, <150ms = fast). Category: Health

### 22. `balance-trainer`
One-leg balance test. `sideClick` = start. Accelerometer monitors tilt stability. Calculate variance of x/y over time. More movement = worse balance. Visual: stability meter (arc fills = stable, empties on wobble). TTS: "Balance test: stand on one foot... go!" 30-second test. Score 0-100. Store history. After 4 weeks of daily practice: LLM notes improvement. Category: Health

### 23. `hand-steadiness`
Tremor and steadiness test. `sideClick` = start. Accelerometer over 10 seconds. Calculate movement RMS. Maps to 0-10 steadiness scale. Useful for: pre-surgery anxiety test, coffee effect on hands, medication monitoring. TTS reads result. Tracks over time — shows if pattern correlates with time of day or other factors user mentions. LED: green=steady, amber=moderate, red=shaky. Category: Health

### 24. `jump-counter`
Counts jumps automatically. Accelerometer `z` axis spike detection (threshold > 3g, debounce 400ms) = one jump. Shows: jump count, elapsed time, jumps/minute rate. `sideClick` = start/stop. Modes via `scrollDown`: Free jump, Jump rope (counts rotations), Jumping jacks (counts pairs), Box jumps. TTS announces every 50 jumps. LED flash on each detected jump. Category: Health

### 25. `gait-tracker`
Walking analysis tool. Accelerometer detects steps (vertical oscillation). Over 2 minutes: measures cadence (steps/min), regularity (step-to-step variance), symmetry (L vs R balance). Shows real-time step count + cadence. After analysis: TTS gives feedback ("Your cadence is 98 steps/min — ideal walking is 100-120"). Tracks trend. Category: Health

### 26. `grip-power`
Grip endurance trainer via long-press. `longPressStart` = grip, `longPressEnd` = release. Measures: duration (ms), number of repetitions in 60 seconds, endurance index. Progressive training plan: adds 2% target each session. LED: green=in target range, white=holding, red=past target (rest). TTS coaches: "Good grip! Hold... 3... 2... 1... rest." Category: Health

### 27. `posture-timer`
Posture check via tilt with session tracking. `sideClick` = set upright baseline (store accelerometer values). Every 4 minutes: compare current tilt to baseline. If drift >10 degrees: LED red blink + TTS "Adjust your posture." If within range: silent green LED pulse. Track: posture score per hour, worst time of day. `doubleSideClick` = LLM weekly posture report. Category: Health

### 28. `hydration-coach`
Smart hydration based on activity. `scrollDown` = log activity (Sedentary/Walking/Running/Hot weather). App calculates target intake (sedentary=2L, running=3L+, hot=add 0.5L). `sideClick` = log a drink (tracks size). LED blue when on track, amber when behind. TTS alerts at 10am, 2pm, 5pm if behind schedule. Category: Health

### 29. `sleep-optimizer`
Sleep science advisor. Tracks: bedtime, wake time, quality (1-10 via sideClick morning). LLM calculates sleep debt, suggests bedtime based on wake-time + 8h. Tracks chronotype (morning/evening person) from when you naturally wake on weekends. TTS gives personalized advice: "Based on your data, your sleep debt is 3.5 hours. Go to bed by 10:15 tonight." Category: Health

### 30. `body-battery`
Energy tracking system. 4× daily: `sideClick` to rate energy 1-10. Add context via STT (after coffee, post-lunch, exercise). LLM finds patterns: "Your energy peaks at 10am, crashes at 3pm. Avoid complex tasks after 2pm." Show today's energy line (canvas graph). LED reflects current battery: green=high, amber=mid, red=low. Category: Health

---

## BATCH 4 — Mind Games

### 31. `n-back`
Dual N-Back cognitive training. Two streams: (1) audio tones (Web Audio: 8 notes, 1 per second), (2) LED colors. N=2: respond if current tone/color matches 2 back. `sideClick` = tone match, `scrollUp` = color match. 20 trials per session. Score tracking. After 10 sessions: LLM notes improvement. Start at N=1, auto-advance when >80% accuracy. Category: Games

### 32. `stroop-master`
Stroop interference test. Show a color word (RED, BLUE, GREEN) in a DIFFERENT ink color. `scrollUp`/`scrollDown` = pick ink color. Time each response. Average interference effect in ms. Compare: day 1 vs now. LLM trend. TTS announces each trial: "What color is the ink?" Shows accuracy + reaction time. Category: Games

### 33. `working-memory`
Digit span test. Web Audio plays digit sequence (one per second). Then `sideClick` to start recall. Speak the digits back (STT). LLM validates. Start at 4 digits, advance if correct. Go until failure. Record personal best. Compare to population norms (average = 7±2). Category: Games

### 34. `attention-test`
Sustained attention to response task (SART). Sequence of numbers, one every 2 seconds (TTS reads). Press `sideClick` for every number EXCEPT 3. Detect omissions (missed non-3s) and commissions (pressed on 3). 20-number sequence. Score: commission errors indicate impulsivity, omissions indicate inattention. Show results with LLM interpretation. Category: Games

### 35. `mental-math-master`
Mental arithmetic trainer with difficulty scaling. Start easy (+/-), progress to multiplication, then multi-step. LLM generates problems OR local generation for speed. STT for answer. Time pressure: 8 seconds per problem. Score combo: accuracy × speed. `doubleSideClick` = math facts drill (tables 1-12). `scrollDown` = jump to specific difficulty. LED green on correct, red on wrong. Category: Games

### 36. `spatial-navigator`
Spatial reasoning trainer. TTS describes a path: "Start facing north. Turn right. Walk 3 steps. Turn left. Turn around. Which direction are you facing?" `sideClick` = STT your answer. LLM validates. 10 questions per session, increasing complexity. Use actual `deviceorientation` for calibration — start each game by facing the direction the compass shows. Category: Games

### 37. `word-fluency`
Category verbal fluency. `sideClick` = start. TTS: "Name as many animals as you can in 60 seconds." STT runs continuously (CreationVoiceHandler). After 60s: LLM counts unique valid items. Scoring: 20+ excellent, 15-19 good, 10-14 average. Categories via `scrollDown`: Animals, Fruits, Tools, Countries, Jobs, Things in a kitchen. Category: Games

### 38. `logic-master`
Logic puzzle trainer. LLM generates classic logic puzzles: syllogisms, truth/lie scenarios, Einsteins riddle variants. TTS reads the puzzle. `sideClick` = STT your solution. LLM validates and explains. Difficulty via `scrollDown`. 10 puzzles per session with scoring. `longPressStart` = hint (costs 1 point). Category: Games

### 39. `pattern-detective`
Number/letter pattern completion. LLM generates: "2, 4, 8, 16, ?" or "A, C, F, J, ?" `sideClick` = STT your answer. LLM validates and explains the rule. 15 patterns per session. Mix of arithmetic, geometric, letter, and mixed patterns. Time bonus for speed. Category: Games

### 40. `cognitive-coach`
Daily cognitive check-in and training planner. 5-minute battery: reaction time + digit span + 3 Stroop trials + 1 logic puzzle. Generates a cognitive score (0-100). LLM tracks trend and adjusts: if reaction slow, more reaction training today. Shows cognitive calendar (heatmap of last 30 days). TTS: "Your sharpest days are Tuesdays and Fridays." Category: Health

---

## BATCH 5 — Explorer (World Knowledge)

### 41. `etymology-hunter`
Word origin explorer. `sideClick` = STT to speak any English word. LLM traces its etymology: root language, original meaning, evolution through history, first known use, related words in other languages. TTS delivers it as a story. `scrollDown` = browse daily featured word. `R1.storageSet` favorite words. Category: Learning

### 42. `concept-explainer`
Explain any concept simply. `sideClick` = STT to ask "What is quantum entanglement?" LLM explains at 3 levels: (1) age-10 version, (2) college version, (3) technical version. `scrollDown` = advance through levels. TTS reads each. LED: each level slightly brighter. Show concept name + current level on screen. Category: Learning

### 43. `this-day-history`
What happened today in history. Fetch from `https://history.muffinlabs.com/date/<month>/<day>` (returns today's historical events). Select 3 most significant events. TTS narrates each one. `sideClick` = next event. `longPressStart` = LLM deep-dive on current event. `doubleSideClick` = "On this day I was born" mode (fetch year from `R1.storageGet`). Category: Learning

### 44. `science-myth`
Common science myths debunked. Hardcode 50 myths (we only use 10% of brain, lightning never strikes twice, carrots improve vision, etc.). `sideClick` = myth + truth (TTS). `scrollDown` = next myth. `doubleSideClick` = quiz mode: LLM asks "True or false?" STT answer. LLM gives detailed explanation either way. Category: Learning

### 45. `language-origin`
Discover language families and origins. `scrollUp`/`scrollDown` = browse language families (Indo-European, Sino-Tibetan, Afro-Asiatic, Dravidian, Austronesian, Niger-Congo, etc.). `sideClick` = TTS teaches 3 fun facts about that family. `longPressStart` = learn 5 words in a sample language from the family. Show family tree canvas diagram. Category: Learning

### 46. `philosophy-101`
Daily philosophy concept. Hardcode 30 concepts (Plato's Cave, Categorical Imperative, Existentialism, etc.). Daily rotation. TTS explains concept in 2 minutes. `sideClick` = STT your reaction. LLM Socratic follow-up. `scrollDown` = browse all concepts. `doubleSideClick` = LLM applies the concept to modern life. Category: Learning

### 47. `world-records`
Guinness-style world records explorer. Hardcode 100 remarkable records with numbers. `sideClick` = random record (TTS reads it dramatically). `scrollDown` = category filter (human body, nature, technology, society, sports). `longPressStart` = attempt mode: "Think you can beat it? Here's what it would take..." LLM calculates your personal challenge. Category: Fun

### 48. `animal-kingdom`
Deep animal facts. `sideClick` = STT to speak animal name. LLM delivers: 3 surprising facts, diet, habitat, conservation status, one unique adaptation. TTS reads. LED: endangered=red, vulnerable=amber, ok=green. `doubleSideClick` = compare two animals (LLM finds surprising similarities). `scrollDown` = browse endangered species list. Category: Learning

### 49. `universe-scale`
Scale of the universe explorer. Scroll through sizes from quantum (10⁻³⁵ m) to observable universe (10²⁶ m). Each step: TTS explains what's at this scale and a relatable comparison ("This is 100 times smaller than an atom, which is like comparing a marble to Earth"). Canvas: logarithmic scale bar with current position. Category: Science

### 50. `invention-story`
History of a random invention told as a story. Hardcode 40 inventions (wheel, printing press, antibiotics, internet, etc.). `sideClick` = random story (TTS narrates the human drama of the invention). LLM adds detail about the inventor's life, the moment of discovery, and the world-changing impact. `scrollDown` = browse inventions by era. Category: Learning

---

## BATCH 6 — Money & Life Skills

### 51. `compound-magic`
Compound interest visualizer. `sideClick` = STT to speak: "I invest $200 per month at 7% for 30 years." LLM parses, calculates: total invested, compound total, interest earned. Canvas: area chart showing growth. TTS reveals the final number dramatically. `doubleSideClick` = rule of 72 calculator. `scrollDown` = adjust variables. Category: Finance

### 52. `debt-freedom`
Debt payoff calculator and tracker. `sideClick` = STT to add a debt: "Credit card, $4500, 22% APR, $100 minimum." Log multiple debts. Calculate: avalanche (highest rate first) vs snowball (smallest balance first) payoff dates and total interest. TTS: "Avalanche saves you $847 and 8 months." Show payoff timeline. `R1.storageSet` debt list. Category: Finance

### 53. `savings-milestone`
Goal-based savings tracker. `sideClick` = STT to set goal: "Save $3000 for a vacation in 6 months." Calculates weekly/monthly savings needed. `sideClick` to log each contribution. LED progress: dims from off to full green at 100%. TTS celebrates milestones (25%, 50%, 75%, 100%). Show: progress bar, amount left, days remaining. Category: Finance

### 54. `price-detective`
Price comparison and unit price calculator. `sideClick` = STT: "12 ounces for $3.49 or 20 ounces for $5.79." LLM calculates and compares price-per-unit, cost difference, and makes recommendation. TTS: "The larger size is 15% cheaper per ounce, saving you $0.12 per use." Useful for grocery shopping. Category: Finance

### 55. `exchange-voice`
Live currency converter with voice. Fetches from `https://api.exchangerate-api.com/v4/latest/USD`. `sideClick` = STT: "Convert 150 euros to dollars." LLM parses currencies and amounts, looks up rates, calculates. TTS result. Shows top 10 currencies + rates on screen. `doubleSideClick` = travel mode: set home/foreign currency. Category: Finance

### 56. `negotiation-lab`
Negotiation skill trainer. `scrollDown` = scenario (salary, car price, rent, contract). LLM plays the counterpart. `sideClick` = STT your offer. LLM responds as a realistic negotiator. After 3 rounds: LLM scores your negotiation (assertiveness, preparation, flexibility) and tips. TTS role-plays naturally. Category: Professional

### 57. `interview-ace`
Job interview coach. `scrollDown` = question type (Behavioral, Technical, Situational, Motivation). `sideClick` = LLM asks a tough question. `longPressStart`/`End` = record answer (STT, up to 90s). LLM scores: STAR method use, specificity, confidence markers, filler words. TTS feedback. `doubleSideClick` = LLM gives model answer. Category: Professional

### 58. `email-master`
Write perfect emails by voice. `sideClick` = STT: describe what you need to say ("email my boss asking for a raise, I've been here 2 years, took on extra projects, market rate is higher"). LLM generates a polished, professional email. TTS reads it back. `doubleSideClick` = TTS reads a shorter/more direct version. `R1.storageSet` templates. Category: Professional

### 59. `subscription-audit`
Monthly subscription tracker. `sideClick` = STT to log: "Netflix, $15.99 per month." Add all subscriptions. App totals: monthly cost, annual cost, cost per day. LLM identifies: "You spend $212/month on subscriptions — more than most people's car payment." `doubleSideClick` = TTS "which ones do you use least?" (LLM asks about each). LED red if total over $100/month. Category: Finance

### 60. `time-value`
Time is money calculator. `sideClick` = STT your hourly rate. Then app asks: "Is 2 hours of commuting worth $30 gas savings?" Shows your time value per hour. Log activities: "1 hour cleaning vs $25 cleaning service" — should you hire out? LLM calculates and recommends. `scrollDown` = browse common time-money tradeoffs. Category: Finance

---

## BATCH 7 — Social Intelligence

### 61. `empathy-trainer`
Perspective-taking exercises. LLM describes a scenario from one person's view. `sideClick` = STT your response. LLM then reveals the other person's internal experience. "How would you feel now knowing that?" STT again. Score: did you guess their emotional state? 10 scenarios. LLM teaches empathy patterns. Category: Learning

### 62. `conversation-depth`
Deep conversation guide. 3 levels of questions per topic: Small talk → Personal → Profound. `scrollUp`/`scrollDown` = topic (work, family, dreams, fears, childhood, values). `sideClick` = TTS reads the next question at current depth. `longPressStart` = go deeper. `doubleSideClick` = "Conversation map" — TTS suggests how to transition from current topic to another naturally. Category: Social

### 63. `apology-craft`
Guide to meaningful apologies using REACH method (Recognize, Empathize, Acknowledge, Commit, Help heal). `sideClick` = STT describe what you did wrong. LLM guides you through each REACH step. You speak your apology for each component. Final: TTS reads back the complete apology draft. `R1.storageSet` to remember for later. Category: Social

### 64. `conflict-navigator`
Non-violent communication guide. `sideClick` = STT describe a conflict ("My colleague keeps interrupting me in meetings"). LLM identifies: observation (facts), feeling, need, request. Shows you the NVC format. Then roleplay: LLM plays the other person, you practice saying it. Score: did you avoid judgment language? Category: Social

### 65. `compliment-lab`
Art of the meaningful compliment. Not just "good job" — specific, timely, sincere. `sideClick` = STT: describe someone and what they did. LLM crafts 3 increasingly specific compliments. TTS reads them. `doubleSideClick` = analysis: "What makes this compliment powerful?" Track: how many compliments you've given this week. Category: Social

### 66. `first-impression`
First impression coach. `sideClick` = STT describe an upcoming meeting. LLM gives: 3 conversation openers, 2 questions to ask them, 1 thing to mention about yourself, body language tips. TTS delivers as a pre-meeting brief. `doubleSideClick` = debrief mode after the meeting: what worked? Category: Social

### 67. `active-listen`
Active listening trainer. LLM tells a 60-second story (TTS). Then: `sideClick` = STT your summary. LLM scores: accuracy, emotional capture, details remembered. Then asks 2 follow-up questions you should have caught. 5 stories per session. Real improvement: show listening accuracy trend. Category: Learning

### 68. `small-talk-pro`
Master small talk in any situation. `scrollDown` = context (elevator, party, networking event, waiting room, airplane). LLM generates the opening line + 3 follow-up questions + 2 topic transitions + graceful exit. TTS coaches. `sideClick` = roleplay: LLM plays the other person. Score: did you find common ground? Category: Social

### 69. `story-teller`
Become a better storyteller. `sideClick` = STT tell a story from your day (60 seconds). LLM analyzes: (1) hook strength, (2) specific details vs vague generalities, (3) emotional arc, (4) ending. TTS feedback + improved version. 30-day storytelling improvement streak. `doubleSideClick` = LLM retells your story in the most compelling way possible. Category: Creative

### 70. `love-notes`
Compose heartfelt messages. `sideClick` = STT: "I want to thank my mom for always being there." LLM generates 3 versions: text message (short), card message (medium), letter (long). TTS reads each. `longPressStart` = save to R1.storageSet. `doubleSideClick` = TTS reads saved notes. Occasions: appreciation, apology, celebration, condolence. Category: Social

---

## BATCH 8 — Learning Science

### 71. `spaced-rep`
Spaced repetition flashcard system. `sideClick` = STT to add a card: "Front: What is the capital of Australia? Back: Canberra." Store in `R1.storageSet`. App presents due cards (SM-2 algorithm: review intervals 1, 3, 7, 14, 30 days based on recall quality). `sideClick` = reveal answer. `scrollUp` = easy (long interval), `scrollDown` = hard (short interval). Category: Learning

### 72. `feynman-method`
Learn anything with the Feynman technique. `sideClick` = STT: the concept you want to learn. LLM pretends to be a confused 10-year-old who asks follow-up questions. You explain. LLM identifies gaps ("But WHY does that happen?"). You fill them. After 5 exchanges: LLM rates your understanding (1-10) and lists what you still don't know. Category: Learning

### 73. `mind-palace-pro`
Advanced memory palace builder. Better than the basic version — full Method of Loci walkthrough. `sideClick` = STT to describe your palace location (your home). LLM generates 10 distinct stations. For each item to memorize: LLM creates an outrageous, impossible, multi-sensory image at that station. `doubleSideClick` = recall test: LLM walks you through and you name each item. Category: Learning

### 74. `speed-reader`
RSVP speed reading trainer. Feed text to app (STT or LLM-generated). Display one word at a time at target WPM. `scrollUp`/`scrollDown` = adjust WPM (100-800). After passage: comprehension questions via LLM. Target: increase by 50 WPM per week. Show WPM + comprehension score. Track progress. Category: Learning

### 75. `cornell-notetaker`
Cornell note-taking by voice. `longPressStart` = record main notes (STT, any length). `sideClick` = record a cue keyword. `doubleSideClick` = generate summary (LLM summarizes notes in 2-3 sentences). Shows: cues on left, notes on right, summary at bottom. `scrollDown` = browse past sessions. `R1.storageSet` all sessions. Category: Learning

### 76. `book-club`
Deep book discussion. `sideClick` = STT: book title + author. LLM knows the book. Asks 5 discussion questions one by one. `sideClick` = STT your answer. LLM responds with a follow-up or different perspective. After all 5: LLM rates your engagement with the text and suggests similar books. Category: Learning

### 77. `socratic-ai`
The Socratic method in action. You state a belief. LLM asks "Why do you think that?" Follow-up questions expose assumptions. You can't escape — every answer gets a deeper question. After 10 exchanges: LLM reveals the logical foundation (or lack thereof) of your belief. `sideClick` = STT each response. Truly intellectually challenging. Category: Learning

### 78. `knowledge-map`
Build a visual knowledge graph by voice. `sideClick` = STT: "Connect [concept A] to [concept B] because [reason]." LLM validates the connection and suggests 2 more related concepts. After 10 connections: LLM identifies the central hub concept in your map and gaps. Canvas: simple node graph visualization. Category: Learning

### 79. `debate-prep`
Prepare to argue any position. `sideClick` = STT: the proposition and your side. LLM generates: 3 strongest arguments FOR, 3 strongest arguments AGAINST, 5 anticipated counter-attacks with rebuttals, opening statement, closing statement. TTS delivers as a briefing. `doubleSideClick` = practice: LLM attacks your position, you defend. Category: Professional

### 80. `learn-language-pro`
Immersive language mini-lessons. `scrollDown` = language. `sideClick` = start a 5-minute lesson (LLM designs it: 5 vocabulary words + 2 grammar points + 1 cultural note). TTS teaches, pauses for you to repeat (STT). LLM scores pronunciation description. Spaced repetition: reviews yesterday's vocab first. 30-day streak tracking. Category: Learning

---

## BATCH 9 — Experimental Games

### 81. `invisible-maze`
Navigate a maze you cannot see — only LED and audio guide you. `pointerdown` = try to move. LED green = valid path, red = wall. Web Audio: low hum = close to exit, high hum = far. The maze is a 10×10 grid, position tracked. No visual of the maze at all — just a dot showing your position on a black screen. Beat the maze to reveal it. 5 levels. Category: Games

### 82. `phantom-tap`
The screen has hidden "buttons" you can't see. Find them by tapping. Web Audio: pitch rises as you get closer to a button. Tap exactly on it: LED flash + score. 5 hidden buttons per round, 30 seconds. High score. Buttons move each round. Creates a fascinating haptic-like discovery experience. Category: Games

### 83. `voice-chess`
Full chess via voice. Say "knight to f3" or "e4" or "castle kingside." LLM maintains board state. Canvas: ASCII-style 8×8 board with Unicode pieces (♙♖♗♘♕♔). `sideClick` = your move (STT). LLM plays as opponent at selectable difficulty. TTS narrates moves: "Knight captures pawn on e5. Check." Save game to `R1.storageSet`. Category: Games

### 84. `echo-perfect`
Memory + vocal echo game. TTS speaks a sentence. You repeat it back exactly (STT). LLM calculates similarity score. Start with 3 words, build to 15-word complex sentences. Includes: numbers, proper nouns, technical terms. Score: 95%+ = perfect. Track your perfect-echo record length. Category: Games

### 85. `word-ladder-ai`
Transform one word to another, changing one letter at a time, each intermediate must be a real word. LLM generates puzzles: CAT→DOG, COLD→WARM, BLACK→WHITE. `sideClick` = STT your next word. LLM validates. Hint system. Score: fewer steps = better. Time bonus. Hardcode 30 classic puzzles + LLM generates unlimited. Category: Games

### 86. `soundscape-explore`
Ambient soundscape game — identify where you "are" from audio clues only. Web Audio creates scene: (rain+distant thunder+wind = forest storm), (crowd+traffic+horn = city street), etc. `sideClick` = STT your guess. LLM validates. 10 scenes per game. After each: LLM tells you about that environment. LED color matches scene mood. Category: Games

### 87. `time-auction`
Bid time on life tasks. LLM generates 5 tasks: "Exercise 30 min, Read for 20 min, Call mom, Learn Spanish for 15 min, Watch TV for 1 hr." You have 3 hours to allocate. `scrollUp`/`scrollDown` = assign minutes. `sideClick` = confirm. LLM scores your allocation vs your stated values from `R1.storageGet`. Category: Games

### 88. `one-word-story`
Collaborative one-word story with LLM. `sideClick` = STT one word. LLM adds one word. You add one word. Continue. TTS reads the growing story. After 50 words: story is complete. LLM reads the full story dramatically. Rate: hilarious/profound/weird. `R1.storageSet` the best ones. `doubleSideClick` = TTS "The Story of the Week." Category: Creative

### 89. `absurdity-scale`
Rate the absurdity of scenarios. LLM generates increasingly absurd hypotheticals. `sideClick` = STT your rating 1-10 with reasoning. LLM compares your rating to "consensus" and tells you if you're more or less strict than average. Builds a profile: "You have a high absurdity tolerance — you only called something impossible at level 8." Category: Fun

### 90. `sensory-deprivation-lite`
A meditative game using ONLY LED and audio — no screen content matters. Close your eyes. App plays: a tone sequence, you must remember and tap back. LED flashes a pattern, you repeat with `sideClick` taps. Pure haptic/audio. 10 rounds increasing complexity. Tests auditory and visual memory without sight. Category: Games

---

## BATCH 10 — Personal AI Companion

### 91. `life-log`
Your personal memory assistant. `sideClick` = STT to log any moment: "Just finished my first 5K run in 28 minutes. Felt incredible." LLM tags: date, category, emotion, milestone flag. After 30 entries: `doubleSideClick` = TTS your "life so far" narrative. Filter by category via `scrollDown`. Show entry count and categories. Category: Wellness

### 92. `weekly-review`
Structured weekly review (GTD-style). 6 questions on `sideClick` advance: (1) What did you accomplish? (2) What didn't get done? (3) Any new commitments? (4) What are you worried about? (5) What are you grateful for this week? (6) What's your #1 priority next week? LLM synthesizes into a weekly summary. Category: Productivity

### 93. `mood-predictor`
Predict tomorrow's mood based on today's inputs. Track: sleep hours, exercise (yes/no via sideClick), social interaction (solo/some/lots), stress level (1-10 via scroll), outdoor time (yes/no). LLM builds your personal mood prediction model over 30 days. TTS: "Based on your data: if you sleep 7+ hours and exercise tomorrow, there's a 78% chance you'll feel good." Category: Health

### 94. `energy-audit`
Map your energy through the day. 4× daily: `sideClick` to rate energy (1-10) + STT context. After 2 weeks: LLM reveals your chronotype, peak performance windows, and energy drains. TTS: "Your peak is 9-11am and 4-6pm. Avoid scheduling demanding work after 2pm." Show daily energy curve on canvas. Category: Health

### 95. `habit-scientist`
Evidence-based habit tracking. `sideClick` = STT: "I want to build a meditation habit." LLM: when, where, how long, cue, reward. Track daily. After 21 days: LLM analyzes: which habits stuck, which didn't, why. Identifies your personal "habit DNA." `doubleSideClick` = habit stack generator: chain new habits to existing ones. Category: Wellness

### 96. `decision-log`
Log decisions + outcomes for pattern learning. `sideClick` = STT: "Decided to take the job offer." Log: date, context, options considered. 90 days later: `doubleSideClick` = review mode: "How did that decision work out?" STT outcome. LLM finds patterns: "You tend to regret decisions made when stressed. Your best decisions come after sleeping on it." Category: Wellness

### 97. `trigger-tracker`
Emotional trigger awareness. When upset: `sideClick` = STT describe the situation. LLM identifies: trigger type (threat/loss/injustice/rejection), emotional pattern, underlying need. Over time: LLM shows patterns ("You're triggered most often by feeling unappreciated, especially on Mondays"). Suggests one coping strategy. Category: Health

### 98. `dream-log`
Morning dream journal. On open before 10am: LED soft purple glow, TTS: "Tell me about your dream." `sideClick` = STT (can be fragmented — just speak what you remember). LLM: generates full narrative, identifies 3 possible symbols, asks one clarifying question. After 14 entries: LLM finds recurring themes. Category: Wellness

### 99. `personal-coach`
Your AI life coach in 5-minute sessions. `sideClick` = start session. LLM asks: "What's one thing you're working on right now?" STT response. Coaching conversation: 5-7 questions via Socratic method. Ends with: one concrete action for today. Follows up next session: "Last time you committed to X. How did it go?" Continuity via `R1.storageSet`. Category: Wellness

### 100. `life-dashboard`
Unified life metrics at a glance. Aggregates from other apps if installed: mood trend, sleep average, habit streaks, energy peak, gratitude count. If data not available: asks via `sideClick` quick-ratings (30 seconds). Canvas: radar chart of 6 life areas (health, relationships, work, growth, fun, finance). TTS: "Your strongest area is health. Your growth area this week is relationships." Category: Wellness

---

## BATCH 11 — Sensor Art

### 101. `tilt-lava`
Lava lamp simulation fully driven by tilt. Canvas: 3-5 colored blobs (circles with soft edges, drawn with radial gradients). Accelerometer X/Y tilts the "gravity." Blobs drift toward the low point. Temperature color: slow movement=red/orange, fast=blue/purple. `sideClick` = add a blob. `longPressStart` = remove a blob. Endless hypnotic motion. LED: color of dominant blob. Category: Ambient

### 102. `sand-mandala`
Shake to create art. Canvas starts black. Each `devicemotion` spike (>2g): scatter colored sand particles from current device angle. Particles settle due to tilt gravity. Colors cycle with each shake. `sideClick` = freeze current mandala. `doubleSideClick` = clear. `longPressStart` = save description to R1.storageSet. LED: color of most recent sand added. Category: Creative

### 103. `compass-draw`
Walk to draw. `deviceorientation` tracks compass heading. As device moves (accelerometer detects step), draw a line in the direction you're facing on canvas. Walk north = line goes up. Walk east = right. Result: a map of your walking path. Colors change by direction (N=blue, E=green, S=red, W=yellow). `sideClick` = clear and restart. Category: Creative

### 104. `seismograph`
Real-time seismograph. Canvas: scrolling waveform showing accelerometer Z-axis. X-axis = time (last 30 seconds), Y-axis = acceleration. Scale auto-adjusts. LED: amplitude > 2g = red pulse. Useful for: detecting footsteps, vibrations, traffic. `sideClick` = mark event (draws vertical line + TTS "Event marked at [time]"). `R1.storageSet` event list. Category: Science

### 105. `motion-painter`
Every movement creates color. Canvas: tiny dot at center. `devicemotion` X→horizontal, Y→vertical movement (cumulative). Color = speed (slow=cool, fast=warm). Size = acceleration magnitude. Generates abstract expressionist art from how you move. `longPressStart` = clear. `sideClick` = TTS "Masterpiece saved" (store description). Category: Creative

### 106. `star-compass`
Point device at the sky — see what stars are in that direction. `deviceorientation` gives azimuth (alpha) and altitude (beta from accelerometer). Hardcode 50 major stars with RA/Dec coordinates. Convert to alt-az based on time + estimated location. Show star name + constellation on screen. LED blue when pointing near a major star (within 10°). Category: Science

### 107. `aurora-art`
Generates aurora-like visuals driven by sensors. Canvas: vertical curtains of light (sine waves with phase offset). `devicemotion` X-axis = curtain wave speed. Y-axis = color hue. Z-axis = brightness. LED cycles through aurora colors (green → purple → pink). Endless generative. `sideClick` = screenshot moment (TTS "Aurora captured"). Category: Ambient

### 108. `gyro-clock`
A clock where the hands are controlled by device orientation. Hour hand = compass north (always points toward magnetic north). Minute hand = tilt angle. Second hand = rotation speed from accelerometer. The clock only shows the "correct" time when you hold the device perfectly level and face north. A meditation tool. Category: Ambient

### 109. `heartbeat-art`
Tap your heartbeat, create a pulse-driven artwork. `sideClick` = tap each beat. Each tap draws a ripple circle expanding from center (radius grows then fades). Color = interval length (slow heartbeat=blue, fast=red). After 10 taps: calculates BPM, animates ongoing ripples at that rate. Show BPM. LED pulses at your heartbeat rate. Category: Creative

### 110. `tilt-kaleidoscope`
Kaleidoscope driven by tilt. Canvas: 6-fold symmetry. Accelerometer X → rotation of the pattern. Y → zoom. Z → color phase. Small shapes generated by sine/cosine at device tilt angles. Never repeats. Pure generative beauty responding to every tiny motion. LED matches dominant color. `sideClick` = freeze frame. Category: Ambient

---

## BATCH 12 — Kitchen Mastery

### 111. `knife-angle`
Knife sharpening guide. Tilt-guided angle finder. `sideClick` = select knife type (Japanese=15°, Western=20°, Cleaver=25°). Hold device flat on knife blade. Canvas: level indicator. LED: green when at correct angle (±2°). TTS coaches: "Tilt slightly away... perfect! Hold that angle." Timer for each stroke. Shows stroke count. Category: Home

### 112. `flavor-science`
Food science explainer. `sideClick` = STT ask: "Why does searing meat create flavor?" or "What makes bread crusty?" LLM explains the chemistry (Maillard reaction, gelatinization, etc.) in accessible terms. TTS reads. Hardcode 30 essential food science facts. `scrollDown` = browse topics. Category: Learning

### 113. `cocktail-master`
Cocktail builder and shaker guide. `sideClick` = STT ingredients you have. LLM suggests 3 cocktails you can make. Pick one. LLM gives recipe (amounts, order, technique). Shake timer: `longPressStart` to shake, app times it and counts shakes via accelerometer. TTS: "Perfect shake! 12 shakes in 8 seconds." LED: color of the cocktail. Category: Home

### 114. `ferment-timer`
Fermentation tracker and guide. `scrollDown` = ferment type (kombucha, kimchi, sauerkraut, sourdough starter, kefir, pickles, miso). Set start date. App tracks days. Each day: TTS tells you what to check and what to expect ("Day 3: You should see bubbles forming. Smell should be tangy, not rotten."). LED: green=on track, red=check it. Category: Home

### 115. `bread-master`
Advanced bread baking assistant. Step-by-step voice guide. Recipes: sourdough, focaccia, brioche, rye, baguette. Each step has a timer. Tilt used for: "Stretch and fold" — app detects you lifting and folding (vertical motion pattern). TTS guides: "Stretch... fold... rotate 90 degrees... stretch again." 4-hour bake session tracker. Category: Home

### 116. `spice-lab`
Spice blend creator and identifier. `sideClick` = STT to describe what you're cooking ("I'm making Moroccan lamb"). LLM creates: the perfect spice blend with amounts, the reason each spice is included, alternatives if missing spices. TTS walks through each spice. `doubleSideClick` = reverse mode: "I have cumin, coriander, and turmeric — what can I make?" Category: Home

### 117. `pasta-school`
Italian pasta shape masterclass. Hardcode 30 pasta shapes with: name, pronunciation, region of origin, ideal sauce, and why (shape design rationale). `scrollUp`/`scrollDown` = browse. `sideClick` = TTS delivers full pasta biography. `doubleSideClick` = quiz: TTS describes a sauce, you name the ideal pasta shape. Category: Learning

### 118. `food-timer-pro`
Multi-item cooking timer. Voice-controlled. `sideClick` = STT: "Set a timer for pasta 10 minutes and chicken 25 minutes and vegetables 7 minutes." LLM parses and creates separate timers. Shows all timers simultaneously. Countdown LED: green>5min, amber 1-5min, red<1min. TTS: "[Item] is done!" Can add/remove timers mid-cook. Category: Home

### 119. `wine-expert`
Wine education and pairing guide. `sideClick` = STT: describe a wine or ask a pairing question ("I have a bold Cabernet, what food?"). LLM answers with flavor profile, food pairings, serving temperature, decanting advice. Hardcode 20 major grape varietals. `scrollDown` = browse. `doubleSideClick` = blind tasting mode: LLM describes a wine, you guess the varietal. Category: Learning

### 120. `recipe-modifier`
Recipe adaptation expert. `sideClick` = STT: "Make this recipe vegan" or "cut this recipe for 2 people" or "substitute eggs" or "make this gluten-free." LLM knows common substitutions and scaling. TTS explains each modification. Hardcode 50 common substitutions as fallback (eggs → flax eggs, butter → coconut oil, etc.). Category: Home

---

## BATCH 13 — Wisdom Traditions

### 121. `tarot-reading`
Daily tarot card reading. Shuffle (shake device — `devicemotion` spike). Draw 3 cards (RNG seeded by shake magnitude). Hardcode all 78 Major + Minor Arcana with meanings. TTS delivers: past card (context), present card (situation), future card (potential). LED: Major Arcana = bright white pulse, Minor = soft. `sideClick` = deeper interpretation via LLM. Category: Wellness

### 122. `i-ching`
I Ching divination with authentic ceremony. Shake device 6 times (accelerometer detects shakes). Each shake generates a line (solid or broken via RNG). Build a hexagram. Lookup from hardcoded 64 hexagrams. LLM delivers the judgment and image in poetic language. TTS reads with appropriate gravity. LED: slow white pulse during consultation. Category: Wellness

### 123. `rune-wisdom`
Elder Futhark rune guidance. Hardcode all 24 runes with traditional meanings. Shake to "cast" (RNG). 3-rune spread (past, present, advice). TTS reads each rune name, literal meaning, and practical wisdom for today. Canvas: rune symbols drawn simply. `sideClick` = LLM modern interpretation. `doubleSideClick` = learn a specific rune (browse via scroll). Category: Wellness

### 124. `mythology-daily`
Daily story from world mythology. Hardcode 50 stories from: Greek, Norse, Egyptian, Hindu, Celtic, Japanese, Aztec, African traditions. Daily rotation. TTS narrates in storytelling voice. After story: LLM asks "What does this myth reveal about human nature?" `sideClick` = STT your answer. LLM responds. Category: Learning

### 125. `ancestor-wisdom`
Daily quote from a historical wisdom figure. 100 hardcoded quotes from: Confucius, Buddha, Rumi, Marcus Aurelius, Lao Tzu, Epictetus, Ibn Arabi, Maimonides, Socrates, St. Francis, Meister Eckhart, etc. TTS delivers with context (who said it, when, why it matters). `sideClick` = LLM applies quote to modern life. `longPressStart` = save favorite. Category: Wellness

### 126. `chakra-balance`
Chakra system guide and balance check-in. 7 chakras. `sideClick` each chakra to rate it 1-5 (how "open" it feels intuitively). After all 7: LLM gives balance assessment and specific practices for blocked chakras. TTS reads. Web Audio: each chakra has its seed mantra frequency (LAM=256Hz, VAM=288Hz, etc.) played as a tone. LED: chakra color. Category: Wellness

### 127. `zen-koan`
Daily Zen koan meditation. Hardcode 30 classic koans (What is the sound of one hand clapping? etc.). Daily rotation. TTS reads koan. `sideClick` = start 3-minute meditation timer (Web Audio: bowl tone at start and end). After timer: `longPressStart` = STT your response. LLM responds as a Zen master (cryptically, with a follow-up question). Category: Wellness

### 128. `sacred-number`
Numerology and sacred mathematics. `sideClick` = STT birthdate or name. LLM calculates: Life Path number, Expression number, Soul Urge number. Explains meaning of each. Canvas: draws the number large with geometric decoration. `doubleSideClick` = daily number (date → single digit → meaning). Not pseudoscience — framed as symbolic system for self-reflection. Category: Wellness

### 129. `prayer-world`
Prayers and meditations from 10 world traditions. `scrollDown` = tradition (Christian, Islamic, Jewish, Hindu, Buddhist, Sikh, Indigenous, Sufi, Taoist, Pagan). `sideClick` = TTS reads a prayer or meditation from that tradition with cultural context. 5 prayers per tradition (50 total hardcoded). All treated with equal respect. Category: Wellness

### 130. `astro-daily`
Personalized daily astrology. On first launch: `sideClick` = STT birthdate + time (if known). LLM calculates sun sign, moon sign, rising (if time known). Daily: LLM generates a personalized reading based on "current planetary influences" (LLM simulates this poetically). TTS reads. LED: element color (fire=red, earth=green, air=yellow, water=blue). Category: Wellness

---

## BATCH 14 — Safety & Emergency

### 131. `first-aid-pro`
Hands-free first aid guide. Completely voice-driven — works when your hands are occupied. `sideClick` = STT describe the emergency ("someone is choking"). LLM gives step-by-step instructions. TTS speaks each step clearly, pauses, waits for your `sideClick` to advance. LED: red during emergency. Hardcode: CPR, choking, bleeding, burns, shock, seizure, allergic reaction, stroke recognition. Category: Health

### 132. `cpr-coach`
CPR training with real-time timing. TTS teaches compression technique first. `sideClick` = start. Web Audio: metronome at exactly 100-120 BPM (compression rate). LED flashes at each beat. TTS: "Compress... compress... compress... breathe!" Count compressions. After 2 minutes: TTS "Switch!" (AED arrives in scenario). Both adult and infant modes via `scrollDown`. Category: Health

### 133. `emergency-card`
Digital emergency information card. One-time setup: `sideClick` = STT blood type, allergies, medications, emergency contacts, medical conditions. Store encrypted in `R1.storageSet`. On normal open: shows summary on screen. `longPressStart` = "Emergency mode": TTS reads entire card loudly for responders. LED flashes red in emergency mode. Category: Health

### 134. `survival-kit`
Wilderness survival quick reference. Hardcode: fire starting, shelter building, water finding/purifying, plant identification, navigation without compass, signaling, wound care, hypothermia treatment, snakebite protocol. `scrollDown` = topic. `sideClick` = TTS reads full procedure. `doubleSideClick` = quiz: "What's the priority if you're lost in the woods?" LLM validates answer. Category: Outdoors

### 135. `mental-health-911`
Crisis support tool. NOT a replacement for professional help — this is a bridge. Hardcode: crisis line numbers (988, Crisis Text Line). `sideClick` = start grounding techniques (5-4-3-2-1, box breathing, cold water). TTS guides calmly. LLM provides safety planning questions. `doubleSideClick` = TTS reads crisis lines. LED: calm blue throughout. Include disclaimer on screen. Category: Health

### 136. `weather-watch`
Severe weather preparedness. Fetch from `https://api.open-meteo.com/v1/forecast?latitude=40.71&longitude=-74.01&current=weathercode,windspeed_10m,temperature_2m&hourly=precipitation_probability,windgusts_10m&forecast_days=1`. If severe conditions detected (wind > 40mph, heavy precip): LED red flash + TTS warning. `scrollDown` = action guides for: tornado, hurricane, blizzard, flood, lightning. Category: Outdoors

### 137. `safe-companion`
Walking safety companion. `sideClick` = start safe walk. Timer starts. If no activity (`doubleSideClick` to check in) after 15 minutes: LED flash + TTS "Are you safe? Press button to confirm." If no response after 30 min: TTS reads emergency instructions. `scrollUp`/`scrollDown` = set check-in interval. Also: compass heading and pace tracking. Category: Safety

### 138. `poison-control`
Poison and hazard quick reference. `sideClick` = STT: "My child swallowed [substance]." LLM gives immediate action steps and emphasizes calling Poison Control (1-800-222-1222 in US). Hardcodes: household chemical reactions to avoid, do-not-induce-vomit situations, carbon monoxide symptoms, food poisoning signs. Category: Health

### 139. `allergy-voice-card`
Allergy communication card for travel/dining. `sideClick` = STT your allergies. LLM generates clear allergy statement. TTS reads it loudly in: English, Spanish, French, Italian, Japanese, Chinese, German, Arabic (8 languages). `scrollDown` = select language. Shows text on screen in large font. `longPressStart` = save. Category: Health

### 140. `home-safety`
Home safety audit by voice. LLM guides you through a safety checklist: smoke detectors, carbon monoxide detectors, fire extinguisher location, emergency meeting spot, first aid kit, gas shutoff, water shutoff, emergency contacts posted. `sideClick` = confirm each item. Stores completion date. Reminds annually. Category: Home

---

## BATCH 15 — The Weird & Wonderful

### 141. `paradox-explorer`
Famous paradoxes explored interactively. 20 hardcoded paradoxes: Zeno's Arrow, Ship of Theseus, Grandfather Paradox, Unexpected Hanging, Sorites, Fermi, Fermat's Last, etc. TTS explains paradox. `sideClick` = STT your attempted resolution. LLM engages philosophically — never gives "the answer" but helps you think deeper. Category: Learning

### 142. `what-if-machine`
Historical and scientific what-ifs. `sideClick` = STT your counterfactual ("What if the Library of Alexandria hadn't burned?"). LLM reasons through cascading consequences in 3 paragraphs. TTS delivers. Shows: "Ripple Effect" categories (technology, society, culture, religion). `doubleSideClick` = "most likely alternate timeline" summary. Category: Learning

### 143. `lateral-puzzles`
Lateral thinking puzzles (mystery problems). LLM tells you a scenario: "A man walks into a restaurant and orders albatross soup. After one sip, he goes home and kills himself. Why?" You ask yes/no questions via STT. LLM answers "yes," "no," or "irrelevant." `sideClick` = each question. Final guess: `longPressStart`. 10 puzzles per session. Category: Games

### 144. `thought-lab`
Famous thought experiments. 30 hardcoded: Trolley Problem, Schrödinger's Cat, Chinese Room, Veil of Ignorance, Utility Monster, Experience Machine, etc. TTS presents the experiment. `sideClick` = STT your position. LLM probes your reasoning with follow-up challenges. After 3 exchanges: LLM reveals philosophical implications and names the position you took. Category: Learning

### 145. `mystery-person`
Guess who through yes/no questions. LLM secretly picks a real historical or contemporary person. You ask yes/no questions via STT. `sideClick` = each question. LLM tracks remaining clues. `scrollDown` = category hint. After 20 questions: final guess. LLM reveals who it was with a fascinating biography snippet. Category: Games

### 146. `absurd-inventions`
Generate absurd but somehow plausible inventions. `sideClick` = LLM creates a ridiculous invention: name, function, problem it solves, fatal flaw. TTS delivers deadpan. Then: "Would this actually work?" LLM analyzes feasibility. Rate each invention 1-10. `longPressStart` = save to "Patent Pending" list. `doubleSideClick` = TTS reads your collection. Category: Fun

### 147. `conspiracy-buster`
Examine conspiracy theories with critical thinking. `sideClick` = STT name a conspiracy theory. LLM: (1) What do believers claim? (2) What evidence exists? (3) What does the scientific consensus say? (4) Why might people believe this? NEVER ridicules — treats as a critical thinking exercise. `doubleSideClick` = "Conspiracy theory starter kit" (what makes a good critical thinker). Category: Learning

### 148. `philosophy-duel`
Philosophical debate between two thinkers. `scrollDown` = pick two philosophers from list of 20 (Plato, Kant, Nietzsche, Sartre, Marx, Wittgenstein, etc.). `sideClick` = pick a topic ("free will"). LLM generates a debate between the two, each making their strongest argument. TTS reads alternately. `doubleSideClick` = ask a third philosopher to comment. Category: Learning

### 149. `time-capsule`
Write a message to your future self. `sideClick` = STT to record your message ("Dear future me, today I..."). Set a time lock: `scrollUp`/`scrollDown` = lock for 30/90/180/365 days. Stores locked with unlock date in `R1.storageSet`. On open: if before unlock date, TTS: "You have a message locked until [date]." On unlock day: LED celebration, TTS reads your past self's message. Category: Wellness

### 150. `alter-ego`
Create and converse with your alter ego. Setup: `sideClick` = STT describe your ideal alter ego (name, personality, expertise, how they handle challenges differently than you). LLM creates the character. Then: daily challenges. "What would [alter ego] do about [your current challenge]?" STT your challenge. LLM responds AS the alter ego, in their voice. Store character. Category: Wellness

---

## BATCH 16 — R1 Originals (apps that couldn't exist elsewhere)

### 151. `pocket-companion`
A daily check-in with a persistent AI character. You name it on first launch (STT). It remembers you. Every morning: asks one question from 7 rotating categories (mood, plans, feeling, gratitude, challenge, connection, dream). Remembers your answers. After a week: "I've noticed you..." observations. Not a chatbot — a structured companion. Category: Wellness

### 152. `ambient-oracle`
Background ambient soundscape that subtly responds to your movement. Runs continuously. `devicemotion` drives: walking pace = rain intensity, tilt = wind direction, stillness = birdsong emerges. A living audio environment that rewards mindful stillness. LED: movement=blue ripple, stillness=warm white glow. `sideClick` = TTS describes current "scene." Category: Ambient

### 153. `truth-timer`
A lie detector game using voice stress analysis proxy. Ask someone a yes/no question while they hold the device. They say their answer while `longPressStart` is held. Accelerometer measures hand tremor during answer. Baseline taken first (neutral question). Shows "CALM" or "STRESS DETECTED" — totally unscientific but entertaining. LED: green=calm, red=stress. Includes disclaimer. Category: Fun

### 154. `lost-in-music`
Spotify deep listening experience. Requires Spotify. Shows ONLY album art color (LLM describes dominant colors, sets CSS background). LED syncs to beat. Zero text on screen — pure color and light. Beat-synced micro-animations (CSS pulse). `sideClick` = TTS: LLM tells one fascinating fact about the current artist. `doubleSideClick` = show track info. The most immersive Spotify companion possible. Category: Music

### 155. `whisper-phone`
A voice message system between sessions. `longPressStart` = record a whisper for yourself (STT). Set a mood tag (`scrollDown`): URGENT, REMEMBER, IDEA, FEELING. All messages stored with timestamp. On next open: LED color shows mood of pending whispers. `sideClick` = play whispers from oldest. After playing: archive or delete. Category: Tools

### 156. `daily-dare`
One small brave thing per day. Every morning: LLM generates a courage challenge appropriate for your stated comfort level (1-5 via `R1.storageGet` preference). Examples: "Compliment a stranger today," "Say no to one request," "Ask for help with something." `sideClick` = accept dare. End of day: `doubleSideClick` = report back (STT). LED: accepted=blue, completed=green. 30-day courage streak. Category: Wellness

### 157. `memory-weaver`
Weave disparate memories into a narrative. `sideClick` = STT a memory fragment (just a flash — "the smell of my grandmother's kitchen"). After 7 fragments: `doubleSideClick` = LLM weaves them into a cohesive personal essay (TTS reads it). Repeat with 7 more. After 5 sessions (35 fragments): LLM finds the themes. Category: Wellness

### 158. `sound-journal`
Log your sonic environment. `sideClick` = STT describe what you hear right now ("traffic, birds, distant music, someone laughing"). LLM creates a "soundscape entry." After 10 entries: `doubleSideClick` = LLM generates a "sonic portrait" of your life — where you spend time, what your audio environment reveals about you. Category: Creative

### 159. `micro-adventure`
Daily micro-adventure generator. LLM generates one small adventure to complete today: "Walk to the furthest point from home you can reach in 10 minutes and back," "Find something you've never noticed on your regular route," "Ask someone their life story." `sideClick` = accept. `doubleSideClick` = report back (STT). After 30: LLM reveals your adventure pattern. Category: Wellness

### 160. `heartbeat-meditation`
Sync your breathing to your heartbeat. First: tap your heartbeat 10 times (sideClick). App calculates BPM and breath timing (4 beats in, 4 beats out). Canvas: circle expands/contracts to your heart rate. LED pulses at your heartbeat. Web Audio: soft tone at each "beat." Creates profound mind-body connection. Category: Health

---

## BATCH 17 — Final Four

### 161. `eulogy-writer`
Write your own eulogy (as a life direction tool). `sideClick` = STT answer to: "What do you want people to say about you?" LLM structures into: what you stood for, how you treated people, what you built, what you loved. TTS reads it back. `doubleSideClick` = "gap analysis": compares eulogy to how you spent last week (from life-log if available). Category: Wellness

### 162. `invisible-friend`
An AI character who is only voice — never shows on screen. Pure audio experience. `sideClick` = start conversation. LLM plays a specific character (you choose at setup via scroll: Wise Mentor, Curious Child, Old Friend, Future Self). Full voice conversation. Never shows the responses on screen — pure listening. Category: Creative

### 163. `impossible-list`
Your impossible list (Tim Ferriss style). Not a bucket list — things that scare you and excite you. `sideClick` = STT an impossible thing ("Run an ultramarathon," "Learn Japanese"). LLM adds: estimated timeline, first step you could take this week, someone who has done it. `scrollDown` = browse list. `doubleSideClick` = TTS reads "Your most impossible thing" and why it might not be. Category: Wellness

### 164. `last-light`
End-of-day gratitude + release ritual. Every night (detects evening via check-in time). 3 parts: (1) `sideClick` = speak one thing you're grateful for. (2) `sideClick` = speak one thing you're releasing/letting go. (3) `sideClick` = speak one intention for tomorrow. LED dims from white to off over the 3 parts. Web Audio: gentle bell tone after each part. TTS confirms softly. The perfect day closer. Category: Wellness

---

## VERIFICATION

After building your batch, verify each app:
```
node tools/local-builder/verify-app.mjs SLUG1 SLUG2 ...
```

Fix any failures before marking complete.

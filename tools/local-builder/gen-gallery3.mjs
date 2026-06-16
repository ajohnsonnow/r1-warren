// Full gallery resync: emit CREATIONS entries for every app dir NOT already in
// gallery-index, sourcing icon/category/desc from icon-gen/apps.json + the specs
// files, with a hardcoded map for the new vision/collector apps. Prints a coverage
// report; writes the CREATIONS block to gallery3-block.txt for insert-gallery.mjs.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
const ROOT = 'e:/VS_Studio/rabbit-r1-skillz';
const gi = readFileSync(`${ROOT}/gallery-index/index.html`, 'utf8');

// apps already listed
const inGallery = new Set([...gi.matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1]));

// all app dirs (have index.html), minus infra/specials
const SKIP = new Set(['gallery-index', 'split-check', 'app-template']);
const dirs = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !SKIP.has(d.name) && existsSync(`${ROOT}/${d.name}/index.html`))
  .map((d) => d.name);
const missing = dirs.filter((s) => !inGallery.has(s)).sort();

// ---- metadata sources ----
const apps = existsSync(`${ROOT}/tools/icon-gen/apps.json`)
  ? JSON.parse(readFileSync(`${ROOT}/tools/icon-gen/apps.json`, 'utf8')) : [];
const byAppJson = Object.fromEntries(apps.map((a) => [a.name || a.dir, a]));

const specBySlug = {};
for (const f of ['specs.json','specs-big.json','specs-big2.json','specs-big3.json','specs-big4.json','specs-big5.json','specs-big6.json']) {
  if (!existsSync(`${ROOT}/tools/local-builder/${f}`)) continue;
  const arr = JSON.parse(readFileSync(`${ROOT}/tools/local-builder/${f}`, 'utf8'));
  for (const s of arr) specBySlug[s.slug] = { ...s, _src: f };
}

// the 22 vision/collector apps built this session
const VISION = {
  collector:'🗃️', 'card-binder':'🃏', 'coin-tray':'🪙', 'figure-archive':'🎎', 'wine-cellar':'🍷',
  'lego-library':'🧱', 'comic-longbox':'📖', 'sneaker-rack':'👟', 'stamp-album':'✉️',
  'boardgame-shelf':'🎲', 'funko-vault':'🧸', 'book-catalog':'📚', 'vinyl-vault':'💿', 'upc-lookup':'📷',
  'receipt-keeper':'🧾', 'handwriting-notes':'✍️', 'doc-scanner':'📄', 'serial-keeper':'🏷️',
  'pantry-keeper':'🥫', 'photo-journal':'📔', 'collection-value':'💰', 'dupe-finder':'🔍',
};

// map the coarse apps.json categories to cleaner gallery buckets
const CATMAP = {
  'Utility':'Utilities', 'Vision / Camera Apps':'Vision & Camera', 'Experimental / R1-Unique':'Experimental',
  'Generators':'Generators', 'Absurdist Utilities':'Absurdist & Fun', 'Absurdist Immersive Experiences':'Absurdist & Fun',
  'Image Generation':'Image Generation', 'Soundboards & Buttons':'Soundboards', 'Business & Professional':'Business',
  'Virtual Creatures & Pets':'Pets & Creatures', 'Developer Tools':'Developer Tools', 'Rating Games':'Rating Games',
  'Workflow Triggers':'Automation', 'Classic Game Clones':'Games', 'Party & Social Games':'Party & Social',
  'Creative & Generative':'Creative', 'Voice Cloning':'Voice & Audio', 'Vector Search / Personal Knowledge':'Knowledge & Memory',
  'Music Generation':'Music & Audio', 'Education & Learning':'Education', 'Health & Wellness':'Health & Wellness',
  'Multi-Agent Coding':'Developer Tools', 'Home & IoT':'Home & IoT', 'Security & Privacy':'Security',
  'Research':'Research', 'Meta / Infrastructure Apps':'Meta', 'Travel & Navigation':'Travel',
  'Video Generation':'Video', 'Stem Separation':'Music & Audio', '3D Generation':'3D & Print', 'Finance':'Money',
};
// fallback category by specs batch
const SPEC_CAT = {
  'specs.json':'Electronics & Math', 'specs-big.json':'More Tools', 'specs-big4.json':'Reference & Tools',
  'specs-big5.json':'Games & Health', 'specs-big6.json':'Games & Pets',
};

function titleCase(slug) { return slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()); }
function mkDesc(s) {
  const sp = specBySlug[s], aj = byAppJson[s];
  let d = sp?.brief || aj?.description || sp?.title || titleCase(s);
  d = String(d).split(/[.!?]/)[0].trim().replace(/\s+/g, ' ');
  if (d.length > 34) d = d.slice(0, 33).replace(/[\s,;:_-]+\S*$/, '') + '…';
  return d;   // escaping handled at serialize time
}
function mkIcon(s) {
  return VISION[s] || specBySlug[s]?.icon || (byAppJson[s]?.current_emoji || '') || '🔧';
}
// keyword classifier over the slug — primary organizer (first match wins)
const KW = [
  // camera->LLM vision tools (must precede generic plant/health/math rules — first match wins)
  [/(text-extractor-pro|math-lens|plant-id-pro|pill-id|food-macro-cam|whiteboard-reader|art-appraiser|landmark-id|receipt-scanner|wine-label|bug-id|rock-id|sign-translator|outfit-rater)/, 'Vision & Camera'],
  [/(weather-now-r1)/, 'Weather'],
  [/(crypto-ticker-r1|currency-live)/, 'Money & Finance'],
  [/(sun-tracker-r1|planet-finder|iss-tracker)/, 'Outdoors'],
  [/(news-brief-r1|word-lookup)/, 'Reference & Lookup'],
  [/(trivia-quiz)/, 'Brain & Learning'],
  [/(ci-fire-alarm|deploy-watcher|log-streamer)/, 'Developer Tools'],
  [/(unit-economics)/, 'Business'],
  [/(fart-suite)/, 'Soundboards'],
  [/(bureaucracy-sim|main-character-mode|interdimensional-menu|error-404-motivation|scream-rater|burp-rater|evil-laugh-trainer|air-guitar-judge|npc-life-sim)/, 'Fun & Comedy'],
  [/(rock-pet|digital-plant|anxiety-hamster|cat-translator)/, 'Pets & Plants'],
  [/(plot-twist-generator)/, 'Creative'],
  [/(insult-shakespeare|npc-dialogue-box|retroactive-resolution-tracker|cursed-advice-column|local-cryptid-finder|sentient-fridge)/, 'Fun & Comedy'],
  [/(apology-generator|existential-life-coach|argument-settler|breakup-text-grader|passive-aggressive-ai|overconfidence-coach|magic-8ball-deluxe|conspiracy-fact-checker|fortune-cookie-factory|retroactive-story-generator|touch-grass-reminder)/, 'Fun & Comedy'],
  [/(two-truths-one-lie|improv-prompt|icebreaker-cannon|random-persona-generator)/, 'Party & Social'],
  [/(debate-sparring)/, 'Education'],
  [/(icebreaker-cannon)/, 'Party & Social'],
  [/(riddle-master)/, 'Brain & Learning'],
  [/(vent-box)/, 'Health & Body'],
  [/(cold-emailer|proposal-drafter|sop-builder|pitch-deck-outliner|lead-scorer|client-brief)/, 'Business'],
  [/(flashcard-factory|essay-critic|socratic-tutor|debate-sparring|language-immersion)/, 'Education'],
  [/(emergency-card|sober-tracker)/, 'Health & Body'],
  [/(jet-lag-optimizer)/, 'Travel & Personal'],
  [/(rizz-rater|excuse-grader|procrastination-coach|the-algorithm|participation-trophy|tiny-violin|nap-permission-slip)/, 'Fun & Comedy'],
  [/(regex-builder|sql-drafter|schema-to-type|api-tester|openapi-explorer|git-status-pocket)/, 'Developer Tools'],
  [/(vocabulary-daily)/, 'Language & Words'],
  [/(meal-planner|recipe-scaler)/, 'Food & Garden'],
  [/(big-red-button|drama-button|rim-shot|sad-trombone|airhorn|crowd-control|vine-boom|windows-xp-startup|inception-bwaaah|boss-button)/, 'Soundboards'],
  [/(excuse-factory|hot-take-machine|compliment-machine|vibe-checker|complain-o-meter|skill-issue-detector|conspiracy-generator|superpower-assigner|villain-monologue|dad-joke-engine|lore-master|superhero-origin)/, 'Fun & Comedy'],
  [/(space-invaders|tetris-r1|asteroids-r1|frogger-r1|lunar-lander|missile-command|centipede-r1|snake-r1|flappy-r1|breakout-r1|2048-r1|minesweeper-r1|connect-four-r1|battleship-r1|checkers-r1|memory-match-r1|whack-a-mole-r1|simon-says-r1|hot-potato-timer|spin-the-wheel|infinite-runner-r1|dodger-r1|tower-stacker-r1)/, 'Games'],
  [/(desk-chicken|digital-cat|crab-rave|slime-pet|tamagotchi-r1|ambient-oracle|desk-cow|buncho)/, 'Pets & Plants'],
  [/(photo-haiku)/, 'Creative'],
  [/(^|-)(music|chord|rhythm|bass|note|pitch|sonic|dj|drum|minstrel|sound|tone|ear|tap-game)/, 'Music & Sound'],
  [/(^|-)(puzzle|brain|logic|riddle|scramble|cracker|sequence|match-trio|block-rotation|slider|maze|sudoku|memory|cipher|light-switch|pipe-connect)/, 'Brain & Puzzles'],
  [/(^|-)(sport|fitness|situp|sit-up|leg-lift|stand-timer|archery|basketball|dart|golf|tennis|pace-runner|pushup|jog)/, 'Sports & Fitness'],
  [/(^|-)(health|bmi|body-fat|tdee|breathing|medication|pulse|heart|stress|calm|sleep|hydrat|breath|life-pulse|presence-pulse|steady-mode)/, 'Health & Body'],
  [/(^|-)(pet|plant|garden|compost|seed|hardiness|bloom|doctor|vet|hamster|fish|butterfly|rock-evolve|companion|pixel-pet|tiny)/, 'Pets & Plants'],
  [/(^|-)(moon|sky|tide|star|night|sun|daylight|ocean|river|mountain|elevation|barometer|uv-index|humidex|weather|frost|desert|glow-worm|astral|birthstone|birthstone)/, 'Outdoors & Sky'],
  [/(^|-)(timezone|calendar|date|day-counter|work-day|year|month|jet-lag|time-until|time-capsule|seasonal-event|leap-year|gregorian|julian|age-in)/, 'Dates & Time'],
  [/(^|-)(convert|converter|ratio|unit-weight|decimal|fraction|hexadecimal|scientific-notation|fabric-yardage|paper-size|currency-glance|exchange-rate|color-names)/, 'Converters & Units'],
  [/(^|-)(voice|speech|aac|word-draft|novel|voice-commit|word-gun|narrat|script-reader|standup|debater|interview|negotiation)/, 'Voice & Writing'],
  [/(^|-)(language|verlan|etymology|phonetic|phrasebook|phrase-book|phrase|pangram|alliteration|rhyme|synonym|haiku|letter-blast|scrabble|spell|word-scramble)/, 'Language & Words'],
  [/(^|-)(dice|blackjack|horse-racing|pong|spin-wheel|spin-battle|roulette|dare|truth-or|would-you|never-have|whisper-quiz|escape|detective|card-flip|shape-sort|drink-quest)/, 'Games & Party'],
  [/(^|-)(legend|rabbitemon|rogue|hop-kart|burrow-knight|warren-keep|carrot-defense|buncho|desk-cow|tower|stacker|infinite-runner|dodger|quantum-dice)/, 'Games & Arcade'],
  [/(^|-)(travel|flight|passport|visa|suitcase|journey|road-trip|glove-size|hat-size|shoe-lace|ring-size|bra-size)/, 'Travel & Personal'],
  [/(^|-)(secure|recon|opsec|op-sec|threat|signal-tap|safe-zone|beacon|sat-beacon|swarm|proximity|sonic-bomb|net-recon|range-sidearm|field-medic|sidearm|tactical)/, 'Security & Tactical'],
  [/(^|-)(quick-math|mental-math|number-cracker|logic-gates|math-flash)/, 'Math'],
  [/(^|-)(recipe|kitchen|cocktail|brew|compost-mixer|garden-guide)/, 'Kitchen & Garden'],
];
function kwCat(s) { for (const [re, c] of KW) if (re.test(s)) return c; return null; }
function mkCat(s) {
  if (VISION[s]) return 'Collector & Vision';
  const k = kwCat(s); if (k) return k;
  const aj = byAppJson[s];
  const ajc = aj?.category && CATMAP[aj.category];
  if (ajc && ajc !== 'Utilities') return ajc;            // finer apps.json category
  const sp = specBySlug[s];
  if (sp && SPEC_CAT[sp._src]) return SPEC_CAT[sp._src];  // spec batch theme
  if (ajc) return ajc;                                    // 'Utilities' last resort
  return 'More Tools';
}

// fold my keyword labels into the gallery's pre-existing category names (avoid near-duplicate buckets)
const ALIAS = {
  'Music & Sound': 'Audio & Music', 'Brain & Puzzles': 'Brain & Learning', 'Sports & Fitness': 'Fitness',
  'Outdoors & Sky': 'Outdoors', 'Converters & Units': 'Converters', 'Games & Party': 'Games',
  'Games & Arcade': 'Games', 'Games & Health': 'Games', 'Games & Pets': 'Games', 'Math': 'Electronics & Math',
  'Kitchen & Garden': 'Food & Garden', 'Reference & Tools': 'Reference & Lookup', 'More Tools': 'Tools',
};
const groups = {};
for (const s of missing) {
  const cat = ALIAS[mkCat(s)] || mkCat(s);
  (groups[cat] ||= []).push({ name: s, icon: mkIcon(s), desc: mkDesc(s) });
}

// --- safe MERGE into existing CREATIONS (no duplicate-key overwrite) ---
const m = gi.match(/const CREATIONS\s*=\s*\{[\s\S]*?\n\};/);
if (!m) { console.error('FATAL: could not locate CREATIONS object'); process.exit(1); }
const literal = m[0].replace(/^const CREATIONS\s*=\s*/, '').replace(/;\s*$/, '');
const existing = new Function('return (' + literal + ')')();
const existingTotal = Object.values(existing).reduce((n, a) => n + a.length, 0);

const merged = {};
for (const [cat, items] of Object.entries(existing)) merged[cat] = [...items];   // preserve order
let added = 0;
for (const [cat, items] of Object.entries(groups)) {
  const have = new Set((merged[cat] || []).map((a) => a.name));
  const fresh = items.filter((a) => !have.has(a.name));
  merged[cat] = (merged[cat] || []).concat(fresh);
  added += fresh.length;
}

const esc = (x) => String(x).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
let body = 'const CREATIONS = {\n';
for (const [cat, items] of Object.entries(merged)) {
  body += `  '${esc(cat)}': [\n`;
  for (const a of items) body += `    { name: '${esc(a.name)}', icon: '${a.icon || '🔧'}', desc: '${esc(a.desc)}' },\n`;
  body += `  ],\n`;
}
body += '};';

writeFileSync(`${ROOT}/gallery-index/index.html.bak`, gi);                 // backup (no git here)
writeFileSync(`${ROOT}/gallery-index/index.html`, gi.replace(m[0], body));

const newTotal = Object.values(merged).reduce((n, a) => n + a.length, 0);
console.error(`missing on disk: ${missing.length} | merged +${added} new | gallery ${existingTotal} -> ${newTotal} apps | categories ${Object.keys(existing).length} -> ${Object.keys(merged).length}`);
for (const cat of Object.keys(merged).sort((a, b) => merged[b].length - merged[a].length))
  console.error(`  ${String(merged[cat].length).padStart(3)}  ${cat}`);

// Generates gallery-index CREATIONS entries for the 52 locally-built apps,
// pulling icon + a short desc from the spec files. Prints a ready-to-insert block.
import { readFileSync } from 'node:fs';
const ROOT = 'e:/VS_Studio/rabbit-r1-skillz';
const specs = [
  ...JSON.parse(readFileSync(`${ROOT}/tools/local-builder/specs.json`, 'utf8')),
  ...JSON.parse(readFileSync(`${ROOT}/tools/local-builder/specs-big.json`, 'utf8')),
];
const byslug = Object.fromEntries(specs.map((s) => [s.slug, s]));

const CATS = {
  'Electronics & Math': ['resistor-decoder', 'ohms-law', 'led-resistor', 'capacitor-code', 'wire-gauge', 'triangle-solver', 'circle-calc', 'base-converter', 'roman-numeral', 'percent-calc', 'gcd-lcm-finder', 'isbn-check-digit'],
  'Converters': ['shoe-size-convert', 'pace-calculator', 'metric-imperial-matrix', 'hex-color-harmony'],
  'Music & Sound': ['bpm-detector', 'harmonic-chord-finder', 'decibel-reference', 'guitar-string-note', 'morse-encoder-decoder'],
  'Reference & Lookup': ['pantone-hex-lookup', 'clothing-care-decoder', 'star-magnitude-scale', 'knot-quick-ref', 'periodic-quick-lookup', 'olympic-records', 'sun-angle-almanac', 'iso-film-speed', 'time-zone-grid', 'plant-light-guide'],
  'Health & Wellness': ['calories-burned-estimate', 'breathing-pattern-timer', 'cocktail-strength-calc', 'meditation-timer-simple', 'water-intake-log', 'yoga-pose-sequence', 'drink-mixer', 'baking-ratio-scale'],
  'Games & Puzzles': ['poker-hand-ranker', 'dice-roller-advanced', 'sudoku-daily', 'word-ladder-solver', 'hangman-offline', 'emoji-memory-game', 'anagram-finder', 'cryptogram-solver-helper', 'memory-strength-test', 'letter-frequency-analyzer'],
  'Productivity': ['password-strength-meter', 'tv-episode-tracker', 'todo-speech-logger'],
};

function desc(slug) {
  const b = (byslug[slug]?.brief || byslug[slug]?.title || slug);
  let d = b.split(/[.!?]/)[0].trim();          // first clause
  d = d.replace(/\s+/g, ' ');
  if (d.length > 34) d = d.slice(0, 33).replace(/[\s,;:-]+\S*$/, '') + '…';
  return d.replace(/'/g, "\\'");
}

let out = '';
let total = 0;
for (const [cat, slugs] of Object.entries(CATS)) {
  out += `  '${cat}': [\n`;
  for (const s of slugs) {
    const icon = byslug[s]?.icon || '🔧';
    out += `    { name: '${s}', icon: '${icon}', desc: '${desc(s)}' },\n`;
    total++;
  }
  out += `  ],\n`;
}
console.log(out);
console.error(`generated ${total} entries across ${Object.keys(CATS).length} categories`);

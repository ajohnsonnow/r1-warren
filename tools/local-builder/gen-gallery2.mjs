// Generates gallery-index CREATIONS entries for the specs-big2 + specs-big3 apps (99),
// pulling icon + a short desc from the spec files. Warns on any uncovered slug.
import { readFileSync } from 'node:fs';
const ROOT = 'e:/VS_Studio/rabbit-r1-skillz';
const specs = [
  ...JSON.parse(readFileSync(`${ROOT}/tools/local-builder/specs-big2.json`, 'utf8')),
  ...JSON.parse(readFileSync(`${ROOT}/tools/local-builder/specs-big3.json`, 'utf8')),
];
const byslug = Object.fromEntries(specs.map((s) => [s.slug, s]));

const CATS = {
  'Science & Units': ['temperature-converter', 'unit-density', 'volume-scaler', 'water-hardness-scale', 'boiling-point-altitude', 'latitude-longitude-calc', 'distance-on-map', 'shipping-weight-calc'],
  'Health & Body': ['bmi-interactive', 'vitamin-d-calculator', 'sodium-intake-log', 'caffeine-calculator', 'blood-pressure-log', 'calorie-deficit-plan', 'macro-split-builder', 'height-reach-calc', 'wedding-age-calc'],
  'Money & Finance': ['loan-calculator', 'compound-interest', 'expense-splitting', 'tip-calculator-advanced', 'investment-timeline', 'rental-yield-calc', 'periodic-pricing'],
  'Car, Home & Time': ['tire-pressure-calc', 'tire-tread-depth', 'fuel-efficiency-tracker', 'clothing-size-chart', 'food-storage-timer', 'lighting-lumen-guide', 'battery-life-chart', 'sunrise-sunset-calendar'],
  'Music & Color': ['music-key-finder', 'guitar-chord-voicings', 'color-contrast-checker', 'rgb-to-hsv', 'pantone-number-lookup', 'audio-frequency-chart', 'sound-pressure-level', 'color-temperature-ref'],
  'Tech & Data': ['encryption-strength', 'hash-collision-risk', 'uptime-percentage-calc', 'database-size-estimate', 'api-rate-limit-planner', 'latency-converter', 'screen-ppi-calculator'],
  'Crafts & Maker': ['knit-calculator', 'fabric-shrinkage-calc', 'vinyl-cut-measurer', 'sewing-seam-allowance', 'embroidery-floss-calc', 'upholstery-yardage', 'bead-pattern-scaler', 'macrame-cord-estimate', 'candle-wax-calc', 'soap-lye-calculator', 'resin-mixing-guide', 'mosaic-tile-counter', 'glaze-ceramic-mixer', 'jewelry-metal-calc', 'wire-gauge-jewelry', 'eyelet-spacing-calc', 'tie-dye-pattern', 'polymer-clay-scale', 'fabric-dye-calc', 'leather-care-timer', 'wood-finishing-guide', 'spice-rack-matcher'],
  'Food & Garden': ['cocktail-fallback', 'book-pages-tracker', 'garden-spacing-guide', 'herb-curing-timer', 'beer-og-abv-calc', 'bread-baker-formula', 'paint-mix-converter'],
  '3D Printing': ['filament-weight-check', 'print-bed-adhesion', 'nozzle-size-impact', 'layer-height-calc', 'resin-exposure-chart', 'miniature-scale-conv'],
  'Photo & Video': ['frame-matting-calc', 'photo-print-scale', 'f-stop-aperture-calc', 'shutter-speed-blur', 'exposure-triangle', 'video-fps-duration', 'slow-mo-frame-calc', 'stop-motion-sequence', 'animation-frame-chart', 'audio-trim-calc', 'compression-ratio-test', 'broadcast-color-check', 'closed-caption-timing', 'production-budget-item', 'video-bitrate-calculator', 'image-compression-math', 'aspect-ratio-scaler'],
};

function desc(slug) {
  let d = (byslug[slug]?.brief || byslug[slug]?.title || slug).split(/[.!?]/)[0].trim().replace(/\s+/g, ' ');
  if (d.length > 34) d = d.slice(0, 33).replace(/[\s,;:_-]+\S*$/, '') + '…';
  return d.replace(/'/g, "\\'");
}

const covered = new Set(Object.values(CATS).flat());
const missing = specs.map((s) => s.slug).filter((s) => !covered.has(s));
const phantom = [...covered].filter((s) => !byslug[s]);
if (missing.length) console.error('UNCOVERED specs (not in any category):', missing.join(', '));
if (phantom.length) console.error('PHANTOM slugs (in CATS but not in specs):', phantom.join(', '));

let out = '', total = 0;
for (const [cat, slugs] of Object.entries(CATS)) {
  out += `  '${cat}': [\n`;
  for (const s of slugs) {
    if (!byslug[s]) continue;
    out += `    { name: '${s}', icon: '${byslug[s].icon || '🔧'}', desc: '${desc(s)}' },\n`;
    total++;
  }
  out += `  ],\n`;
}
console.log(out);
console.error(`generated ${total} entries across ${Object.keys(CATS).length} categories`);

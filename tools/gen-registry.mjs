#!/usr/bin/env node
/**
 * gen-registry.mjs — Single-source-of-truth registry generator for The Warren.
 *
 * Scans all app dirs at the repo root (dirs containing index.html with a
 * kebab-case name), extracts the <title> tag, preserves existing metadata from
 * the current warren-apps.js WARREN_APPS[], and emits:
 *
 *   shared/warren-apps.js  — Full WARREN_APPS[] with every real app
 *   CATALOG.md             — Human-readable catalog with accurate counts
 *
 * Usage:
 *   node tools/gen-registry.mjs [--dry-run]
 *
 * --dry-run  prints stats only; does not write files.
 */

import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DRY  = process.argv.includes('--dry-run');

// Dirs at root that are NOT apps
const EXCLUDED = new Set([
  'tools', 'shared', 'docs', 'admin', 'gallery-index', 'devnotes',
  'r1-launcher', 'clawhound', 'assets', 'backend', 'lint-audit',
  'terms',
  'node_modules', '.git', '.claude', '.vscode', '.github',
]);

// Keyword → category heuristic (applied to app id when no existing entry)
const CATEGORY_RULES = [
  [/snake|chess|asteroids|2048|puzzle|trivia|quiz|game|dare|dungeon|escape|battle|hunt|maze|knight|defend|tower|word|card|rpg|sudoku|bingo|dice|rng|mystery|clue|cluedo|jeopardy|riddle|hangman|memory|simon|tetris|sokoban|boggle|connect|mine|pacman|pong|platform|shooter|racing|runner|endless|rogue|orb|bubble|burst|break|cannon|golf|baseball|football|basketball|soccer|bowling|tennis|ping|pool|target|aim|sniper|adventure|quest|story|oracle|choose|fate|crystal|tarot|horoscope|astro/i, 'games'],
  [/music|beat|chord|key|note|scale|bpm|drum|synth|loop|compose|ambient|binaural|sound|melody|guitar|piano|tune|rhythm|audio|voice.*aac|aac|morse|bird.*call|call.*bird|id.*bird/i, 'audio'],
  [/breath|meditat|mindful|calm|relax|stress|sleep|mood|mental|crisis|ptsd|therapy|gratitude|affirm|positive|mantra|chakra|emotion|empath|anxiety|panic|grief|trauma|heal|wellness|journal.*mind|body.*scan/i, 'wellness'],
  [/learn|study|flash|vocab|lang|translate|math|science|history|geo|capital|element|periodic|chem|phys|astro|constellation|geography|country|flag|sign.*lang|asl|braille|read|literacy|spell|grammar|code.*learn|teach|tutor|exam|test.*prep|sat|act|gre|gmat|lsat|mcat/i, 'learning'],
  [/health|medic|bmi|calorie|water|hydrat|nutrition|vitamin|allergy|pain|symptom|first.*aid|cpr|pill|drug|dose|blood|pulse|heart|weight|exercise|workout|yoga|stretch|posture|ergon|poison|vet|pet.*health/i, 'health'],
  [/art|draw|sketch|paint|color|colour|pixel|design|creative|story.*creat|poem|novel|write|generat.*text|generat.*image|stable.*diff|midjourney|dall|image.*gen|photo|filter|effect|aesthetic|style.*transfer|pattern|mandala|fractal/i, 'creative'],
  [/budget|money|finance|invest|stock|crypto|coin|tax|expense|saving|loan|debt|retire|portfolio|wealth|earn|income|profit|loss|dividend|bond|fund|etf|forex|trade|bank|credit|card.*spend|tip.*calc|split.*bill|bill.*split/i, 'finance'],
  [/trail|hike|camp|outdoor|nature|weather|star.*gaz|moon|sun|compass|map|navigation|nav|bird|plant|tree|flower|mushroom|fish|hunt|wild|survival|orienteer|terrain|altitude|elevation|forecast/i, 'outdoor'],
  [/vision|camera|scan|qr|barcode|ocr|object.*detect|face|recogni|classify|label|identify|detect|ar|augment|machine.*learn|ml.*|.*\.ml|neural|gpt|llm|ai.*model|model.*ai|caption|transcri/i, 'vision'],
];

function guessCategory(id) {
  for (const [re, cat] of CATEGORY_RULES) {
    if (re.test(id)) return cat;
  }
  return 'fun'; // default
}

async function extractTitle(filePath) {
  try {
    const html = await readFile(filePath, 'utf8');
    const m = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (m) return m[1].trim();
  } catch {}
  return null;
}

async function scanApps() {
  const entries = await readdir(ROOT, { withFileTypes: true });
  const apps = [];

  for (const e of entries) {
    if (!e.isDirectory()) continue;
    if (EXCLUDED.has(e.name)) continue;
    // Skip dirs that aren't clean kebab-case (malformed paths, "PowerShell 7.6.2", etc.)
    if (!/^[a-z0-9][a-z0-9-]*$/.test(e.name)) continue;

    const indexPath = join(ROOT, e.name, 'index.html');
    try {
      await stat(indexPath);
    } catch {
      continue; // no index.html
    }

    const title = await extractTitle(indexPath) || e.name;
    apps.push({ id: e.name, title });
  }

  return apps.sort((a, b) => a.id.localeCompare(b.id));
}

async function loadExistingApps() {
  try {
    const src = await readFile(join(ROOT, 'shared', 'warren-apps.js'), 'utf8');
    // Extract WARREN_APPS array via regex (safe since it's our own generated file)
    const m = src.match(/const WARREN_APPS\s*=\s*(\[[\s\S]*?\n\];)/);
    if (!m) return new Map();
    // eslint-disable-next-line no-new-func
    const arr = Function(`"use strict"; return ${m[1]}`)();
    return new Map(arr.map(a => [a.id, a]));
  } catch { return new Map(); }
}

function buildEntry(scanned, existing) {
  const ex = existing.get(scanned.id);
  if (ex) {
    // Preserve curated metadata; update title if blank
    return { ...ex, title: ex.title || scanned.title };
  }
  return {
    id:          scanned.id,
    title:       scanned.title,
    category:    guessCategory(scanned.id),
    description: '',
    tags:        [],
    featured:    false,
    isNew:       false,
  };
}

// ── CATALOG.md ─────────────────────────────────────────────────────────────

const CAT_LABELS = {
  games: 'Games', tools: 'Tools', wellness: 'Wellness', creative: 'Creative',
  learning: 'Learning', health: 'Health', audio: 'Audio', fun: 'Fun',
  vision: 'Vision & AI', finance: 'Finance', outdoor: 'Outdoors',
};

function buildCatalog(entries) {
  const bycat = {};
  for (const e of entries) {
    const c = e.category || 'fun';
    (bycat[c] = bycat[c] || []).push(e);
  }

  let md = `# The Warren — Complete App Catalog\n\n`;
  md += `All **${entries.length}** Creations, grouped by category. `;
  md += `Every entry links to its app folder. `;
  md += `Generated by \`tools/gen-registry.mjs\` — do not edit by hand.\n\n`;
  md += `## Categories\n\n`;

  for (const [cat, label] of Object.entries(CAT_LABELS)) {
    const apps = bycat[cat] || [];
    if (!apps.length) continue;
    md += `### ${label} (${apps.length})\n\n`;
    md += `| App | ID |\n| --- | --- |\n`;
    for (const a of apps.sort((x,y) => x.title.localeCompare(y.title))) {
      md += `| ${a.title} | [\`${a.id}\`](${a.id}/) |\n`;
    }
    md += `\n`;
  }

  // Uncategorised bucket
  const other = entries.filter(e => !CAT_LABELS[e.category]);
  if (other.length) {
    md += `### Other (${other.length})\n\n`;
    md += `| App | ID |\n| --- | --- |\n`;
    for (const a of other.sort((x,y) => x.title.localeCompare(y.title))) {
      md += `| ${a.title} | [\`${a.id}\`](${a.id}/) |\n`;
    }
    md += `\n`;
  }

  return md;
}

// ── warren-apps.js patch ────────────────────────────────────────────────────

async function patchWarrenApps(entries) {
  const src = await readFile(join(ROOT, 'shared', 'warren-apps.js'), 'utf8');

  // Update totalApps in WARREN_CONFIG (if still present)
  // Update WARREN_CATEGORIES count fields
  // Replace WARREN_APPS array
  const counts = {};
  for (const e of entries) counts[e.category] = (counts[e.category] || 0) + 1;

  const arrLiteral = '[\n' + entries.map(e => {
    const fields = [`  {`];
    fields.push(`    id: ${JSON.stringify(e.id)},`);
    fields.push(`    title: ${JSON.stringify(e.title)},`);
    fields.push(`    category: ${JSON.stringify(e.category)},`);
    if (e.description) fields.push(`    description: ${JSON.stringify(e.description)},`);
    if (e.longDescription) fields.push(`    longDescription: ${JSON.stringify(e.longDescription)},`);
    if (e.tags?.length) fields.push(`    tags: ${JSON.stringify(e.tags)},`);
    if (e.featured) fields.push(`    featured: true,`);
    if (e.isNew)    fields.push(`    isNew: true,`);
    fields.push(`  }`);
    return fields.join('\n');
  }).join(',\n') + '\n]';

  let out = src.replace(/const WARREN_APPS\s*=\s*\[[\s\S]*?\n\];/, `const WARREN_APPS = ${arrLiteral};`);

  // Update category counts
  out = out.replace(
    /(\{[^}]*id:\s*'all'[^}]*count:\s*)\d+/,
    (_, pre) => pre + entries.length,
  );
  for (const [cat, label] of Object.entries(CAT_LABELS)) {
    const n = counts[cat] || 0;
    out = out.replace(
      new RegExp(`(\\{[^}]*id:\\s*'${cat}'[^}]*count:\\s*)\\d+`),
      (_, pre) => pre + n,
    );
  }

  return out;
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('Scanning app directories…');
  const scanned  = await scanApps();
  const existing = await loadExistingApps();
  const entries  = scanned.map(s => buildEntry(s, existing));

  const catCounts = {};
  for (const e of entries) catCounts[e.category] = (catCounts[e.category] || 0) + 1;

  console.log(`\nFound ${entries.length} real apps`);
  console.log('Category breakdown:');
  for (const [cat, n] of Object.entries(catCounts).sort((a,b) => b[1]-a[1])) {
    console.log(`  ${(CAT_LABELS[cat] || cat).padEnd(14)} ${n}`);
  }
  const curated   = entries.filter(e => existing.has(e.id)).length;
  const newStubs  = entries.length - curated;
  console.log(`\n  Curated entries kept: ${curated}`);
  console.log(`  New stub entries:     ${newStubs}`);

  if (DRY) {
    console.log('\n[dry-run] No files written.');
    return;
  }

  const catalog = buildCatalog(entries);
  await writeFile(join(ROOT, 'CATALOG.md'), catalog, 'utf8');
  console.log('\nWrote CATALOG.md');

  const appsJs = await patchWarrenApps(entries);
  await writeFile(join(ROOT, 'shared', 'warren-apps.js'), appsJs, 'utf8');
  console.log('Wrote shared/warren-apps.js');

  console.log('\nDone. Update README.md app count if needed.');
}

main().catch(e => { console.error(e); process.exit(1); });

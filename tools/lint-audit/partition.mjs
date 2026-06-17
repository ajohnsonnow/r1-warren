// Greedy-balances the fix-list apps into N disjoint batches (by finding count) so each
// remediation agent gets a comparable load and a non-overlapping set of files (write-race safe).
// Usage: node partition.mjs [N=12]
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const N = Number(process.argv[2] || 12);
const { perApp } = JSON.parse(readFileSync(join(HERE, 'fix-list.json'), 'utf8'));

const apps = Object.entries(perApp).map(([app, f]) => ({ app, n: f.length }))
  .sort((a, b) => b.n - a.n);

const bins = Array.from({ length: N }, () => ({ apps: [], total: 0 }));
for (const a of apps) {
  const bin = bins.reduce((m, b) => (b.total < m.total ? b : m), bins[0]);
  bin.apps.push(a.app); bin.total += a.n;
}

writeFileSync(join(HERE, 'batches.json'), JSON.stringify(bins.map(b => b.apps), null, 2));
console.log(`Partitioned ${apps.length} apps into ${N} batches:\n`);
bins.forEach((b, i) => console.log(`Batch ${String(i).padStart(2)}: ${String(b.total).padStart(3)} findings, ${String(b.apps.length).padStart(2)} apps  [${b.apps.slice(0, 6).join(', ')}${b.apps.length > 6 ? ', …' : ''}]`));
console.log(`\n-> tools/lint-audit/batches.json`);

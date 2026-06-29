/* Phase D1 — fix the top-level-await FATAL cluster. Each app has an enclosing function that uses
 * `await` (gamification API) but is not declared async -> parse-time SyntaxError -> whole app dead.
 * Fix: mark the enclosing function async. Callers are fire-and-forget (return value unused), verified.
 *   node audit-2026-06-29/fix-await.mjs [--dry]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
const DRY = process.argv.includes("--dry");

const TARGETS = {
  "attention-test": "endSession", "cognitive-coach": "endSession", "logic-master": "endSession",
  "mental-math-master": "endSession", "n-back": "endSession", "pattern-detective": "endSession",
  "spatial-navigator": "endSession", "stroop-master": "endSession", "word-fluency": "endSession",
  "working-memory": "validateResponse",
};

for (const [slug, fn] of Object.entries(TARGETS)) {
  const file = join(ROOT, slug, "index.html");
  const html = readFileSync(file, "utf8");
  const decl = new RegExp(`(?<!async\\s)function\\s+${fn}\\s*\\(`);
  if (!decl.test(html)) { console.log(`SKIP ${slug}: no non-async 'function ${fn}(' found`); continue; }
  const out = html.replace(decl, `async function ${fn}(`);
  if (out === html) { console.log(`SKIP ${slug}: no change`); continue; }
  if (DRY) { console.log(`would fix ${slug}: function ${fn}( -> async function ${fn}(`); continue; }
  writeFileSync(file, out);
  console.log(`fixed ${slug}: async function ${fn}()`);
}
console.log(DRY ? "\n(dry run)" : "\nDone. Re-run operability on these slugs to verify FATAL -> OK.");

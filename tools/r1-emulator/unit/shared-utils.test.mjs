/* Function-level unit tests for shared utilities. Run: node --test tools/r1-emulator/unit/
 * These exercise the pure logic in shared/r1-sdk-helpers.js (which exports via module.exports
 * when required in Node). */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const R1 = require("../../../shared/r1-sdk-helpers.js");

test("clamp bounds a value", () => {
  assert.equal(R1.clamp(5, 0, 10), 5);
  assert.equal(R1.clamp(-3, 0, 10), 0);
  assert.equal(R1.clamp(99, 0, 10), 10);
});

test("formatTime renders mm:ss zero-padded", () => {
  assert.equal(R1.formatTime(0), "00:00");
  assert.equal(R1.formatTime(65), "01:05");
  assert.equal(R1.formatTime(3599), "59:59");
});

test("truncate respects max length and adds ellipsis", () => {
  assert.equal(R1.truncate("hello", 10), "hello");
  const t = R1.truncate("abcdefghijklmnopqrstuvwxyz", 10);
  assert.ok(t.length <= 10);
  assert.ok(t.endsWith("…"));
});

test("storage round-trips JSON via base64", async () => {
  const store = new Map();
  global.window = {
    creationStorage: {
      plain: {
        getItem: (k) => Promise.resolve(store.has(k) ? store.get(k) : null),
        setItem: (k, v) => { store.set(k, v); return Promise.resolve(); },
        removeItem: (k) => { store.delete(k); return Promise.resolve(); },
        keys: () => Promise.resolve([...store.keys()]),
      },
    },
  };
  const value = { a: 1, b: "x", c: [1, 2, 3] };
  await R1.storageSet("k", value);
  const raw = store.get("k");
  assert.ok(/^[A-Za-z0-9+/]+=*$/.test(raw), "stored value must be base64-encoded (R1 spec)");
  assert.deepEqual(await R1.storageGet("k"), value);
  assert.equal(await R1.storageGet("missing"), null);
});

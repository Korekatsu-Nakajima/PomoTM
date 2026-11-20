import test from "node:test";
import assert from "node:assert/strict";
import { readFirstValidJson } from "../src/lib/storageCompatibility.ts";

class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

function storageWith(values) {
  const storage = new MemoryStorage();
  for (const [key, value] of Object.entries(values)) storage.setItem(key, JSON.stringify(value));
  return storage;
}

const progress = {
  goldenTomatoes: 7,
  activeBuffs: { doubleDrop: true, balloonBoost: false, goldBoost: true },
  buffRemaining: { doubleDrop: 120, balloonBoost: 0, goldBoost: 90 },
  itemCounts: { doubleDrop: 2, balloonBoost: 4, goldBoost: 6 },
  unlockedItems: { ufo: true, bird: true, balloon: false, octopus: true },
};

test("deployed Focus game keys preserve tomatoes, Gold, items, buffs, and unlocks", () => {
  const storage = storageWith({
    "tomato-focus:v1": { normal: 12, gold: 3 },
    "tomato-focus:progress:v1": progress,
  });
  const counts = readFirstValidJson(storage, ["tomato-focus:v1", "tomato-Pomo:v1"], (value) => value);
  const storedProgress = readFirstValidJson(storage, ["tomato-focus:progress:v1", "tomato-Pomo:progress:v1"], (value) => value);
  assert.deepEqual(counts, { normal: 12, gold: 3 });
  assert.equal(storedProgress.goldenTomatoes, 7);
  assert.deepEqual(storedProgress.itemCounts, progress.itemCounts);
  assert.deepEqual(storedProgress.activeBuffs, progress.activeBuffs);
  assert.deepEqual(storedProgress.unlockedItems, progress.unlockedItems);
});

test("deployed Focus keys take precedence over accidental Pomo keys", () => {
  const storage = storageWith({
    "tomato-focus:v1": { normal: 20, gold: 2 },
    "tomato-Pomo:v1": { normal: 1, gold: 1 },
    "tomato-focus:progress:v1": { ...progress, goldenTomatoes: 8 },
    "tomato-Pomo:progress:v1": { ...progress, goldenTomatoes: 1 },
  });
  assert.deepEqual(readFirstValidJson(storage, ["tomato-focus:v1", "tomato-Pomo:v1"], (value) => value), { normal: 20, gold: 2 });
  assert.equal(readFirstValidJson(storage, ["tomato-focus:progress:v1", "tomato-Pomo:progress:v1"], (value) => value).goldenTomatoes, 8);
});

test("accidental Pomo keys are recovered only when deployed keys are absent", () => {
  const storage = storageWith({
    "tomato-Pomo:v1": { normal: 9, gold: 4 },
    "tomato-Pomo:progress:v1": progress,
  });
  assert.deepEqual(readFirstValidJson(storage, ["tomato-focus:v1", "tomato-Pomo:v1"], (value) => value), { normal: 9, gold: 4 });
  const storedProgress = readFirstValidJson(storage, ["tomato-focus:progress:v1", "tomato-Pomo:progress:v1"], (value) => value);
  assert.equal(storedProgress.goldenTomatoes, 7);
  assert.deepEqual(storedProgress.itemCounts, progress.itemCounts);
});

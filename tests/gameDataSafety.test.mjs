import test from "node:test";
import assert from "node:assert/strict";
import { preserveGuestGameData, readGameDataBackup, removeGameDataBackup } from "../src/lib/gameDataBackup.ts";

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

const snapshot = {
  version: 1,
  counts: { normal: 12, gold: 3 },
  goldenTomatoes: 7,
  activeBuffs: { doubleDrop: true, balloonBoost: false, goldBoost: true },
  buffRemaining: { doubleDrop: 120, balloonBoost: 0, goldBoost: 90 },
  itemCounts: { doubleDrop: 2, balloonBoost: 4, goldBoost: 6 },
  unlockedItems: { ufo: true, bird: true, balloon: false, octopus: true },
  maxAltitude: 2345.5,
  totalGoldTomatoes: 19,
};
const valid = (value) => value?.version === 1 && Number.isSafeInteger(value.goldenTomatoes) && Number.isSafeInteger(value.totalGoldTomatoes);

test("Guest backup preserves Gold, totals, tomatoes, buffs, items, unlocks, and altitude", () => {
  const storage = new MemoryStorage();
  preserveGuestGameData(storage, "a".repeat(64), snapshot, valid, "2026-11-06T00:00:00.000Z");
  const backup = readGameDataBackup(storage, "a".repeat(64), valid);
  assert.deepEqual(backup.data, snapshot);
});

test("backup is scoped to the destination account and explicitly removable", () => {
  const storage = new MemoryStorage();
  preserveGuestGameData(storage, "a".repeat(64), snapshot, valid);
  assert.equal(readGameDataBackup(storage, "b".repeat(64), valid), null);
  removeGameDataBackup(storage, "a".repeat(64));
  assert.equal(readGameDataBackup(storage, "a".repeat(64), valid), null);
});

test("unverifiable backup aborts before account data can replace the device snapshot", () => {
  const storage = new MemoryStorage();
  storage.setItem = () => undefined;
  assert.throws(() => preserveGuestGameData(storage, "a".repeat(64), snapshot, valid), /could not be verified/);
});


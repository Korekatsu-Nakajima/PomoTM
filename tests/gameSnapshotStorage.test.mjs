import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTIVE_GAME_SNAPSHOT_STORAGE_KEY,
  commitGameSnapshot,
  readCommittedGameSnapshot,
  readCommittedGameSnapshotForOwner,
} from "../src/lib/gameSnapshotStorage.ts";

class MemoryStorage {
  values = new Map();
  failNextWrite = false;
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) {
    if (this.failNextWrite) {
      this.failNextWrite = false;
      throw new Error("quota exceeded");
    }
    this.values.set(key, String(value));
  }
  removeItem(key) { this.values.delete(key); }
}

const ownerA = "a".repeat(64);
const ownerB = "b".repeat(64);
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
const newerSnapshot = {
  ...snapshot,
  goldenTomatoes: 8,
  totalGoldTomatoes: 20,
  itemCounts: { ...snapshot.itemCounts, goldBoost: 7 },
};
const valid = (value) => value?.version === 1
  && Number.isSafeInteger(value?.counts?.normal)
  && Number.isSafeInteger(value?.counts?.gold)
  && Number.isSafeInteger(value?.goldenTomatoes)
  && Number.isSafeInteger(value?.totalGoldTomatoes)
  && typeof value?.activeBuffs?.doubleDrop === "boolean"
  && Number.isSafeInteger(value?.buffRemaining?.doubleDrop)
  && Number.isSafeInteger(value?.itemCounts?.goldBoost)
  && typeof value?.unlockedItems?.octopus === "boolean"
  && Number.isFinite(value?.maxAltitude);

test("canonical game snapshot commits and reads every game and Gold field as one generation", () => {
  const storage = new MemoryStorage();
  const committed = commitGameSnapshot(storage, ownerA, snapshot, valid, "generation-1");

  assert.equal(committed.generation, "generation-1");
  assert.deepEqual(readCommittedGameSnapshot(storage, valid)?.data, snapshot);
  assert.deepEqual(readCommittedGameSnapshotForOwner(storage, ownerA, valid)?.data, snapshot);
});

test("a failed canonical write preserves the last complete snapshot", () => {
  const storage = new MemoryStorage();
  commitGameSnapshot(storage, ownerA, snapshot, valid, "generation-1");
  storage.failNextWrite = true;

  assert.throws(
    () => commitGameSnapshot(storage, ownerA, newerSnapshot, valid, "generation-2"),
    /quota exceeded/,
  );
  const recovered = readCommittedGameSnapshot(storage, valid);
  assert.equal(recovered?.generation, "generation-1");
  assert.deepEqual(recovered?.data, snapshot);
});

test("owner-scoped reads reject another account and Guest cannot read an account snapshot", () => {
  const storage = new MemoryStorage();
  commitGameSnapshot(storage, ownerA, snapshot, valid, "generation-1");

  assert.equal(readCommittedGameSnapshotForOwner(storage, ownerB, valid), null);
  assert.equal(readCommittedGameSnapshotForOwner(storage, null, valid), null);
});

test("waiting readers load the current committed generation rather than a stale event payload", () => {
  const storage = new MemoryStorage();
  commitGameSnapshot(storage, ownerA, snapshot, valid, "generation-1");
  const staleEventPayload = storage.getItem(ACTIVE_GAME_SNAPSHOT_STORAGE_KEY);
  commitGameSnapshot(storage, ownerA, newerSnapshot, valid, "generation-2");

  assert.notEqual(storage.getItem(ACTIVE_GAME_SNAPSHOT_STORAGE_KEY), staleEventPayload);
  const current = readCommittedGameSnapshotForOwner(storage, ownerA, valid);
  assert.equal(current?.generation, "generation-2");
  assert.deepEqual(current?.data, newerSnapshot);
});

test("invalid or incomplete canonical data is never adopted", () => {
  const storage = new MemoryStorage();
  storage.setItem(ACTIVE_GAME_SNAPSHOT_STORAGE_KEY, JSON.stringify({
    version: 1,
    generation: "incomplete",
    ownerHash: ownerA,
    data: { version: 1, goldenTomatoes: 99 },
  }));

  assert.equal(readCommittedGameSnapshot(storage, valid), null);
});

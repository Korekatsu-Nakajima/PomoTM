import test from "node:test";
import assert from "node:assert/strict";
import { beginAccountLinking, finishAccountLinking, isAccountLinkingActive } from "../src/lib/authLifecycle.ts";
import { withExclusiveBrowserLock } from "../src/lib/browserLock.ts";
import { commitGameSnapshot, readCommittedGameSnapshotForOwner } from "../src/lib/gameSnapshotStorage.ts";
import { executeStudyImport, createStudyImportTransaction, retainUnimportedSessions } from "../src/lib/studyImport.ts";
import {
  ACCOUNT_OUTBOX_PREFIX,
  drainPendingFocusSessions,
  GUEST_STUDY_STORAGE_KEY,
  stagePendingFocusSession,
} from "../src/lib/studyPersistence.ts";

class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

function studySession(index) {
  return {
    sessionId: `00000000-0000-4000-8000-${index.toString(16).padStart(12, "0")}`,
    completedAt: new Date(Date.UTC(2026, 10, 9, 0, index)).toISOString(),
    focusDurationSeconds: 1500,
    completionStatus: "completed",
  };
}

const gameSnapshot = {
  version: 1,
  counts: { normal: 2, gold: 1 },
  goldenTomatoes: 4,
  activeBuffs: { doubleDrop: false, balloonBoost: false, goldBoost: false },
  buffRemaining: { doubleDrop: 0, balloonBoost: 0, goldBoost: 0 },
  itemCounts: { doubleDrop: 1, balloonBoost: 2, goldBoost: 3 },
  unlockedItems: { ufo: true, bird: false, balloon: false, octopus: true },
  maxAltitude: 300,
  totalGoldTomatoes: 9,
};
const validGame = (value) => value?.version === 1
  && Number.isSafeInteger(value?.goldenTomatoes)
  && Number.isSafeInteger(value?.totalGoldTomatoes)
  && Number.isSafeInteger(value?.itemCounts?.goldBoost);

function serialLocks() {
  let tail = Promise.resolve();
  return {
    request(_name, callback) {
      const result = tail.then(callback);
      tail = result.then(() => undefined, () => undefined);
      return result;
    },
  };
}

test("F-01 x F-03: durable Focus journal survives fail-closed locking and drains under Web Locks", async () => {
  const storage = new MemoryStorage();
  const owner = "a".repeat(64);
  stagePendingFocusSession(storage, owner, studySession(1));
  await assert.rejects(
    withExclusiveBrowserLock("study-storage", async () => undefined, { locks: null }),
    /Web Locks API is required/,
  );

  const outbox = await withExclusiveBrowserLock("study-storage", async () => (
    drainPendingFocusSessions(storage, owner, `${ACCOUNT_OUTBOX_PREFIX}${owner}`)
  ), { locks: serialLocks() });
  assert.deepEqual(outbox, [studySession(1)]);
});

test("F-01 x F-04: verified import cleanup preserves a Focus session added after the snapshot", async () => {
  const storage = new MemoryStorage();
  const imported = studySession(1);
  const later = studySession(2);
  stagePendingFocusSession(storage, null, imported);
  const snapshot = drainPendingFocusSessions(storage, null, GUEST_STUDY_STORAGE_KEY);
  const transaction = createStudyImportTransaction("a".repeat(64), "UTC", snapshot);
  await executeStudyImport(transaction, {
    targetOwnerHash: transaction.targetOwnerHash,
    isTargetCurrent: () => true,
    upload: async (chunk) => ({ verifiedSessionIds: chunk.map((entry) => entry.sessionId) }),
    verify: async () => ({ timeZone: "UTC", daily: [], summary: { totalFocusSessions: 1, totalFocusSeconds: 1500, activeStudyDays: 1, currentStreak: 1, longestStreak: 1 } }),
    persist: () => undefined,
  });
  stagePendingFocusSession(storage, null, later);
  const currentGuest = drainPendingFocusSessions(storage, null, GUEST_STUDY_STORAGE_KEY);
  assert.deepEqual(retainUnimportedSessions(currentGuest, new Set(snapshot.map((entry) => entry.sessionId))), [later]);
});

test("F-02 x F-04/F-05: linking gate suppresses Study upload and Game hydration until success", () => {
  const storage = new MemoryStorage();
  const owner = "a".repeat(64);
  let studyUploads = 0;
  const hydrateAccountData = () => {
    if (isAccountLinkingActive()) return;
    studyUploads += 1;
    commitGameSnapshot(storage, owner, gameSnapshot, validGame, "linked");
  };
  const token = beginAccountLinking();
  hydrateAccountData();
  assert.equal(studyUploads, 0);
  assert.equal(readCommittedGameSnapshotForOwner(storage, owner, validGame), null);
  finishAccountLinking(token);
  hydrateAccountData();
  assert.equal(studyUploads, 1);
  assert.deepEqual(readCommittedGameSnapshotForOwner(storage, owner, validGame)?.data, gameSnapshot);
});

test("F-03 x F-05: serialized writers publish only complete canonical Game generations", async () => {
  const storage = new MemoryStorage();
  const owner = "a".repeat(64);
  const locks = serialLocks();
  const newer = { ...gameSnapshot, goldenTomatoes: 5, totalGoldTomatoes: 10 };
  await Promise.all([
    withExclusiveBrowserLock("game", async () => {
      commitGameSnapshot(storage, owner, gameSnapshot, validGame, "first");
    }, { locks }),
    withExclusiveBrowserLock("game", async () => {
      commitGameSnapshot(storage, owner, newer, validGame, "second");
    }, { locks }),
  ]);
  const committed = readCommittedGameSnapshotForOwner(storage, owner, validGame);
  assert.equal(committed?.generation, "second");
  assert.deepEqual(committed?.data, newer);
});

import test from "node:test";
import assert from "node:assert/strict";
import { hashUserIdSync } from "../src/lib/ownerHash.ts";
import {
  ACCOUNT_OUTBOX_PREFIX,
  drainPendingPomoSessions,
  GUEST_STUDY_STORAGE_KEY,
  readStoredStudySessions,
  stagePendingPomoSession,
} from "../src/lib/studyPersistence.ts";
import { withExclusiveBrowserLock } from "../src/lib/browserLock.ts";

class MemoryStorage {
  values = new Map();
  failWrites = false;

  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  removeItem(key) { this.values.delete(key); }
  setItem(key, value) {
    if (this.failWrites) throw new Error("storage unavailable");
    this.values.set(key, value);
  }
}

function session(id = "00000000-0000-4000-8000-000000000001") {
  return {
    sessionId: id,
    completedAt: "2026-11-09T00:00:00.000Z",
    PomoDurationSeconds: 1500,
    completionStatus: "completed",
  };
}

test("synchronous owner hash matches SHA-256 and does not expose the UID", () => {
  assert.equal(hashUserIdSync("firebase-user-a"), "cf0a7c5ea5f470346b455bf88ef0d4f75f83b870b243e4f6a96c9013c30230dc");
  assert.doesNotMatch(hashUserIdSync("firebase-user-a"), /firebase-user-a/);
});

test("a Pomo session remains pending when lock acquisition fails and recovers after restart", async () => {
  const storage = new MemoryStorage();
  const ownerHash = hashUserIdSync("account-a");
  stagePendingPomoSession(storage, ownerHash, session());
  await assert.rejects(withExclusiveBrowserLock("study-storage", async () => undefined, {
    locks: { request: async () => { throw new Error("lock unavailable"); } },
  }), /lock unavailable/);

  const outbox = `${ACCOUNT_OUTBOX_PREFIX}${ownerHash}`;
  assert.equal(readStoredStudySessions(storage, outbox).length, 0);
  const recovered = drainPendingPomoSessions(storage, ownerHash, outbox);
  assert.deepEqual(recovered, [session()]);
});

test("account switching cannot move Account A pending sessions into Account B", () => {
  const storage = new MemoryStorage();
  const accountA = hashUserIdSync("account-a");
  const accountB = hashUserIdSync("account-b");
  stagePendingPomoSession(storage, accountA, session());

  assert.deepEqual(drainPendingPomoSessions(storage, accountB, `${ACCOUNT_OUTBOX_PREFIX}${accountB}`), []);
  assert.deepEqual(drainPendingPomoSessions(storage, accountA, `${ACCOUNT_OUTBOX_PREFIX}${accountA}`), [session()]);
});

test("guest and authenticated pending sessions remain isolated and duplicate retry is idempotent", () => {
  const storage = new MemoryStorage();
  const account = hashUserIdSync("account-a");
  const guestSession = session("00000000-0000-4000-8000-000000000002");
  stagePendingPomoSession(storage, null, guestSession);
  stagePendingPomoSession(storage, account, session());
  stagePendingPomoSession(storage, account, session());

  assert.deepEqual(drainPendingPomoSessions(storage, null, GUEST_STUDY_STORAGE_KEY), [guestSession]);
  assert.deepEqual(drainPendingPomoSessions(storage, account, `${ACCOUNT_OUTBOX_PREFIX}${account}`), [session()]);
});

test("a localStorage write failure keeps an in-memory recovery record for retry", () => {
  const storage = new MemoryStorage();
  const ownerHash = hashUserIdSync("account-a");
  storage.failWrites = true;
  assert.throws(() => stagePendingPomoSession(storage, ownerHash, session()), /storage unavailable/);
  storage.failWrites = false;

  assert.deepEqual(
    drainPendingPomoSessions(storage, ownerHash, `${ACCOUNT_OUTBOX_PREFIX}${ownerHash}`),
    [session()],
  );
});

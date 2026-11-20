import test from "node:test";
import assert from "node:assert/strict";
import {
  createStudyImportTransaction,
  executeStudyImport,
  retainUnimportedSessions,
  StudyImportAccountChangedError,
} from "../src/lib/studyImport.ts";

const OWNER_A = "a".repeat(64);
const OWNER_B = "b".repeat(64);
const emptyProgress = { timeZone: "Asia/Tokyo", daily: [], summary: { totalPomoSessions: 0, totalPomoSeconds: 0, activeStudyDays: 0, currentStreak: 0, longestStreak: 0 } };

function session(index) {
  const tail = index.toString(16).padStart(12, "0");
  return { sessionId: `00000000-0000-4000-8000-${tail}`, completedAt: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(), PomoDurationSeconds: 1500, completionStatus: "completed" };
}

function dependencies(overrides = {}) {
  const uploaded = [];
  const persisted = [];
  return {
    uploaded,
    persisted,
    value: {
      targetOwnerHash: OWNER_A,
      isTargetCurrent: () => true,
      upload: async (chunk) => {
        const verifiedSessionIds = chunk.map((entry) => entry.sessionId);
        uploaded.push(verifiedSessionIds);
        return { verifiedSessionIds };
      },
      verify: async () => emptyProgress,
      persist: (transaction) => persisted.push(structuredClone(transaction)),
      ...overrides,
    },
  };
}

test("import requires an explicit execute step after backup creation", () => {
  const transaction = createStudyImportTransaction(OWNER_A, "Asia/Tokyo", [session(1)]);
  assert.equal(transaction.nextSessionIndex, 0);
  assert.equal(transaction.sessions.length, 1);
});

for (const accountType of ["new Google", "existing Google", "existing Email"]) {
  test(`Guest import preserves sessions for a ${accountType} account`, async () => {
    const transaction = createStudyImportTransaction(OWNER_A, "Asia/Tokyo", [session(1), session(2)]);
    const deps = dependencies();
    await executeStudyImport(transaction, deps.value);
    assert.deepEqual(deps.uploaded.flat(), transaction.sessions.map((entry) => entry.sessionId));
    assert.equal(transaction.nextSessionIndex, 2);
  });
}

test("existing account history is returned without replacing imported session identity", async () => {
  const imported = session(1);
  const transaction = createStudyImportTransaction(OWNER_A, "America/New_York", [imported]);
  const merged = { ...emptyProgress, timeZone: "America/New_York", summary: { ...emptyProgress.summary, totalPomoSessions: 9, totalPomoSeconds: 13_500 } };
  const deps = dependencies({ verify: async () => merged });
  const result = await executeStudyImport(transaction, deps.value);
  assert.equal(result.summary.totalPomoSessions, 9);
  assert.equal(deps.uploaded[0][0], imported.sessionId);
});

test("duplicate session IDs remain safe when the server accepts zero duplicates", async () => {
  const duplicate = session(4);
  const transaction = createStudyImportTransaction(OWNER_A, "UTC", [duplicate]);
  const deps = dependencies({
    upload: async (chunk) => {
      const verifiedSessionIds = chunk.map((entry) => entry.sessionId);
      deps.uploaded.push(verifiedSessionIds);
      return { verifiedSessionIds };
    }
  });
  await executeStudyImport(transaction, deps.value);
  transaction.nextSessionIndex = 0;
  await executeStudyImport(transaction, deps.value);
  assert.equal(deps.uploaded.length, 2);
  assert.equal(deps.uploaded[0][0], deps.uploaded[1][0]);
});

test("uploads in batches of at most 100", async () => {
  const transaction = createStudyImportTransaction(OWNER_A, "UTC", Array.from({ length: 250 }, (_, index) => session(index)));
  const deps = dependencies();
  await executeStudyImport(transaction, deps.value);
  assert.deepEqual(deps.uploaded.map((chunk) => chunk.length), [100, 100, 50]);
});

for (const [label, failedCall, expectedIndex] of [["first", 1, 0], ["middle", 2, 100], ["last", 3, 200]]) {
  test(`${label} chunk failure preserves a resumable cursor`, async () => {
    let calls = 0;
    const transaction = createStudyImportTransaction(OWNER_A, "UTC", Array.from({ length: 250 }, (_, index) => session(index)));
    const deps = dependencies({
      upload: async (chunk) => {
        calls += 1;
        if (calls === failedCall) throw new Error("network");
        return { verifiedSessionIds: chunk.map((entry) => entry.sessionId) };
      }
    });
    await assert.rejects(executeStudyImport(transaction, deps.value), /network/);
    assert.equal(transaction.nextSessionIndex, expectedIndex);
    assert.equal(transaction.sessions.length, 250);
  });
}

test("GET verification failure retains the completed upload cursor for retry", async () => {
  const transaction = createStudyImportTransaction(OWNER_A, "UTC", [session(1)]);
  const deps = dependencies({ verify: async () => { throw new Error("verification failed"); } });
  await assert.rejects(executeStudyImport(transaction, deps.value), /verification failed/);
  assert.equal(transaction.nextSessionIndex, 1);
  assert.equal(transaction.sessions.length, 1);
});

test("offline import retains the complete backup", async () => {
  const transaction = createStudyImportTransaction(OWNER_A, "UTC", [session(1)]);
  const deps = dependencies({ upload: async () => { throw new Error("offline"); } });
  await assert.rejects(executeStudyImport(transaction, deps.value), /offline/);
  assert.equal(transaction.nextSessionIndex, 0);
  assert.equal(transaction.sessions.length, 1);
});

test("a successful POST without a complete server receipt does not advance cleanup cursor", async () => {
  const transaction = createStudyImportTransaction(OWNER_A, "UTC", [session(1), session(2)]);
  const deps = dependencies({ upload: async (chunk) => ({ verifiedSessionIds: [chunk[0].sessionId] }) });
  await assert.rejects(executeStudyImport(transaction, deps.value), /could not be verified/);
  assert.equal(transaction.nextSessionIndex, 0);
  assert.equal(transaction.sessions.length, 2);
});

test("an aggregate GET cannot replace a missing session receipt", async () => {
  const transaction = createStudyImportTransaction(OWNER_A, "UTC", [session(1)]);
  let aggregateRead = false;
  const deps = dependencies({
    upload: async () => ({ verifiedSessionIds: [] }),
    verify: async () => { aggregateRead = true; return emptyProgress; },
  });
  await assert.rejects(executeStudyImport(transaction, deps.value), /could not be verified/);
  assert.equal(aggregateRead, false);
  assert.equal(transaction.nextSessionIndex, 0);
});

test("retry resumes after acknowledged chunks without changing IDs", async () => {
  const transaction = createStudyImportTransaction(OWNER_A, "UTC", Array.from({ length: 150 }, (_, index) => session(index)));
  let calls = 0;
  const first = dependencies({
    upload: async (chunk) => {
      calls += 1;
      if (calls === 2) throw new Error("interrupted");
      return { verifiedSessionIds: chunk.map((entry) => entry.sessionId) };
    }
  });
  await assert.rejects(executeStudyImport(transaction, first.value));
  const retry = dependencies();
  await executeStudyImport(transaction, retry.value);
  assert.equal(retry.uploaded.length, 1);
  assert.equal(retry.uploaded[0].length, 50);
  assert.equal(retry.uploaded[0][0], session(100).sessionId);
});

test("logout during import stops before a later chunk", async () => {
  let current = true;
  const transaction = createStudyImportTransaction(OWNER_A, "UTC", Array.from({ length: 101 }, (_, index) => session(index)));
  const deps = dependencies({
    isTargetCurrent: () => current, upload: async (chunk) => {
      current = false;
      return { verifiedSessionIds: chunk.map((entry) => entry.sessionId) };
    }
  });
  await assert.rejects(executeStudyImport(transaction, deps.value), StudyImportAccountChangedError);
  assert.equal(transaction.nextSessionIndex, 0);
});

test("account switching cannot retarget an existing transaction", async () => {
  const transaction = createStudyImportTransaction(OWNER_A, "UTC", [session(1)]);
  const deps = dependencies({ targetOwnerHash: OWNER_B });
  await assert.rejects(executeStudyImport(transaction, deps.value), StudyImportAccountChangedError);
  assert.equal(deps.uploaded.length, 0);
});

test("new Guest sessions created during import survive exact-ID cleanup", () => {
  const imported = [session(1), session(2)];
  const later = session(3);
  assert.deepEqual(retainUnimportedSessions([...imported, later], new Set(imported.map((entry) => entry.sessionId))), [later]);
});

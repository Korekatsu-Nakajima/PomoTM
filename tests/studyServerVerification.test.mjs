import test from "node:test";
import assert from "node:assert/strict";
import { verifyStoredStudySessions } from "../workers/stripe-api/src/studyVerification.ts";

function session(id = "00000000-0000-4000-8000-000000000001") {
  return { sessionId: id, completedAt: "2026-11-09T00:00:00.000Z", focusDurationSeconds: 1500, completionStatus: "completed" };
}

function row(value = session()) {
  return {
    session_id: value.sessionId,
    completed_at: value.completedAt,
    focus_duration_seconds: value.focusDurationSeconds,
    completion_status: value.completionStatus,
  };
}

function database(results) {
  const observed = { sql: "", bindings: [] };
  return {
    observed,
    value: {
      prepare(sql) {
        observed.sql = sql;
        return {
          bind(...bindings) {
            observed.bindings = bindings;
            return { all: async () => ({ results }) };
          },
        };
      },
    },
  };
}

test("server verification scopes the receipt to the authenticated UID and requested IDs", async () => {
  const stored = database([row()]);
  const verified = await verifyStoredStudySessions(stored.value, "verified-firebase-uid", [session()]);
  assert.deepEqual(verified, [session().sessionId]);
  assert.match(stored.observed.sql, /WHERE user_id = \? AND session_id IN \(\?\)/);
  assert.deepEqual(stored.observed.bindings, ["verified-firebase-uid", session().sessionId]);
});

test("missing and partially stored sessions are excluded from the receipt", async () => {
  const second = session("00000000-0000-4000-8000-000000000002");
  const stored = database([row()]);
  assert.deepEqual(await verifyStoredStudySessions(stored.value, "owner", [session(), second]), [session().sessionId]);
});

test("the same session ID with different stored content is not verified", async () => {
  const different = row();
  different.completed_at = "2026-11-08T00:00:00.000Z";
  const stored = database([different]);
  assert.deepEqual(await verifyStoredStudySessions(stored.value, "owner", [session()]), []);
});

test("network failure during verification preserves the client transaction for retry", async () => {
  const failing = {
    prepare() {
      return { bind() { return { all: async () => { throw new Error("network"); } }; } };
    },
  };
  await assert.rejects(verifyStoredStudySessions(failing, "owner", [session()]), /network/);
});

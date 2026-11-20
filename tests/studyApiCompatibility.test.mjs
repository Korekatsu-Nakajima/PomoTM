import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normalizeStudySessionApiInput, studyProgressApiResponse } from "../workers/stripe-api/src/studyContract.ts";

const workerSource = await readFile(new URL("../workers/stripe-api/src/index.ts", import.meta.url), "utf8");
const frontendSource = await readFile(new URL("../src/lib/studyProgress.ts", import.meta.url), "utf8");

test("Study POST accepts the deployed Focus payload and normalizes it for Pomo UI logic", () => {
  assert.deepEqual(normalizeStudySessionApiInput({
    sessionId: "00000000-0000-4000-8000-000000000001",
    completedAt: "2026-11-09T00:00:00.000Z",
    focusDurationSeconds: 1500,
    completionStatus: "completed",
  }, Date.parse("2026-11-09T00:01:00.000Z")), {
    sessionId: "00000000-0000-4000-8000-000000000001",
    completedAt: "2026-11-09T00:00:00.000Z",
    PomoDurationSeconds: 1500,
    completionStatus: "completed",
  });
});

test("Study GET serializes internal Pomo labels through the deployed Focus response contract", () => {
  assert.deepEqual(studyProgressApiResponse({
    timeZone: "Asia/Tokyo",
    daily: [{ date: "2026-11-09", PomoSessions: 2, PomoSeconds: 3000 }],
    hourly: [{ date: "2026-11-09", hour: 9, PomoSessions: 2, PomoSeconds: 3000 }],
    summary: { totalPomoSessions: 2, totalPomoSeconds: 3000, activeStudyDays: 1, currentStreak: 1, longestStreak: 1 },
  }), {
    timeZone: "Asia/Tokyo",
    daily: [{ date: "2026-11-09", focusSessions: 2, focusSeconds: 3000 }],
    hourly: [{ date: "2026-11-09", hour: 9, focusSessions: 2, focusSeconds: 3000 }],
    summary: { totalFocusSessions: 2, totalFocusSeconds: 3000, activeStudyDays: 1, currentStreak: 1, longestStreak: 1 },
  });
});

test("Study Worker SQL remains compatible with the applied Production schema", () => {
  assert.match(workerSource, /FROM focus_sessions/);
  assert.match(workerSource, /INSERT INTO focus_sessions/);
  assert.match(workerSource, /focus_duration_seconds/);
  assert.doesNotMatch(workerSource, /(?:FROM|INSERT INTO) Pomo_sessions/);
});

test("Study frontend sends and parses the deployed Focus API contract", () => {
  assert.match(frontendSource, /focusDurationSeconds: session\.PomoDurationSeconds/);
  assert.match(frontendSource, /totalFocusSessions/);
  assert.match(frontendSource, /focusSessions/);
  assert.match(frontendSource, /focusSeconds/);
});

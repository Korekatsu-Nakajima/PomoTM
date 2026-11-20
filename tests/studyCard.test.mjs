import test from "node:test";
import assert from "node:assert/strict";
import {
  buildStudyCardSummary,
  selectedStudyCardMetrics,
  STUDY_CARD_FORMATS,
} from "../src/lib/studyCard.ts";

test("study card uses exactly the seven local date buckets ending on today", () => {
  const summary = buildStudyCardSummary([
    { date: "2026-03-01", focusSessions: 9, focusSeconds: 13_500 },
    { date: "2026-03-02", focusSessions: 1, focusSeconds: 1_500 },
    { date: "2026-03-08", focusSessions: 2, focusSeconds: 3_000 },
    { date: "2026-03-09", focusSessions: 7, focusSeconds: 10_500 },
  ], "2026-03-08", 4, 12);

  assert.equal(summary.startDate, "2026-03-02");
  assert.equal(summary.endDate, "2026-03-08");
  assert.equal(summary.days.length, 7);
  assert.deepEqual(summary.days.map((entry) => entry.date), [
    "2026-03-02",
    "2026-03-03",
    "2026-03-04",
    "2026-03-05",
    "2026-03-06",
    "2026-03-07",
    "2026-03-08",
  ]);
  assert.equal(summary.totalFocusSeconds, 4_500);
  assert.equal(summary.completedFocusSessions, 3);
  assert.equal(summary.activeStudyDays, 2);
  assert.equal(summary.dailyAverageFocusSeconds, 643);
  assert.equal(summary.currentStreak, 4);
  assert.equal(summary.goldTomatoes, 12);
});

test("study card metric selection omits unavailable Gold without inventing a value", () => {
  const allSelected = { focusTime: true, sessions: true, streak: true, gold: true };
  assert.deepEqual(selectedStudyCardMetrics(allSelected, null), ["focusTime", "sessions", "streak"]);
  assert.deepEqual(selectedStudyCardMetrics(allSelected, 0), ["focusTime", "sessions", "streak", "gold"]);
  assert.deepEqual(selectedStudyCardMetrics({ ...allSelected, sessions: false }, 5), ["focusTime", "streak", "gold"]);
});

test("study card image formats use social-ready high-resolution dimensions", () => {
  assert.deepEqual(STUDY_CARD_FORMATS.square, { width: 1200, height: 1200, aspectRatio: "1 / 1" });
  assert.deepEqual(STUDY_CARD_FORMATS.portrait, { width: 1200, height: 1500, aspectRatio: "4 / 5" });
  assert.deepEqual(STUDY_CARD_FORMATS.story, { width: 1080, height: 1920, aspectRatio: "9 / 16" });
});

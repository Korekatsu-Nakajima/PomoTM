import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildStudyCardSummary,
  selectedStudyCardMetrics,
  STUDY_CARD_FORMATS,
} from "../src/lib/studyCard.ts";

const studyCardSource = readFileSync(
  new URL("../src/components/StudyCard.tsx", import.meta.url),
  "utf8",
);

test("study card uses exactly the seven local date buckets ending on today", () => {
  const summary = buildStudyCardSummary([
    { date: "2026-03-01", PomoSessions: 9, PomoSeconds: 13_500 },
    { date: "2026-03-02", PomoSessions: 1, PomoSeconds: 1_500 },
    { date: "2026-03-08", PomoSessions: 2, PomoSeconds: 3_000 },
    { date: "2026-03-09", PomoSessions: 7, PomoSeconds: 10_500 },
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
  assert.equal(summary.totalPomoSeconds, 4_500);
  assert.equal(summary.completedPomoSessions, 3);
  assert.equal(summary.activeStudyDays, 2);
  assert.equal(summary.dailyAveragePomoSeconds, 643);
  assert.equal(summary.currentStreak, 4);
  assert.equal(summary.goldTomatoes, 12);
});

test("study card metric selection omits unavailable Gold without inventing a value", () => {
  const allSelected = { PomoTime: true, sessions: true, streak: true, gold: true };
  assert.deepEqual(selectedStudyCardMetrics(allSelected, null), ["PomoTime", "sessions", "streak"]);
  assert.deepEqual(selectedStudyCardMetrics(allSelected, 0), ["PomoTime", "sessions", "streak", "gold"]);
  assert.deepEqual(selectedStudyCardMetrics({ ...allSelected, sessions: false }, 5), ["PomoTime", "streak", "gold"]);
});

test("study card image formats use social-ready high-resolution dimensions", () => {
  assert.deepEqual(STUDY_CARD_FORMATS.square, { width: 1200, height: 1200, aspectRatio: "1 / 1" });
  assert.deepEqual(STUDY_CARD_FORMATS.portrait, { width: 1200, height: 1500, aspectRatio: "4 / 5" });
  assert.deepEqual(STUDY_CARD_FORMATS.story, { width: 1080, height: 1920, aspectRatio: "9 / 16" });
});

test("study card modal separates its fixed preview from independently scrolling controls", () => {
  assert.match(studyCardSource, /createPortal\(/);
  assert.match(studyCardSource, /flex h-full max-h-full/);
  assert.match(studyCardSource, /grid-rows-\[minmax\(11rem,36dvh\)_minmax\(0,1fr\)\]/);
  assert.match(studyCardSource, /lg:grid-cols-\[minmax\(0,1\.08fr\)_minmax\(22rem,0\.92fr\)\]/);
  assert.match(studyCardSource, /min-h-0 space-y-6 overflow-y-auto overscroll-contain/);
  assert.match(studyCardSource, /safe-area-inset-bottom/);
  assert.match(studyCardSource, /safe-area-inset-top/);
  assert.doesNotMatch(studyCardSource, /min-h-\[28rem\]/);
});

test("study card modal portals above the retained Home runtime overlays", () => {
  assert.match(studyCardSource, /document\.body/);
  assert.match(studyCardSource, /fixed inset-0 z-\[100\]/);
});

test("study card preview keeps the selected format visible without changing image dimensions", () => {
  assert.match(studyCardSource, /h-auto max-h-full w-auto max-w-full[^\"]*object-contain/);
  assert.match(studyCardSource, /aspectRatio: STUDY_CARD_FORMATS\[format\]\.aspectRatio/);
});

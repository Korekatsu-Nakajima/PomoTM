import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateStudySessions,
  calculateStreaks,
  dateKeyInTimeZone,
  FOCUS_SESSION_DURATION_SECONDS,
} from "../src/lib/studyProgressCore.ts";
import {
  dateKeyForMonth,
  daysInMonth,
  monthStartWeekday,
  shiftMonthKey,
} from "../src/lib/studyCalendar.ts";
import { buildPremiumStudyInsightReport } from "../src/lib/premiumStudyInsights.ts";

function session(sessionId, completedAt) {
  return {
    sessionId,
    completedAt,
    focusDurationSeconds: FOCUS_SESSION_DURATION_SECONDS,
    completionStatus: "completed",
  };
}

test("IANA date conversion honors DST transitions instead of a fixed offset", () => {
  assert.equal(dateKeyInTimeZone("2026-03-08T04:30:00.000Z", "America/New_York"), "2026-03-07");
  assert.equal(dateKeyInTimeZone("2026-03-08T07:30:00.000Z", "America/New_York"), "2026-03-08");
  assert.equal(dateKeyInTimeZone("2026-11-01T05:30:00.000Z", "America/New_York"), "2026-11-01");
});

test("aggregation deduplicates session IDs and counts multiple sessions on one active day", () => {
  const first = session("11111111-1111-4111-8111-111111111111", "2026-11-05T12:00:00.000Z");
  const second = session("22222222-2222-4222-8222-222222222222", "2026-11-05T14:00:00.000Z");
  const result = aggregateStudySessions([first, first, second], "Asia/Tokyo", new Date("2026-11-06T12:00:00.000Z"));
  assert.equal(result.summary.totalFocusSessions, 2);
  assert.equal(result.summary.totalFocusSeconds, 3000);
  assert.equal(result.summary.activeStudyDays, 1);
  assert.deepEqual(result.daily, [{ date: "2026-11-05", focusSessions: 2, focusSeconds: 3000 }]);
  assert.deepEqual(result.hourly, [
    { date: "2026-11-05", hour: 21, focusSessions: 1, focusSeconds: 1500 },
    { date: "2026-11-05", hour: 23, focusSessions: 1, focusSeconds: 1500 },
  ]);
});

test("hourly aggregation uses the account IANA time zone across DST changes", () => {
  const result = aggregateStudySessions([
    session("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "2026-03-08T06:30:00.000Z"),
    session("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", "2026-03-08T07:30:00.000Z"),
  ], "America/New_York", new Date("2026-03-09T00:00:00.000Z"));
  assert.deepEqual(result.hourly, [
    { date: "2026-03-08", hour: 1, focusSessions: 1, focusSeconds: 1500 },
    { date: "2026-03-08", hour: 3, focusSessions: 1, focusSeconds: 1500 },
  ]);
});

test("current streak remains active through the day after the latest completion", () => {
  assert.deepEqual(
    calculateStreaks(["2026-11-01", "2026-11-02", "2026-11-03"], "2026-11-04"),
    { currentStreak: 3, longestStreak: 3 },
  );
  assert.deepEqual(
    calculateStreaks(["2026-11-01", "2026-11-02", "2026-11-03"], "2026-11-05"),
    { currentStreak: 0, longestStreak: 3 },
  );
});

test("longest streak is independent from the current streak", () => {
  assert.deepEqual(
    calculateStreaks(["2026-10-01", "2026-10-02", "2026-10-03", "2026-11-05"], "2026-11-06"),
    { currentStreak: 1, longestStreak: 3 },
  );
});

test("future sessions are not included in calendar or report totals", () => {
  const result = aggregateStudySessions(
    [session("33333333-3333-4333-8333-333333333333", "2026-11-07T00:00:00.000Z")],
    "UTC",
    new Date("2026-11-06T12:00:00.000Z"),
  );
  assert.equal(result.summary.totalFocusSessions, 0);
  assert.deepEqual(result.daily, []);
});

test("monthly calendar handles month boundaries and leap years", () => {
  assert.equal(daysInMonth("2026-11").length, 30);
  assert.equal(daysInMonth("2024-02").at(-1), "2024-02-29");
  assert.equal(daysInMonth("2026-02").at(-1), "2026-02-28");
  assert.equal(monthStartWeekday("2026-11"), 0);
  assert.equal(monthStartWeekday("2024-02"), 4);
  assert.equal(shiftMonthKey("2026-12", 1), "2027-01");
  assert.equal(shiftMonthKey("2026-01", -1), "2025-12");
});

test("monthly navigation keeps selection inside the visible non-future month", () => {
  assert.equal(dateKeyForMonth("2026-02", 31), "2026-02-28");
  assert.equal(dateKeyForMonth("2026-11", 30, "2026-11-06"), "2026-11-06");
  assert.equal(dateKeyForMonth("2026-10", 31, "2026-11-06"), "2026-10-31");
});

test("Premium weekly insights compare equivalent elapsed days and use recorded values only", () => {
  const report = buildPremiumStudyInsightReport([
    { date: "2026-10-25", focusSessions: 1, focusSeconds: 1500 },
    { date: "2026-10-30", focusSessions: 1, focusSeconds: 1500 },
    { date: "2026-11-01", focusSessions: 2, focusSeconds: 3000 },
    { date: "2026-11-02", focusSessions: 1, focusSeconds: 1500 },
    { date: "2026-11-04", focusSessions: 1, focusSeconds: 1500 },
  ], "weekly", "2026-11-04", "2026-11-06");

  assert.equal(report.start, "2026-11-01");
  assert.equal(report.end, "2026-11-06");
  assert.equal(report.previousStart, "2026-10-25");
  assert.equal(report.previousEnd, "2026-10-30");
  assert.equal(report.totalFocusSeconds, 6000);
  assert.equal(report.completedFocusSessions, 4);
  assert.equal(report.activeStudyDays, 3);
  assert.equal(report.longestStreak, 2);
  assert.equal(report.averageDailyStudySeconds, 1000);
  assert.equal(report.previousFocusSeconds, 3000);
  assert.equal(report.timeTrend, "increase");
  assert.equal(report.comparisonPercent, 100);
  assert.equal(report.mostActiveWeekday, 0);
});

test("Premium monthly insights handle leap years and group recorded time by week", () => {
  const report = buildPremiumStudyInsightReport([
    { date: "2024-02-01", focusSessions: 1, focusSeconds: 1500 },
    { date: "2024-02-29", focusSessions: 2, focusSeconds: 3000 },
  ], "monthly", "2024-02-29", "2024-03-10");

  assert.equal(report.start, "2024-02-01");
  assert.equal(report.end, "2024-02-29");
  assert.equal(report.dailyTrend.length, 29);
  assert.equal(report.weeklyTrend.reduce((total, point) => total + point.focusSeconds, 0), 4500);
  assert.equal(report.completedFocusSessions, 3);
});

test("Premium insights do not invent trends when the selected period has no history", () => {
  const report = buildPremiumStudyInsightReport([], "weekly", "2026-11-06", "2026-11-06");
  assert.equal(report.completedFocusSessions, 0);
  assert.equal(report.activeStudyDays, 0);
  assert.equal(report.mostActiveWeekday, null);
  assert.equal(report.timeTrend, "none");
  assert.equal(report.hasEnoughHistoryForTrends, false);
  assert.equal(report.recommendation, "start");
});

test("Premium insights derive time-of-day patterns and personal records from recorded history", () => {
  const daily = [
    { date: "2026-10-25", focusSessions: 1, focusSeconds: 1500 },
    { date: "2026-11-01", focusSessions: 2, focusSeconds: 3000 },
    { date: "2026-11-02", focusSessions: 3, focusSeconds: 4500 },
  ];
  const hourly = [
    { date: "2026-11-01", hour: 9, focusSessions: 1, focusSeconds: 1500 },
    { date: "2026-11-01", hour: 20, focusSessions: 1, focusSeconds: 1500 },
    { date: "2026-11-02", hour: 20, focusSessions: 3, focusSeconds: 4500 },
  ];
  const report = buildPremiumStudyInsightReport(daily, "weekly", "2026-11-02", "2026-11-03", hourly);

  assert.equal(report.mostProductiveHour, 20);
  assert.equal(report.hourlyFocusSeconds[20], 6000);
  assert.equal(report.hasHourlyData, true);
  assert.deepEqual(report.personalRecords.highestDailyFocus, { date: "2026-11-02", focusSeconds: 4500 });
  assert.equal(report.personalRecords.mostProductiveWeek.focusSeconds, 7500);
  assert.equal(report.personalRecords.bestStudyStreak, 2);
  assert.equal(report.monthlyTrend.length, 6);
  assert.deepEqual(report.streakTrend.slice(0, 3).map((point) => point.days), [1, 2, 0]);
});

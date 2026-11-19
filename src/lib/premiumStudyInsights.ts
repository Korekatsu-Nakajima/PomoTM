import type { StudyDailyRecord, StudyHourlyRecord } from "@/lib/studyProgressCore";

export type PremiumStudyPeriod = "weekly" | "monthly";
export type StudyTimeTrend = "none" | "new" | "increase" | "decrease" | "stable";
export type StudyRecommendation = "start" | "addDay" | "balance" | "maintain";

export type StudyTrendPoint = {
  start: string;
  end: string;
  focusSeconds: number;
};

export type StudyStreakPoint = {
  date: string;
  days: number;
};

export type StudyPersonalRecords = {
  highestDailyFocus: { date: string; focusSeconds: number } | null;
  mostProductiveWeek: { start: string; end: string; focusSeconds: number } | null;
  bestStudyStreak: number;
};

export type PremiumStudyInsightReport = {
  period: PremiumStudyPeriod;
  start: string;
  end: string;
  previousStart: string;
  previousEnd: string;
  totalFocusSeconds: number;
  completedFocusSessions: number;
  activeStudyDays: number;
  longestStreak: number;
  averageDailyStudySeconds: number;
  previousFocusSeconds: number;
  previousActiveStudyDays: number;
  focusSecondsDifference: number;
  activeDaysDifference: number;
  comparisonPercent: number | null;
  timeTrend: StudyTimeTrend;
  mostActiveWeekday: number | null;
  hasEnoughHistoryForTrends: boolean;
  recommendation: StudyRecommendation;
  dailyTrend: StudyTrendPoint[];
  weeklyTrend: StudyTrendPoint[];
  monthlyTrend: StudyTrendPoint[];
  weekdayFocusSeconds: number[];
  hourlyFocusSeconds: number[];
  mostProductiveHour: number | null;
  hasHourlyData: boolean;
  personalRecords: StudyPersonalRecords;
  streakTrend: StudyStreakPoint[];
};

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function shiftDateKey(dateKey: string, days: number): string {
  if (!DATE_KEY_PATTERN.test(dateKey) || !Number.isInteger(days)) {
    throw new RangeError("Invalid calendar date.");
  }
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new RangeError("Invalid calendar date.");
  }
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function shiftMonthKey(monthKey: string, months: number): string {
  const [year, month] = monthKey.split("-").map(Number);
  if (!/^\d{4}-\d{2}$/.test(monthKey) || month < 1 || month > 12 || !Number.isInteger(months)) {
    throw new RangeError("Invalid calendar month.");
  }
  return new Date(Date.UTC(year, month - 1 + months, 1)).toISOString().slice(0, 7);
}

function daysInMonth(monthKey: string): string[] {
  const [year, month] = monthKey.split("-").map(Number);
  if (!/^\d{4}-\d{2}$/.test(monthKey) || month < 1 || month > 12) {
    throw new RangeError("Invalid calendar month.");
  }
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: count }, (_, index) => `${monthKey}-${String(index + 1).padStart(2, "0")}`);
}

function weekday(dateKey: string): number {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function longestStreak(dateValues: readonly string[]): number {
  const dates = [...new Set(dateValues)].sort();
  let longest = dates.length > 0 ? 1 : 0;
  let current = longest;
  for (let index = 1; index < dates.length; index += 1) {
    current = dates[index] === shiftDateKey(dates[index - 1], 1) ? current + 1 : 1;
    longest = Math.max(longest, current);
  }
  return longest;
}

function monthTrend(
  recordsByDate: ReadonlyMap<string, StudyDailyRecord>,
  anchorDate: string,
): StudyTrendPoint[] {
  const anchorMonth = anchorDate.slice(0, 7);
  return Array.from({ length: 6 }, (_, index) => shiftMonthKey(anchorMonth, index - 5)).map((monthKey) => {
    const dates = daysInMonth(monthKey);
    return {
      start: dates[0],
      end: dates[dates.length - 1],
      focusSeconds: dates.reduce((total, date) => total + (recordsByDate.get(date)?.focusSeconds ?? 0), 0),
    };
  });
}

function personalRecords(
  daily: readonly StudyDailyRecord[],
  todayKey: string,
  verifiedLongestStreak?: number,
): StudyPersonalRecords {
  const recorded = daily.filter((entry) => entry.date <= todayKey && entry.focusSeconds > 0);
  const highestDailyFocus = recorded.reduce<StudyPersonalRecords["highestDailyFocus"]>((best, entry) => (
    !best || entry.focusSeconds > best.focusSeconds
      ? { date: entry.date, focusSeconds: entry.focusSeconds }
      : best
  ), null);
  const weeks = new Map<string, number>();
  for (const entry of recorded) {
    const start = shiftDateKey(entry.date, -weekday(entry.date));
    weeks.set(start, (weeks.get(start) ?? 0) + entry.focusSeconds);
  }
  const mostProductiveWeek = [...weeks.entries()].reduce<StudyPersonalRecords["mostProductiveWeek"]>((best, [start, focusSeconds]) => (
    !best || focusSeconds > best.focusSeconds
      ? { start, end: shiftDateKey(start, 6), focusSeconds }
      : best
  ), null);
  return {
    highestDailyFocus,
    mostProductiveWeek,
    bestStudyStreak: verifiedLongestStreak ?? longestStreak(recorded.map((entry) => entry.date)),
  };
}

function streakTrend(daily: readonly StudyDailyRecord[], dates: readonly string[]): StudyStreakPoint[] {
  if (dates.length === 0) return [];
  const activeDates = new Set(daily.filter((entry) => entry.focusSessions > 0).map((entry) => entry.date));
  let run = 0;
  for (let date = shiftDateKey(dates[0], -1); activeDates.has(date); date = shiftDateKey(date, -1)) {
    run += 1;
  }
  return dates.map((date) => {
    run = activeDates.has(date) ? run + 1 : 0;
    return { date, days: run };
  });
}

function periodRange(period: PremiumStudyPeriod, anchorDate: string): { start: string; end: string } {
  if (!DATE_KEY_PATTERN.test(anchorDate)) throw new RangeError("Invalid study insight date.");
  if (period === "weekly") {
    const start = shiftDateKey(anchorDate, -weekday(anchorDate));
    return { start, end: shiftDateKey(start, 6) };
  }
  const monthKey = anchorDate.slice(0, 7);
  const dates = daysInMonth(monthKey);
  return { start: dates[0], end: dates[dates.length - 1] };
}

function dateKeys(start: string, end: string): string[] {
  const values: string[] = [];
  for (let current = start; current <= end; current = shiftDateKey(current, 1)) {
    values.push(current);
  }
  return values;
}

function sumRecords(records: readonly StudyDailyRecord[]) {
  return {
    focusSeconds: records.reduce((total, entry) => total + entry.focusSeconds, 0),
    focusSessions: records.reduce((total, entry) => total + entry.focusSessions, 0),
    activeDays: records.filter((entry) => entry.focusSessions > 0).length,
  };
}

function previousRange(
  period: PremiumStudyPeriod,
  currentStart: string,
  elapsedDays: number,
): { start: string; end: string } {
  if (period === "weekly") {
    const start = shiftDateKey(currentStart, -7);
    return { start, end: shiftDateKey(start, elapsedDays - 1) };
  }
  const monthKey = shiftMonthKey(currentStart.slice(0, 7), -1);
  const dates = daysInMonth(monthKey);
  return { start: dates[0], end: dates[Math.min(elapsedDays, dates.length) - 1] };
}

function weeklyTrend(
  recordsByDate: ReadonlyMap<string, StudyDailyRecord>,
  start: string,
  end: string,
): StudyTrendPoint[] {
  const groups = new Map<string, StudyTrendPoint>();
  for (const date of dateKeys(start, end)) {
    const weekStart = shiftDateKey(date, -weekday(date));
    const group = groups.get(weekStart) ?? {
      start: date < start ? start : date,
      end: shiftDateKey(weekStart, 6) > end ? end : shiftDateKey(weekStart, 6),
      focusSeconds: 0,
    };
    group.focusSeconds += recordsByDate.get(date)?.focusSeconds ?? 0;
    groups.set(weekStart, group);
  }
  return [...groups.values()];
}

export function buildPremiumStudyInsightReport(
  daily: readonly StudyDailyRecord[],
  period: PremiumStudyPeriod,
  anchorDate: string,
  todayKey: string,
  hourly: readonly StudyHourlyRecord[] = [],
  verifiedLongestStreak?: number,
): PremiumStudyInsightReport {
  if (!DATE_KEY_PATTERN.test(todayKey)) throw new RangeError("Invalid current study date.");
  const safeAnchor = anchorDate > todayKey ? todayKey : anchorDate;
  const fullRange = periodRange(period, safeAnchor);
  const end = fullRange.end > todayKey ? todayKey : fullRange.end;
  const elapsedDates = dateKeys(fullRange.start, end);
  const comparisonRange = previousRange(period, fullRange.start, elapsedDates.length);
  const currentRecords = daily.filter((entry) => (
    entry.date >= fullRange.start && entry.date <= end && entry.focusSessions > 0
  ));
  const previousRecords = daily.filter((entry) => (
    entry.date >= comparisonRange.start && entry.date <= comparisonRange.end && entry.focusSessions > 0
  ));
  const current = sumRecords(currentRecords);
  const previous = sumRecords(previousRecords);
  const focusSecondsDifference = current.focusSeconds - previous.focusSeconds;
  const activeDaysDifference = current.activeDays - previous.activeDays;
  const comparisonPercent = previous.focusSeconds > 0
    ? Math.round(Math.abs(focusSecondsDifference) / previous.focusSeconds * 100)
    : null;
  const timeTrend: StudyTimeTrend = current.focusSeconds === 0 && previous.focusSeconds === 0
    ? "none"
    : previous.focusSeconds === 0
      ? "new"
      : focusSecondsDifference > 0
        ? "increase"
        : focusSecondsDifference < 0
          ? "decrease"
          : "stable";
  const recordsByDate = new Map(currentRecords.map((entry) => [entry.date, entry]));
  const allRecordsByDate = new Map(daily.map((entry) => [entry.date, entry]));
  const weekdayFocusSeconds = Array.from({ length: 7 }, () => 0);
  for (const entry of currentRecords) weekdayFocusSeconds[weekday(entry.date)] += entry.focusSeconds;
  const maximumWeekdaySeconds = Math.max(...weekdayFocusSeconds);
  const mostActiveWeekday = maximumWeekdaySeconds > 0
    ? weekdayFocusSeconds.indexOf(maximumWeekdaySeconds)
    : null;
  const currentLongestStreak = longestStreak(currentRecords.map((entry) => entry.date));
  const hourlyFocusSeconds = Array.from({ length: 24 }, () => 0);
  for (const entry of hourly) {
    if (entry.date >= fullRange.start && entry.date <= end && entry.hour >= 0 && entry.hour <= 23) {
      hourlyFocusSeconds[entry.hour] += entry.focusSeconds;
    }
  }
  const maximumHourlySeconds = Math.max(...hourlyFocusSeconds);
  const mostProductiveHour = maximumHourlySeconds > 0
    ? hourlyFocusSeconds.indexOf(maximumHourlySeconds)
    : null;
  const recommendation: StudyRecommendation = current.focusSessions === 0
    ? "start"
    : current.activeDays < 2
      ? "addDay"
      : currentLongestStreak >= 3 || timeTrend === "increase"
        ? "maintain"
        : "balance";

  return {
    period,
    start: fullRange.start,
    end,
    previousStart: comparisonRange.start,
    previousEnd: comparisonRange.end,
    totalFocusSeconds: current.focusSeconds,
    completedFocusSessions: current.focusSessions,
    activeStudyDays: current.activeDays,
    longestStreak: currentLongestStreak,
    averageDailyStudySeconds: Math.round(current.focusSeconds / elapsedDates.length),
    previousFocusSeconds: previous.focusSeconds,
    previousActiveStudyDays: previous.activeDays,
    focusSecondsDifference,
    activeDaysDifference,
    comparisonPercent,
    timeTrend,
    mostActiveWeekday,
    hasEnoughHistoryForTrends: current.activeDays >= 2,
    recommendation,
    dailyTrend: elapsedDates.map((date) => ({
      start: date,
      end: date,
      focusSeconds: recordsByDate.get(date)?.focusSeconds ?? 0,
    })),
    weeklyTrend: weeklyTrend(recordsByDate, fullRange.start, end),
    monthlyTrend: monthTrend(allRecordsByDate, safeAnchor),
    weekdayFocusSeconds,
    hourlyFocusSeconds,
    mostProductiveHour,
    hasHourlyData: mostProductiveHour !== null,
    personalRecords: personalRecords(daily, todayKey, verifiedLongestStreak),
    streakTrend: streakTrend(daily, elapsedDates),
  };
}

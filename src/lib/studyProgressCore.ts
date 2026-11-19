export const FOCUS_SESSION_DURATION_SECONDS = 25 * 60;

export type FocusSessionRecord = {
  sessionId: string;
  completedAt: string;
  focusDurationSeconds: typeof FOCUS_SESSION_DURATION_SECONDS;
  completionStatus: "completed";
};

export type StudyDailyRecord = {
  date: string;
  focusSessions: number;
  focusSeconds: number;
};

export type StudyHourlyRecord = {
  date: string;
  hour: number;
  focusSessions: number;
  focusSeconds: number;
};

export type StudySummary = {
  totalFocusSessions: number;
  totalFocusSeconds: number;
  activeStudyDays: number;
  currentStreak: number;
  longestStreak: number;
};

export type StudyProgressData = {
  timeZone: string;
  daily: StudyDailyRecord[];
  hourly: StudyHourlyRecord[];
  summary: StudySummary;
};

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIanaTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length < 1 || value.length > 100) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}

export function dateKeyInTimeZone(value: Date | string | number, timeZone: string): string {
  if (!isValidIanaTimeZone(timeZone)) throw new RangeError("Invalid IANA time zone.");
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new RangeError("Invalid date.");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) throw new RangeError("Could not format date.");
  return `${year}-${month}-${day}`;
}

export function hourInTimeZone(value: Date | string | number, timeZone: string): number {
  if (!isValidIanaTimeZone(timeZone)) throw new RangeError("Invalid IANA time zone.");
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new RangeError("Invalid date.");
  const hour = Number(new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date).find((part) => part.type === "hour")?.value);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new RangeError("Could not format hour.");
  }
  return hour;
}

export function shiftDateKey(dateKey: string, days: number): string {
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

export function calculateStreaks(dateKeys: Iterable<string>, todayKey: string): {
  currentStreak: number;
  longestStreak: number;
} {
  const dates = [...new Set(dateKeys)].filter((value) => DATE_KEY_PATTERN.test(value)).sort();
  if (dates.length === 0) return { currentStreak: 0, longestStreak: 0 };

  let longestStreak = 1;
  let run = 1;
  for (let index = 1; index < dates.length; index += 1) {
    if (dates[index] === shiftDateKey(dates[index - 1], 1)) {
      run += 1;
      longestStreak = Math.max(longestStreak, run);
    } else {
      run = 1;
    }
  }

  const latest = dates[dates.length - 1];
  if (latest !== todayKey && latest !== shiftDateKey(todayKey, -1)) {
    return { currentStreak: 0, longestStreak };
  }
  let currentStreak = 1;
  for (let index = dates.length - 1; index > 0; index -= 1) {
    if (dates[index - 1] !== shiftDateKey(dates[index], -1)) break;
    currentStreak += 1;
  }
  return { currentStreak, longestStreak };
}

export function aggregateStudySessions(
  sessions: readonly FocusSessionRecord[],
  timeZone: string,
  now: Date = new Date(),
): StudyProgressData {
  if (!isValidIanaTimeZone(timeZone)) throw new RangeError("Invalid IANA time zone.");
  const dailyMap = new Map<string, StudyDailyRecord>();
  const hourlyMap = new Map<string, StudyHourlyRecord>();
  const seenSessionIds = new Set<string>();

  for (const session of sessions) {
    if (seenSessionIds.has(session.sessionId)
      || session.completionStatus !== "completed"
      || session.focusDurationSeconds !== FOCUS_SESSION_DURATION_SECONDS) continue;
    const completedAt = new Date(session.completedAt);
    if (!Number.isFinite(completedAt.getTime()) || completedAt.getTime() > now.getTime()) continue;
    seenSessionIds.add(session.sessionId);
    const date = dateKeyInTimeZone(completedAt, timeZone);
    const current = dailyMap.get(date) ?? { date, focusSessions: 0, focusSeconds: 0 };
    current.focusSessions += 1;
    current.focusSeconds += session.focusDurationSeconds;
    dailyMap.set(date, current);

    const hour = hourInTimeZone(completedAt, timeZone);
    const hourlyKey = `${date}:${String(hour).padStart(2, "0")}`;
    const hourly = hourlyMap.get(hourlyKey) ?? {
      date,
      hour,
      focusSessions: 0,
      focusSeconds: 0,
    };
    hourly.focusSessions += 1;
    hourly.focusSeconds += session.focusDurationSeconds;
    hourlyMap.set(hourlyKey, hourly);
  }

  const daily = [...dailyMap.values()].sort((first, second) => first.date.localeCompare(second.date));
  const hourly = [...hourlyMap.values()].sort((first, second) => (
    first.date.localeCompare(second.date) || first.hour - second.hour
  ));
  return summarizeStudyDaily(daily, timeZone, now, hourly);
}

export function summarizeStudyDaily(
  dailyRecords: readonly StudyDailyRecord[],
  timeZone: string,
  now: Date = new Date(),
  hourlyRecords: readonly StudyHourlyRecord[] = [],
): StudyProgressData {
  if (!isValidIanaTimeZone(timeZone)) throw new RangeError("Invalid IANA time zone.");
  const todayKey = dateKeyInTimeZone(now, timeZone);
  const daily = dailyRecords
    .filter((entry) => DATE_KEY_PATTERN.test(entry.date)
      && Number.isSafeInteger(entry.focusSessions)
      && entry.focusSessions >= 0
      && Number.isSafeInteger(entry.focusSeconds)
      && entry.focusSeconds >= 0
      && entry.date <= todayKey)
    .map((entry) => ({ ...entry }))
    .sort((first, second) => first.date.localeCompare(second.date));
  const streaks = calculateStreaks(daily.map((entry) => entry.date), todayKey);
  const hourly = hourlyRecords
    .filter((entry) => DATE_KEY_PATTERN.test(entry.date)
      && entry.date <= todayKey
      && Number.isInteger(entry.hour)
      && entry.hour >= 0
      && entry.hour <= 23
      && Number.isSafeInteger(entry.focusSessions)
      && entry.focusSessions >= 0
      && Number.isSafeInteger(entry.focusSeconds)
      && entry.focusSeconds >= 0)
    .map((entry) => ({ ...entry }))
    .sort((first, second) => first.date.localeCompare(second.date) || first.hour - second.hour);
  return {
    timeZone,
    daily,
    hourly,
    summary: {
      totalFocusSessions: daily.reduce((total, entry) => total + entry.focusSessions, 0),
      totalFocusSeconds: daily.reduce((total, entry) => total + entry.focusSeconds, 0),
      activeStudyDays: daily.length,
      ...streaks,
    },
  };
}

import type { StudyDailyRecord } from "@/lib/studyProgressCore";

function shiftStudyCardDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export type StudyCardFormat = "square" | "portrait" | "story";

export type StudyCardMetric = "focusTime" | "sessions" | "streak" | "gold";

export type StudyCardMetricSelection = Record<StudyCardMetric, boolean>;

export type StudyCardDay = {
  date: string;
  focusSessions: number;
  focusSeconds: number;
};

export type StudyCardSummary = {
  startDate: string;
  endDate: string;
  totalFocusSeconds: number;
  completedFocusSessions: number;
  currentStreak: number;
  goldTomatoes: number | null;
  activeStudyDays: number;
  dailyAverageFocusSeconds: number;
  days: StudyCardDay[];
};

export const STUDY_CARD_FORMATS: Record<StudyCardFormat, {
  width: number;
  height: number;
  aspectRatio: string;
}> = {
  square: { width: 1200, height: 1200, aspectRatio: "1 / 1" },
  portrait: { width: 1200, height: 1500, aspectRatio: "4 / 5" },
  story: { width: 1080, height: 1920, aspectRatio: "9 / 16" },
};

export const DEFAULT_STUDY_CARD_METRICS: StudyCardMetricSelection = {
  focusTime: true,
  sessions: true,
  streak: true,
  gold: true,
};

export function buildStudyCardSummary(
  daily: readonly StudyDailyRecord[],
  todayKey: string,
  currentStreak: number,
  goldTomatoes: number | null,
): StudyCardSummary {
  const startDate = shiftStudyCardDateKey(todayKey, -6);
  const dailyByDate = new Map(
    daily
      .filter((entry) => entry.date >= startDate && entry.date <= todayKey)
      .map((entry) => [entry.date, entry] as const),
  );
  const days = Array.from({ length: 7 }, (_, index): StudyCardDay => {
    const date = shiftStudyCardDateKey(startDate, index);
    const entry = dailyByDate.get(date);
    return {
      date,
      focusSessions: entry?.focusSessions ?? 0,
      focusSeconds: entry?.focusSeconds ?? 0,
    };
  });
  const totalFocusSeconds = days.reduce((total, entry) => total + entry.focusSeconds, 0);
  const completedFocusSessions = days.reduce((total, entry) => total + entry.focusSessions, 0);

  return {
    startDate,
    endDate: todayKey,
    totalFocusSeconds,
    completedFocusSessions,
    currentStreak,
    goldTomatoes,
    activeStudyDays: days.filter((entry) => entry.focusSessions > 0).length,
    dailyAverageFocusSeconds: Math.round(totalFocusSeconds / 7),
    days,
  };
}

export function selectedStudyCardMetrics(
  selection: StudyCardMetricSelection,
  goldTomatoes: number | null,
): StudyCardMetric[] {
  const metrics: StudyCardMetric[] = ["focusTime", "sessions", "streak", "gold"];
  return metrics.filter((metric) => selection[metric] && (metric !== "gold" || goldTomatoes !== null));
}

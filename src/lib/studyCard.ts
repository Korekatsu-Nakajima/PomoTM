import type { StudyDailyRecord } from "@/lib/studyProgressCore";

function shiftStudyCardDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export type StudyCardFormat = "square" | "portrait" | "story";

export type StudyCardMetric = "PomoTime" | "sessions" | "streak" | "gold";

export type StudyCardMetricSelection = Record<StudyCardMetric, boolean>;

export type StudyCardDay = {
  date: string;
  PomoSessions: number;
  PomoSeconds: number;
};

export type StudyCardSummary = {
  startDate: string;
  endDate: string;
  totalPomoSeconds: number;
  completedPomoSessions: number;
  currentStreak: number;
  goldTomatoes: number | null;
  activeStudyDays: number;
  dailyAveragePomoSeconds: number;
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
  PomoTime: true,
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
      PomoSessions: entry?.PomoSessions ?? 0,
      PomoSeconds: entry?.PomoSeconds ?? 0,
    };
  });
  const totalPomoSeconds = days.reduce((total, entry) => total + entry.PomoSeconds, 0);
  const completedPomoSessions = days.reduce((total, entry) => total + entry.PomoSessions, 0);

  return {
    startDate,
    endDate: todayKey,
    totalPomoSeconds,
    completedPomoSessions,
    currentStreak,
    goldTomatoes,
    activeStudyDays: days.filter((entry) => entry.PomoSessions > 0).length,
    dailyAveragePomoSeconds: Math.round(totalPomoSeconds / 7),
    days,
  };
}

export function selectedStudyCardMetrics(
  selection: StudyCardMetricSelection,
  goldTomatoes: number | null,
): StudyCardMetric[] {
  const metrics: StudyCardMetric[] = ["PomoTime", "sessions", "streak", "gold"];
  return metrics.filter((metric) => selection[metric] && (metric !== "gold" || goldTomatoes !== null));
}

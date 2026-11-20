const STUDY_SESSION_DURATION_SECONDS = 25 * 60;
const EARLIEST_STUDY_COMPLETION_MS = Date.UTC(2020, 0, 1);
const FUTURE_STUDY_COMPLETION_TOLERANCE_MS = 5 * 60 * 1_000;

type InternalStudySession = {
  sessionId: string;
  completedAt: string;
  PomoDurationSeconds: number;
  completionStatus: "completed";
};

type InternalStudyProgress = {
  timeZone: string;
  daily: Array<{ date: string; PomoSessions: number; PomoSeconds: number }>;
  hourly: Array<{ date: string; hour: number; PomoSessions: number; PomoSeconds: number }>;
  summary: {
    totalPomoSessions: number;
    totalPomoSeconds: number;
    activeStudyDays: number;
    currentStreak: number;
    longestStreak: number;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function normalizeStudySessionApiInput(value: unknown, now = Date.now()): InternalStudySession | null {
  if (!isRecord(value)
    || Object.keys(value).length !== 4
    || !["sessionId", "completedAt", "focusDurationSeconds", "completionStatus"].every((key) => key in value)
    || typeof value.sessionId !== "string"
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.sessionId)
    || typeof value.completedAt !== "string"
    || value.focusDurationSeconds !== STUDY_SESSION_DURATION_SECONDS
    || value.completionStatus !== "completed") return null;
  const completedAt = Date.parse(value.completedAt);
  if (!Number.isFinite(completedAt)
    || new Date(completedAt).toISOString() !== value.completedAt
    || completedAt < EARLIEST_STUDY_COMPLETION_MS
    || completedAt > now + FUTURE_STUDY_COMPLETION_TOLERANCE_MS) return null;
  return {
    sessionId: value.sessionId,
    completedAt: value.completedAt,
    PomoDurationSeconds: STUDY_SESSION_DURATION_SECONDS,
    completionStatus: "completed",
  };
}

export function studyProgressApiResponse(progress: InternalStudyProgress) {
  return {
    timeZone: progress.timeZone,
    daily: progress.daily.map((entry) => ({
      date: entry.date,
      focusSessions: entry.PomoSessions,
      focusSeconds: entry.PomoSeconds,
    })),
    hourly: progress.hourly.map((entry) => ({
      date: entry.date,
      hour: entry.hour,
      focusSessions: entry.PomoSessions,
      focusSeconds: entry.PomoSeconds,
    })),
    summary: {
      totalFocusSessions: progress.summary.totalPomoSessions,
      totalFocusSeconds: progress.summary.totalPomoSeconds,
      activeStudyDays: progress.summary.activeStudyDays,
      currentStreak: progress.summary.currentStreak,
      longestStreak: progress.summary.longestStreak,
    },
  };
}

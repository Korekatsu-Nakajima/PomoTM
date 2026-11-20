"use client";

import { getToken as getAppCheckToken } from "firebase/app-check";
import type { User } from "firebase/auth";
import { appCheck } from "@/lib/firebase";
import {
  Pomo_SESSION_DURATION_SECONDS,
  isValidIanaTimeZone,
  type PomoSessionRecord,
  type StudyDailyRecord,
  type StudyHourlyRecord,
  type StudyProgressData,
  type StudySummary,
} from "@/lib/studyProgressCore";

type ApiErrorResponse = { error?: string; code?: string };

export class StudyProgressApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "StudyProgressApiError";
    this.code = code;
  }
}

const apiBaseUrl = process.env.NEXT_PUBLIC_PREMIUM_API_BASE_URL?.replace(/\/+$/, "") ?? "";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSummary(value: unknown): value is Record<string, number> {
  if (!isRecord(value)) return false;
  return ["totalFocusSessions", "totalFocusSeconds", "activeStudyDays", "currentStreak", "longestStreak"]
    .every((key) => Number.isSafeInteger(value[key]) && Number(value[key]) >= 0);
}

function isDailyRecord(value: unknown): value is Record<string, unknown> & { date: string } {
  return isRecord(value)
    && typeof value.date === "string"
    && /^\d{4}-\d{2}-\d{2}$/.test(value.date)
    && Number.isSafeInteger(value.focusSessions)
    && Number(value.focusSessions) >= 0
    && Number.isSafeInteger(value.focusSeconds)
    && Number(value.focusSeconds) >= 0;
}

function isHourlyRecord(value: unknown): value is Record<string, unknown> & { date: string; hour: number } {
  return isRecord(value)
    && typeof value.date === "string"
    && /^\d{4}-\d{2}-\d{2}$/.test(value.date)
    && Number.isInteger(value.hour)
    && Number(value.hour) >= 0
    && Number(value.hour) <= 23
    && Number.isSafeInteger(value.focusSessions)
    && Number(value.focusSessions) >= 0
    && Number.isSafeInteger(value.focusSeconds)
    && Number(value.focusSeconds) >= 0;
}

function parseProgressData(value: unknown): StudyProgressData {
  if (!isRecord(value)
    || !isValidIanaTimeZone(value.timeZone)
    || !Array.isArray(value.daily)
    || !value.daily.every(isDailyRecord)
    || !(value.hourly === undefined
      || (Array.isArray(value.hourly) && value.hourly.every(isHourlyRecord)))
    || !isSummary(value.summary)) {
    throw new StudyProgressApiError("invalid_study_progress_response", "Study progress API returned an invalid response.");
  }
  return {
    timeZone: value.timeZone,
    daily: value.daily.map((entry): StudyDailyRecord => ({
      date: entry.date,
      PomoSessions: Number(entry.focusSessions),
      PomoSeconds: Number(entry.focusSeconds),
    })),
    hourly: value.hourly === undefined ? [] : value.hourly.map((entry): StudyHourlyRecord => ({
      date: entry.date,
      hour: entry.hour,
      PomoSessions: Number(entry.focusSessions),
      PomoSeconds: Number(entry.focusSeconds),
    })),
    summary: {
      totalPomoSessions: Number(value.summary.totalFocusSessions),
      totalPomoSeconds: Number(value.summary.totalFocusSeconds),
      activeStudyDays: Number(value.summary.activeStudyDays),
      currentStreak: Number(value.summary.currentStreak),
      longestStreak: Number(value.summary.longestStreak),
    } satisfies StudySummary,
  };
}

function assertConfigured() {
  if (!apiBaseUrl) {
    throw new StudyProgressApiError("study_progress_not_configured", "Study progress API is not configured.");
  }
}

async function authenticatedHeaders(user: User, browserTimeZone: string): Promise<Headers> {
  assertConfigured();
  if (!appCheck || !isValidIanaTimeZone(browserTimeZone)) {
    throw new StudyProgressApiError("study_progress_not_configured", "Firebase App Check or browser time zone is unavailable.");
  }
  const [idToken, appCheckResult] = await Promise.all([
    user.getIdToken(),
    getAppCheckToken(appCheck, false),
  ]);
  return new Headers({
    Authorization: `Bearer ${idToken}`,
    "Content-Type": "application/json",
    "X-Firebase-AppCheck": appCheckResult.token,
    "X-PomoTM-Time-Zone": browserTimeZone,
  });
}

async function readError(response: Response): Promise<StudyProgressApiError> {
  const payload: unknown = await response.json().catch(() => null);
  const parsed = isRecord(payload) ? payload as ApiErrorResponse : null;
  return new StudyProgressApiError(
    typeof parsed?.code === "string" ? parsed.code : "study_progress_request_failed",
    typeof parsed?.error === "string" ? parsed.error : "Study progress request failed.",
  );
}

export function createPomoSessionRecord(): PomoSessionRecord {
  return {
    sessionId: crypto.randomUUID(),
    completedAt: new Date().toISOString(),
    PomoDurationSeconds: Pomo_SESSION_DURATION_SECONDS,
    completionStatus: "completed",
  };
}

export async function fetchAccountStudyProgress(
  user: User,
  browserTimeZone: string,
): Promise<StudyProgressData> {
  const headers = await authenticatedHeaders(user, browserTimeZone);
  const response = await fetch(`${apiBaseUrl}/study-progress`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  if (!response.ok) throw await readError(response);
  return parseProgressData(await response.json());
}

export async function appendAccountPomoSessions(
  user: User,
  browserTimeZone: string,
  sessions: readonly PomoSessionRecord[],
): Promise<{ timeZone: string; accepted: number; verifiedSessionIds: string[] }> {
  if (sessions.length < 1 || sessions.length > 100) {
    throw new StudyProgressApiError("invalid_study_sessions", "Study session batch size is invalid.");
  }
  const headers = await authenticatedHeaders(user, browserTimeZone);
  const response = await fetch(`${apiBaseUrl}/study-sessions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      sessions: sessions.map((session) => ({
        sessionId: session.sessionId,
        completedAt: session.completedAt,
        focusDurationSeconds: session.PomoDurationSeconds,
        completionStatus: session.completionStatus,
      })),
    }),
  });
  if (!response.ok) throw await readError(response);
  const payload: unknown = await response.json();
  if (!isRecord(payload)
    || !isValidIanaTimeZone(payload.timeZone)
    || !Number.isSafeInteger(payload.accepted)
    || Number(payload.accepted) < 0
    || !Array.isArray(payload.verifiedSessionIds)
    || payload.verifiedSessionIds.some((sessionId) => typeof sessionId !== "string")) {
    throw new StudyProgressApiError("invalid_study_progress_response", "Study progress API returned an invalid response.");
  }
  const verifiedSessionIds = payload.verifiedSessionIds as string[];
  const expectedSessionIds = sessions.map((session) => session.sessionId);
  if (verifiedSessionIds.length !== expectedSessionIds.length
    || expectedSessionIds.some((sessionId) => !verifiedSessionIds.includes(sessionId))) {
    throw new StudyProgressApiError("study_session_verification_failed", "Stored study sessions could not be verified.");
  }
  return { timeZone: payload.timeZone, accepted: Number(payload.accepted), verifiedSessionIds };
}

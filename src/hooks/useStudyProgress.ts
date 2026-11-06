"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import {
  appendAccountFocusSessions,
  createFocusSessionRecord,
  fetchAccountStudyProgress,
} from "@/lib/studyProgress";
import {
  aggregateStudySessions,
  FOCUS_SESSION_DURATION_SECONDS,
  isValidIanaTimeZone,
  summarizeStudyDaily,
  type FocusSessionRecord,
  type StudyProgressData,
} from "@/lib/studyProgressCore";

const GUEST_STUDY_STORAGE_KEY = "pomotm:study-sessions:v1";
const ACCOUNT_OUTBOX_PREFIX = "pomotm:study-session-outbox:v1:";
const MAX_STORED_SESSIONS = 50_000;
const EMPTY_PROGRESS: StudyProgressData = {
  timeZone: "UTC",
  daily: [],
  summary: {
    totalFocusSessions: 0,
    totalFocusSeconds: 0,
    activeStudyDays: 0,
    currentStreak: 0,
    longestStreak: 0,
  },
};

type StoredSessions = { version: 1; sessions: FocusSessionRecord[] };

type UseStudyProgressOptions = {
  authUser: User | null;
  authResolved: boolean;
};

export type StudyProgressState = StudyProgressData & {
  loading: boolean;
  syncError: boolean;
  isAccountData: boolean;
  recordFocusCompletion: () => void;
  retrySync: () => void;
};

function browserTimeZone(): string {
  try {
    const value = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (isValidIanaTimeZone(value)) return value;
  } catch {
    // UTC is an IANA zone and is used only when the browser cannot expose its zone.
  }
  return "UTC";
}

function isFocusSessionRecord(value: unknown): value is FocusSessionRecord {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<FocusSessionRecord>;
  return typeof session.sessionId === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(session.sessionId)
    && typeof session.completedAt === "string"
    && Number.isFinite(Date.parse(session.completedAt))
    && session.focusDurationSeconds === FOCUS_SESSION_DURATION_SECONDS
    && session.completionStatus === "completed";
}

function readStoredSessions(key: string): FocusSessionRecord[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!value || typeof value !== "object") return [];
    const stored = value as Partial<StoredSessions>;
    if (stored.version !== 1 || !Array.isArray(stored.sessions)) return [];
    const unique = new Map<string, FocusSessionRecord>();
    for (const session of stored.sessions.slice(0, MAX_STORED_SESSIONS)) {
      if (isFocusSessionRecord(session)) unique.set(session.sessionId, session);
    }
    return [...unique.values()];
  } catch {
    return [];
  }
}

function writeStoredSessions(key: string, sessions: readonly FocusSessionRecord[]) {
  try {
    const unique = new Map(sessions.map((session) => [session.sessionId, session]));
    localStorage.setItem(key, JSON.stringify({
      version: 1,
      sessions: [...unique.values()].slice(-MAX_STORED_SESSIONS),
    } satisfies StoredSessions));
  } catch {
    return;
  }
}

function removeStoredSessionIds(key: string, importedIds: ReadonlySet<string>) {
  const remaining = readStoredSessions(key).filter((session) => !importedIds.has(session.sessionId));
  if (remaining.length > 0) {
    writeStoredSessions(key, remaining);
    return;
  }
  try {
    localStorage.removeItem(key);
  } catch {
    return;
  }
}

async function hashUserId(uid: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function uploadInChunks(user: User, timeZone: string, sessions: readonly FocusSessionRecord[]) {
  for (let index = 0; index < sessions.length; index += 100) {
    await appendAccountFocusSessions(user, timeZone, sessions.slice(index, index + 100));
  }
}

export function useStudyProgress({ authUser, authResolved }: UseStudyProgressOptions): StudyProgressState {
  const [progress, setProgress] = useState<StudyProgressData>(EMPTY_PROGRESS);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState(false);
  const [retryVersion, setRetryVersion] = useState(0);
  const generationRef = useRef(0);
  const authUserRef = useRef(authUser);
  const progressOwnerUidRef = useRef<string | null>(null);
  const ownerHashRef = useRef<{ uid: string; hash: string } | null>(null);
  const timeZoneRef = useRef(browserTimeZone());
  authUserRef.current = authUser;

  const retrySync = useCallback(() => setRetryVersion((value) => value + 1), []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setProgress((current) => summarizeStudyDaily(current.daily, current.timeZone, new Date()));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!authResolved) return;
    const generation = ++generationRef.current;
    const currentBrowserTimeZone = browserTimeZone();
    timeZoneRef.current = currentBrowserTimeZone;
    setLoading(true);
    setSyncError(false);

    if (!authUser) {
      progressOwnerUidRef.current = null;
      ownerHashRef.current = null;
      const guestSessions = readStoredSessions(GUEST_STUDY_STORAGE_KEY);
      setProgress(aggregateStudySessions(guestSessions, currentBrowserTimeZone));
      setLoading(false);
      return;
    }

    const currentUser = authUser;
    if (progressOwnerUidRef.current !== currentUser.uid) {
      progressOwnerUidRef.current = currentUser.uid;
      ownerHashRef.current = null;
      setProgress({ ...EMPTY_PROGRESS, timeZone: currentBrowserTimeZone });
    }
    const synchronize = async () => {
      const ownerHash = await hashUserId(currentUser.uid);
      if (generation !== generationRef.current || authUserRef.current?.uid !== currentUser.uid) return;
      ownerHashRef.current = { uid: currentUser.uid, hash: ownerHash };
      const outboxKey = `${ACCOUNT_OUTBOX_PREFIX}${ownerHash}`;
      const guestSessions = readStoredSessions(GUEST_STUDY_STORAGE_KEY);
      const pendingSessions = readStoredSessions(outboxKey);

      if (guestSessions.length > 0) {
        await uploadInChunks(currentUser, currentBrowserTimeZone, guestSessions);
        if (generation !== generationRef.current || authUserRef.current?.uid !== currentUser.uid) return;
        removeStoredSessionIds(
          GUEST_STUDY_STORAGE_KEY,
          new Set(guestSessions.map((session) => session.sessionId)),
        );
      }
      if (pendingSessions.length > 0) {
        await uploadInChunks(currentUser, currentBrowserTimeZone, pendingSessions);
        if (generation !== generationRef.current || authUserRef.current?.uid !== currentUser.uid) return;
        removeStoredSessionIds(outboxKey, new Set(pendingSessions.map((session) => session.sessionId)));
      }

      const accountProgress = await fetchAccountStudyProgress(currentUser, currentBrowserTimeZone);
      if (generation !== generationRef.current || authUserRef.current?.uid !== currentUser.uid) return;
      timeZoneRef.current = accountProgress.timeZone;
      setProgress(accountProgress);
      setLoading(false);
    };

    void synchronize().catch(() => {
      if (generation !== generationRef.current || authUserRef.current?.uid !== currentUser.uid) return;
      setSyncError(true);
      setLoading(false);
    });
  }, [authResolved, authUser, retryVersion]);

  const recordFocusCompletion = useCallback(() => {
    const session = createFocusSessionRecord();
    const currentUser = authUserRef.current;
    if (!currentUser) {
      const sessions = [...readStoredSessions(GUEST_STUDY_STORAGE_KEY), session];
      writeStoredSessions(GUEST_STUDY_STORAGE_KEY, sessions);
      const zone = browserTimeZone();
      timeZoneRef.current = zone;
      setProgress(aggregateStudySessions(sessions, zone));
      return;
    }

    const persistForAccount = async () => {
      const currentOwnerHash = ownerHashRef.current;
      const ownerHash = currentOwnerHash?.uid === currentUser.uid
        ? currentOwnerHash.hash
        : await hashUserId(currentUser.uid);
      const outboxKey = `${ACCOUNT_OUTBOX_PREFIX}${ownerHash}`;
      writeStoredSessions(outboxKey, [...readStoredSessions(outboxKey), session]);
      if (authUserRef.current?.uid !== currentUser.uid) return;
      ownerHashRef.current = { uid: currentUser.uid, hash: ownerHash };
      setRetryVersion((value) => value + 1);
    };
    void persistForAccount();
  }, []);

  return {
    ...progress,
    loading,
    syncError,
    isAccountData: Boolean(authUser),
    recordFocusCompletion,
    retrySync,
  };
}

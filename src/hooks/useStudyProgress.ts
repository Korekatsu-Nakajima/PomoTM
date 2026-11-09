"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { withExclusiveBrowserLock } from "@/lib/browserLock";
import { appendAccountFocusSessions, createFocusSessionRecord, fetchAccountStudyProgress } from "@/lib/studyProgress";
import { createStudyImportTransaction, executeStudyImport, retainUnimportedSessions, STUDY_IMPORT_STORAGE_KEY, type StudyImportTransaction } from "@/lib/studyImport";
import { aggregateStudySessions, FOCUS_SESSION_DURATION_SECONDS, isValidIanaTimeZone, summarizeStudyDaily, type FocusSessionRecord, type StudyProgressData } from "@/lib/studyProgressCore";

export const GUEST_STUDY_STORAGE_KEY = "pomotm:study-sessions:v1";
const ACCOUNT_OUTBOX_PREFIX = "pomotm:study-session-outbox:v1:";
const STUDY_STORAGE_LOCK = "study-storage";
const MAX_STORED_SESSIONS = 50_000;
const EMPTY_PROGRESS: StudyProgressData = { timeZone: "UTC", daily: [], summary: { totalFocusSessions: 0, totalFocusSeconds: 0, activeStudyDays: 0, currentStreak: 0, longestStreak: 0 } };

type StoredSessions = { version: 1; sessions: FocusSessionRecord[] };
type UseStudyProgressOptions = { authUser: User | null; authResolved: boolean };

export type GuestStudyImportRequest = {
  accountLabel: string;
  uidHint: string;
  sessionCount: number;
  totalFocusSeconds: number;
  status: "awaiting-confirmation" | "importing" | "failed" | "blocked-by-another-account";
};

export type StudyProgressState = StudyProgressData & {
  loading: boolean;
  syncError: boolean;
  isAccountData: boolean;
  guestImport: GuestStudyImportRequest | null;
  recordFocusCompletion: () => void;
  retrySync: () => void;
  confirmGuestImport: () => Promise<void>;
  cancelGuestImport: () => void;
};

function browserTimeZone(): string {
  try {
    const value = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (isValidIanaTimeZone(value)) return value;
  } catch {
    // UTC is used when the browser cannot expose a valid IANA zone.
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

function uniqueSessions(sessions: readonly FocusSessionRecord[]): FocusSessionRecord[] {
  return [...new Map(sessions.map((session) => [session.sessionId, session])).values()].slice(-MAX_STORED_SESSIONS);
}

export function readStoredStudySessions(storage: Storage, key: string): FocusSessionRecord[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(key) ?? "null");
    if (!value || typeof value !== "object") return [];
    const stored = value as Partial<StoredSessions>;
    if (stored.version !== 1 || !Array.isArray(stored.sessions)) return [];
    return uniqueSessions(stored.sessions.filter(isFocusSessionRecord));
  } catch {
    return [];
  }
}

function writeStoredSessions(storage: Storage, key: string, sessions: readonly FocusSessionRecord[]): void {
  storage.setItem(key, JSON.stringify({ version: 1, sessions: uniqueSessions(sessions) } satisfies StoredSessions));
}

function removeStoredSessionIds(storage: Storage, key: string, importedIds: ReadonlySet<string>): void {
  const remaining = retainUnimportedSessions(readStoredStudySessions(storage, key), importedIds);
  if (remaining.length > 0) writeStoredSessions(storage, key, remaining);
  else storage.removeItem(key);
}

function readImportTransaction(storage: Storage): StudyImportTransaction | null {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STUDY_IMPORT_STORAGE_KEY) ?? "null");
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Partial<StudyImportTransaction>;
    if (value.version !== 1 || typeof value.targetOwnerHash !== "string" || !/^[a-f0-9]{64}$/.test(value.targetOwnerHash)
      || !isValidIanaTimeZone(value.timeZone) || typeof value.createdAt !== "string" || typeof value.updatedAt !== "string"
      || !Number.isSafeInteger(value.nextSessionIndex) || Number(value.nextSessionIndex) < 0 || !Array.isArray(value.sessions)
      || !value.sessions.every(isFocusSessionRecord) || Number(value.nextSessionIndex) > value.sessions.length) return null;
    return { ...value, sessions: uniqueSessions(value.sessions) } as StudyImportTransaction;
  } catch {
    return null;
  }
}

function writeImportTransaction(storage: Storage, transaction: StudyImportTransaction): void {
  storage.setItem(STUDY_IMPORT_STORAGE_KEY, JSON.stringify(transaction));
  const verified = readImportTransaction(storage);
  if (!verified || verified.targetOwnerHash !== transaction.targetOwnerHash || verified.sessions.length !== transaction.sessions.length
    || verified.sessions.some((session, index) => session.sessionId !== transaction.sessions[index]?.sessionId)) {
    throw new Error("Guest study backup could not be verified.");
  }
}

async function hashUserId(uid: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function makeImportRequest(user: User, sessions: readonly FocusSessionRecord[], status: GuestStudyImportRequest["status"]): GuestStudyImportRequest {
  const hint = user.uid.length <= 10 ? `${user.uid.slice(0, 2)}…${user.uid.slice(-2)}` : `${user.uid.slice(0, 6)}…${user.uid.slice(-4)}`;
  return {
    accountLabel: user.displayName?.trim() || user.email?.trim() || "Authenticated account",
    uidHint: hint,
    sessionCount: sessions.length,
    totalFocusSeconds: sessions.reduce((total, session) => total + session.focusDurationSeconds, 0),
    status,
  };
}

export function useStudyProgress({ authUser, authResolved }: UseStudyProgressOptions): StudyProgressState {
  const [progress, setProgress] = useState<StudyProgressData>(EMPTY_PROGRESS);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState(false);
  const [guestImport, setGuestImport] = useState<GuestStudyImportRequest | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);
  const generationRef = useRef(0);
  const authUserRef = useRef(authUser);
  const progressOwnerUidRef = useRef<string | null>(null);
  const ownerHashRef = useRef<{ uid: string; hash: string } | null>(null);
  const dismissedUidRef = useRef<string | null>(null);
  const timeZoneRef = useRef(browserTimeZone());

  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  const retrySync = useCallback(() => setRetryVersion((value) => value + 1), []);
  const cancelGuestImport = useCallback(() => {
    dismissedUidRef.current = authUserRef.current?.uid ?? null;
    setGuestImport(null);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => setProgress((current) => summarizeStudyDaily(current.daily, current.timeZone, new Date())), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!authResolved) return;
    const generation = ++generationRef.current;
    const currentBrowserTimeZone = browserTimeZone();
    timeZoneRef.current = currentBrowserTimeZone;
    queueMicrotask(() => {
      if (generation !== generationRef.current) return;
      setLoading(true);
      setSyncError(false);
    });

    if (!authUser) {
      progressOwnerUidRef.current = null;
      ownerHashRef.current = null;
      dismissedUidRef.current = null;
      queueMicrotask(() => {
        if (generation !== generationRef.current) return;
        setGuestImport(null);
        setProgress(aggregateStudySessions(readStoredStudySessions(localStorage, GUEST_STUDY_STORAGE_KEY), currentBrowserTimeZone));
        setLoading(false);
      });
      return;
    }

    const currentUser = authUser;
    if (progressOwnerUidRef.current !== currentUser.uid) {
      progressOwnerUidRef.current = currentUser.uid;
      ownerHashRef.current = null;
      dismissedUidRef.current = null;
      queueMicrotask(() => {
        if (generation !== generationRef.current) return;
        setGuestImport(null);
        setProgress({ ...EMPTY_PROGRESS, timeZone: currentBrowserTimeZone });
      });
    }

    const synchronize = async () => {
      const ownerHash = await hashUserId(currentUser.uid);
      if (generation !== generationRef.current || authUserRef.current?.uid !== currentUser.uid) return;
      ownerHashRef.current = { uid: currentUser.uid, hash: ownerHash };
      const transaction = readImportTransaction(localStorage);
      const importSessions = transaction?.targetOwnerHash === ownerHash ? transaction.sessions : readStoredStudySessions(localStorage, GUEST_STUDY_STORAGE_KEY);
      if (transaction && transaction.targetOwnerHash !== ownerHash) setGuestImport(makeImportRequest(currentUser, transaction.sessions, "blocked-by-another-account"));
      else if (importSessions.length > 0 && dismissedUidRef.current !== currentUser.uid) setGuestImport(makeImportRequest(currentUser, importSessions, "awaiting-confirmation"));

      const outboxKey = `${ACCOUNT_OUTBOX_PREFIX}${ownerHash}`;
      await withExclusiveBrowserLock(STUDY_STORAGE_LOCK, async () => {
        const pendingSessions = readStoredStudySessions(localStorage, outboxKey);
        for (let index = 0; index < pendingSessions.length; index += 100) {
          if (authUserRef.current?.uid !== currentUser.uid) return;
          await appendAccountFocusSessions(currentUser, currentBrowserTimeZone, pendingSessions.slice(index, index + 100));
        }
        if (authUserRef.current?.uid !== currentUser.uid) return;
        removeStoredSessionIds(localStorage, outboxKey, new Set(pendingSessions.map((session) => session.sessionId)));
      });
      if (generation !== generationRef.current || authUserRef.current?.uid !== currentUser.uid) return;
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

  const confirmGuestImport = useCallback(async () => {
    const currentUser = authUserRef.current;
    if (!currentUser) return;
    const currentOwnerHash = ownerHashRef.current?.uid === currentUser.uid ? ownerHashRef.current.hash : await hashUserId(currentUser.uid);
    setGuestImport((current) => current ? { ...current, status: "importing" } : current);
    setSyncError(false);
    try {
      const importedProgress = await withExclusiveBrowserLock(STUDY_STORAGE_LOCK, async () => {
        if (authUserRef.current?.uid !== currentUser.uid) throw new Error("Authenticated account changed.");
        let transaction = readImportTransaction(localStorage);
        if (transaction && transaction.targetOwnerHash !== currentOwnerHash) throw new Error("Guest study backup belongs to another account.");
        if (!transaction) {
          const guestSessions = readStoredStudySessions(localStorage, GUEST_STUDY_STORAGE_KEY);
          if (guestSessions.length === 0) return fetchAccountStudyProgress(currentUser, timeZoneRef.current);
          transaction = createStudyImportTransaction(currentOwnerHash, timeZoneRef.current, guestSessions);
          writeImportTransaction(localStorage, transaction);
        }
        const verifiedProgress = await executeStudyImport(transaction, {
          targetOwnerHash: currentOwnerHash,
          isTargetCurrent: () => authUserRef.current?.uid === currentUser.uid,
          upload: (sessions) => appendAccountFocusSessions(currentUser, transaction.timeZone, sessions).then(() => undefined),
          verify: () => fetchAccountStudyProgress(currentUser, transaction.timeZone),
          persist: (updated) => writeImportTransaction(localStorage, updated),
        });
        removeStoredSessionIds(localStorage, GUEST_STUDY_STORAGE_KEY, new Set(transaction.sessions.map((session) => session.sessionId)));
        localStorage.removeItem(STUDY_IMPORT_STORAGE_KEY);
        return verifiedProgress;
      });
      if (authUserRef.current?.uid !== currentUser.uid) return;
      setProgress(importedProgress);
      setGuestImport(null);
      setLoading(false);
    } catch {
      if (authUserRef.current?.uid !== currentUser.uid) return;
      const transaction = readImportTransaction(localStorage);
      const sessions = transaction?.targetOwnerHash === currentOwnerHash ? transaction.sessions : readStoredStudySessions(localStorage, GUEST_STUDY_STORAGE_KEY);
      setGuestImport(makeImportRequest(currentUser, sessions, "failed"));
      setSyncError(true);
    }
  }, []);

  const recordFocusCompletion = useCallback(() => {
    const session = createFocusSessionRecord();
    const operationUser = authUserRef.current;
    void withExclusiveBrowserLock(STUDY_STORAGE_LOCK, async () => {
      if (!operationUser) {
        const sessions = [...readStoredStudySessions(localStorage, GUEST_STUDY_STORAGE_KEY), session];
        writeStoredSessions(localStorage, GUEST_STUDY_STORAGE_KEY, sessions);
        if (authUserRef.current) return;
        const zone = browserTimeZone();
        timeZoneRef.current = zone;
        setProgress(aggregateStudySessions(sessions, zone));
        return;
      }
      if (authUserRef.current?.uid !== operationUser.uid) return;
      const currentOwnerHash = ownerHashRef.current;
      const ownerHash = currentOwnerHash?.uid === operationUser.uid ? currentOwnerHash.hash : await hashUserId(operationUser.uid);
      if (authUserRef.current?.uid !== operationUser.uid) return;
      const outboxKey = `${ACCOUNT_OUTBOX_PREFIX}${ownerHash}`;
      writeStoredSessions(localStorage, outboxKey, [...readStoredStudySessions(localStorage, outboxKey), session]);
      ownerHashRef.current = { uid: operationUser.uid, hash: ownerHash };
      setRetryVersion((value) => value + 1);
    }).catch(() => setSyncError(true));
  }, []);

  return { ...progress, loading, syncError, isAccountData: Boolean(authUser), guestImport, recordFocusCompletion, retrySync, confirmGuestImport, cancelGuestImport };
}

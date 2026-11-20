import type { PomoSessionRecord } from "./studyProgressCore";

const EXPECTED_Pomo_SESSION_DURATION_SECONDS = 25 * 60;

export const GUEST_STUDY_STORAGE_KEY = "pomotm:study-sessions:v1";
export const ACCOUNT_OUTBOX_PREFIX = "pomotm:study-session-outbox:v1:";
export const STUDY_PENDING_PREFIX = "pomotm:study-session-pending:v1:";
const MAX_STORED_SESSIONS = 50_000;

type StoredStudySession = {
  sessionId?: unknown;
  completedAt?: unknown;
  focusDurationSeconds?: unknown;
  PomoDurationSeconds?: unknown;
  completionStatus?: unknown;
};
type StoredSessions = { version: 1; sessions: StoredStudySession[] };
type PendingPomoSession = {
  version: 1;
  owner: "guest" | string;
  session: PomoSessionRecord;
};

const volatilePendingPomoSessions = new Map<string, PendingPomoSession>();

export type StudyStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

export function normalizePomoSessionRecord(value: unknown): PomoSessionRecord | null {
  if (!value || typeof value !== "object") return null;
  const session = value as StoredStudySession;
  const duration = session.focusDurationSeconds ?? session.PomoDurationSeconds;
  if (!(typeof session.sessionId === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(session.sessionId)
    && typeof session.completedAt === "string"
    && Number.isFinite(Date.parse(session.completedAt))
    && duration === EXPECTED_Pomo_SESSION_DURATION_SECONDS
    && session.completionStatus === "completed")) return null;
  return {
    sessionId: session.sessionId,
    completedAt: session.completedAt,
    PomoDurationSeconds: EXPECTED_Pomo_SESSION_DURATION_SECONDS,
    completionStatus: "completed",
  };
}

export function isPomoSessionRecord(value: unknown): value is PomoSessionRecord {
  return normalizePomoSessionRecord(value) !== null;
}

function storedStudySession(session: PomoSessionRecord) {
  return {
    sessionId: session.sessionId,
    completedAt: session.completedAt,
    focusDurationSeconds: session.PomoDurationSeconds,
    completionStatus: session.completionStatus,
  };
}

function storedPendingPomoSession(value: PendingPomoSession) {
  return { ...value, session: storedStudySession(value.session) };
}

export function uniqueStudySessions(sessions: readonly PomoSessionRecord[]): PomoSessionRecord[] {
  return [...new Map(sessions.map((session) => [session.sessionId, session])).values()].slice(-MAX_STORED_SESSIONS);
}

export function readStoredStudySessions(storage: StudyStorage, key: string): PomoSessionRecord[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(key) ?? "null");
    if (!value || typeof value !== "object") return [];
    const stored = value as Partial<StoredSessions>;
    if (stored.version !== 1 || !Array.isArray(stored.sessions)) return [];
    return uniqueStudySessions(stored.sessions
      .map(normalizePomoSessionRecord)
      .filter((session): session is PomoSessionRecord => session !== null));
  } catch {
    return [];
  }
}

export function writeStoredStudySessions(storage: StudyStorage, key: string, sessions: readonly PomoSessionRecord[]): void {
  const canonicalSessions = uniqueStudySessions(sessions);
  const value = { version: 1, sessions: canonicalSessions.map(storedStudySession) } satisfies StoredSessions;
  storage.setItem(key, JSON.stringify(value));
  const verified = readStoredStudySessions(storage, key);
  if (verified.length !== canonicalSessions.length
    || verified.some((session, index) => JSON.stringify(session) !== JSON.stringify(canonicalSessions[index]))) {
    throw new Error("Study session storage could not be verified.");
  }
}

function pendingOwner(ownerHash: string | null): string {
  return ownerHash ?? "guest";
}

function pendingKey(ownerHash: string | null, sessionId: string): string {
  return `${STUDY_PENDING_PREFIX}${pendingOwner(ownerHash)}:${sessionId}`;
}

function readPendingPomoSession(storage: StudyStorage, key: string): PendingPomoSession | null {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(key) ?? "null");
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Partial<PendingPomoSession>;
    const session = normalizePomoSessionRecord(value.session);
    if (value.version !== 1 || typeof value.owner !== "string" || !session) return null;
    return { version: 1, owner: value.owner, session };
  } catch {
    return null;
  }
}

export function stagePendingPomoSession(
  storage: StudyStorage,
  ownerHash: string | null,
  session: PomoSessionRecord,
): void {
  const key = pendingKey(ownerHash, session.sessionId);
  const value: PendingPomoSession = { version: 1, owner: pendingOwner(ownerHash), session };
  try {
    storage.setItem(key, JSON.stringify(storedPendingPomoSession(value)));
    const verified = readPendingPomoSession(storage, key);
    if (!verified || verified.owner !== value.owner || JSON.stringify(verified.session) !== JSON.stringify(session)) {
      throw new Error("Pending Pomo session could not be verified.");
    }
    volatilePendingPomoSessions.delete(key);
  } catch (error) {
    volatilePendingPomoSessions.set(key, value);
    throw error;
  }
}

export function drainPendingPomoSessions(
  storage: StudyStorage,
  ownerHash: string | null,
  destinationKey: string,
): PomoSessionRecord[] {
  const owner = pendingOwner(ownerHash);
  const prefix = `${STUDY_PENDING_PREFIX}${owner}:`;
  for (const [key, value] of volatilePendingPomoSessions) {
    if (!key.startsWith(prefix)) continue;
    storage.setItem(key, JSON.stringify(storedPendingPomoSession(value)));
    const verified = readPendingPomoSession(storage, key);
    if (!verified || JSON.stringify(verified) !== JSON.stringify(value)) {
      throw new Error("Pending Pomo session recovery could not be verified.");
    }
    volatilePendingPomoSessions.delete(key);
  }
  const keys: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  const pending = keys
    .map((key) => ({ key, value: readPendingPomoSession(storage, key) }))
    .filter((entry): entry is { key: string; value: PendingPomoSession } => entry.value?.owner === owner);
  if (pending.length === 0) return readStoredStudySessions(storage, destinationKey);

  const sessions = uniqueStudySessions([
    ...readStoredStudySessions(storage, destinationKey),
    ...pending.map((entry) => entry.value.session),
  ]);
  writeStoredStudySessions(storage, destinationKey, sessions);
  const storedIds = new Set(readStoredStudySessions(storage, destinationKey).map((session) => session.sessionId));
  for (const entry of pending) {
    if (storedIds.has(entry.value.session.sessionId)) storage.removeItem(entry.key);
  }
  return sessions;
}

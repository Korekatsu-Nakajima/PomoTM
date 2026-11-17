import type { FocusSessionRecord } from "./studyProgressCore";

const EXPECTED_FOCUS_SESSION_DURATION_SECONDS = 25 * 60;

export const GUEST_STUDY_STORAGE_KEY = "pomotm:study-sessions:v1";
export const ACCOUNT_OUTBOX_PREFIX = "pomotm:study-session-outbox:v1:";
export const STUDY_PENDING_PREFIX = "pomotm:study-session-pending:v1:";
const MAX_STORED_SESSIONS = 50_000;

type StoredSessions = { version: 1; sessions: FocusSessionRecord[] };
type PendingFocusSession = {
  version: 1;
  owner: "guest" | string;
  session: FocusSessionRecord;
};

const volatilePendingFocusSessions = new Map<string, PendingFocusSession>();

export type StudyStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

export function isFocusSessionRecord(value: unknown): value is FocusSessionRecord {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<FocusSessionRecord>;
  return typeof session.sessionId === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(session.sessionId)
    && typeof session.completedAt === "string"
    && Number.isFinite(Date.parse(session.completedAt))
    && session.focusDurationSeconds === EXPECTED_FOCUS_SESSION_DURATION_SECONDS
    && session.completionStatus === "completed";
}

export function uniqueStudySessions(sessions: readonly FocusSessionRecord[]): FocusSessionRecord[] {
  return [...new Map(sessions.map((session) => [session.sessionId, session])).values()].slice(-MAX_STORED_SESSIONS);
}

export function readStoredStudySessions(storage: StudyStorage, key: string): FocusSessionRecord[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(key) ?? "null");
    if (!value || typeof value !== "object") return [];
    const stored = value as Partial<StoredSessions>;
    if (stored.version !== 1 || !Array.isArray(stored.sessions)) return [];
    return uniqueStudySessions(stored.sessions.filter(isFocusSessionRecord));
  } catch {
    return [];
  }
}

export function writeStoredStudySessions(storage: StudyStorage, key: string, sessions: readonly FocusSessionRecord[]): void {
  const value = { version: 1, sessions: uniqueStudySessions(sessions) } satisfies StoredSessions;
  storage.setItem(key, JSON.stringify(value));
  const verified = readStoredStudySessions(storage, key);
  if (verified.length !== value.sessions.length
    || verified.some((session, index) => JSON.stringify(session) !== JSON.stringify(value.sessions[index]))) {
    throw new Error("Study session storage could not be verified.");
  }
}

function pendingOwner(ownerHash: string | null): string {
  return ownerHash ?? "guest";
}

function pendingKey(ownerHash: string | null, sessionId: string): string {
  return `${STUDY_PENDING_PREFIX}${pendingOwner(ownerHash)}:${sessionId}`;
}

function readPendingFocusSession(storage: StudyStorage, key: string): PendingFocusSession | null {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(key) ?? "null");
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Partial<PendingFocusSession>;
    if (value.version !== 1 || typeof value.owner !== "string" || !isFocusSessionRecord(value.session)) return null;
    return value as PendingFocusSession;
  } catch {
    return null;
  }
}

export function stagePendingFocusSession(
  storage: StudyStorage,
  ownerHash: string | null,
  session: FocusSessionRecord,
): void {
  const key = pendingKey(ownerHash, session.sessionId);
  const value: PendingFocusSession = { version: 1, owner: pendingOwner(ownerHash), session };
  try {
    storage.setItem(key, JSON.stringify(value));
    const verified = readPendingFocusSession(storage, key);
    if (!verified || verified.owner !== value.owner || JSON.stringify(verified.session) !== JSON.stringify(session)) {
      throw new Error("Pending focus session could not be verified.");
    }
    volatilePendingFocusSessions.delete(key);
  } catch (error) {
    volatilePendingFocusSessions.set(key, value);
    throw error;
  }
}

export function drainPendingFocusSessions(
  storage: StudyStorage,
  ownerHash: string | null,
  destinationKey: string,
): FocusSessionRecord[] {
  const owner = pendingOwner(ownerHash);
  const prefix = `${STUDY_PENDING_PREFIX}${owner}:`;
  for (const [key, value] of volatilePendingFocusSessions) {
    if (!key.startsWith(prefix)) continue;
    storage.setItem(key, JSON.stringify(value));
    const verified = readPendingFocusSession(storage, key);
    if (!verified || JSON.stringify(verified) !== JSON.stringify(value)) {
      throw new Error("Pending focus session recovery could not be verified.");
    }
    volatilePendingFocusSessions.delete(key);
  }
  const keys: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  const pending = keys
    .map((key) => ({ key, value: readPendingFocusSession(storage, key) }))
    .filter((entry): entry is { key: string; value: PendingFocusSession } => entry.value?.owner === owner);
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

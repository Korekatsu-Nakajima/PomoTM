export type StudySessionVerificationInput = {
  sessionId: string;
  completedAt: string;
  focusDurationSeconds: number;
  completionStatus: string;
};

export type StudySessionVerificationRow = {
  session_id: string;
  completed_at: string;
  focus_duration_seconds: number;
  completion_status: string;
};

type DatabaseValue = string | number | null | ArrayBuffer;
type StudyVerificationStatement = {
  bind(...values: DatabaseValue[]): StudyVerificationStatement;
  all<T>(): Promise<{ results: T[] }>;
};
export type StudyVerificationDatabase = {
  prepare(query: string): StudyVerificationStatement;
};

export function matchingStoredStudySessionIds(
  requested: readonly StudySessionVerificationInput[],
  stored: readonly StudySessionVerificationRow[],
): string[] {
  const storedById = new Map(stored.map((row) => [row.session_id, row]));
  return requested.filter((session) => {
    const row = storedById.get(session.sessionId);
    return row?.completed_at === session.completedAt
      && row.focus_duration_seconds === session.focusDurationSeconds
      && row.completion_status === session.completionStatus;
  }).map((session) => session.sessionId);
}

export async function verifyStoredStudySessions(
  database: StudyVerificationDatabase,
  userId: string,
  sessions: readonly StudySessionVerificationInput[],
): Promise<string[]> {
  const placeholders = sessions.map(() => "?").join(", ");
  const stored = await database.prepare(`
    SELECT session_id, completed_at, focus_duration_seconds, completion_status
    FROM focus_sessions
    WHERE user_id = ? AND session_id IN (${placeholders})
  `).bind(userId, ...sessions.map((session) => session.sessionId)).all<StudySessionVerificationRow>();
  return matchingStoredStudySessionIds(sessions, stored.results);
}

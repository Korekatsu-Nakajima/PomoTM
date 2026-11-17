import type { FocusSessionRecord, StudyProgressData } from "./studyProgressCore.ts";

export const STUDY_IMPORT_STORAGE_KEY = "pomotm:study-import:v1";
export const STUDY_IMPORT_CHUNK_SIZE = 100;

export type StudyImportTransaction = {
  version: 1;
  targetOwnerHash: string;
  timeZone: string;
  createdAt: string;
  updatedAt: string;
  nextSessionIndex: number;
  sessions: FocusSessionRecord[];
};

export type StudyImportDependencies = {
  targetOwnerHash: string;
  isTargetCurrent: () => boolean;
  upload: (sessions: readonly FocusSessionRecord[]) => Promise<{ verifiedSessionIds: string[] }>;
  verify: () => Promise<StudyProgressData>;
  persist: (transaction: StudyImportTransaction) => void;
  now?: () => string;
};

export class StudyImportAccountChangedError extends Error {
  constructor() {
    super("The authenticated account changed during Guest study data import.");
    this.name = "StudyImportAccountChangedError";
  }
}

export function retainUnimportedSessions(
  guestSessions: readonly FocusSessionRecord[],
  importedIds: ReadonlySet<string>,
): FocusSessionRecord[] {
  return guestSessions.filter((session) => !importedIds.has(session.sessionId));
}

function assertCurrent(dependencies: StudyImportDependencies): void {
  if (!dependencies.isTargetCurrent()) throw new StudyImportAccountChangedError();
}

export function createStudyImportTransaction(
  targetOwnerHash: string,
  timeZone: string,
  sessions: readonly FocusSessionRecord[],
  now = new Date().toISOString(),
): StudyImportTransaction {
  return {
    version: 1,
    targetOwnerHash,
    timeZone,
    createdAt: now,
    updatedAt: now,
    nextSessionIndex: 0,
    sessions: sessions.map((session) => ({ ...session })),
  };
}

export async function executeStudyImport(
  transaction: StudyImportTransaction,
  dependencies: StudyImportDependencies,
): Promise<StudyProgressData> {
  if (transaction.targetOwnerHash !== dependencies.targetOwnerHash) {
    throw new StudyImportAccountChangedError();
  }
  const now = dependencies.now ?? (() => new Date().toISOString());
  assertCurrent(dependencies);

  for (let index = transaction.nextSessionIndex; index < transaction.sessions.length; index += STUDY_IMPORT_CHUNK_SIZE) {
    assertCurrent(dependencies);
    const chunk = transaction.sessions.slice(index, index + STUDY_IMPORT_CHUNK_SIZE);
    const receipt = await dependencies.upload(chunk);
    assertCurrent(dependencies);
    const expectedIds = chunk.map((session) => session.sessionId);
    if (receipt.verifiedSessionIds.length !== expectedIds.length
      || expectedIds.some((sessionId) => !receipt.verifiedSessionIds.includes(sessionId))) {
      throw new Error("Stored study sessions could not be verified.");
    }
    transaction.nextSessionIndex = index + chunk.length;
    transaction.updatedAt = now();
    dependencies.persist(transaction);
  }

  assertCurrent(dependencies);
  const progress = await dependencies.verify();
  assertCurrent(dependencies);
  return progress;
}

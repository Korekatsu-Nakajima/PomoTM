import type { GameDataSnapshot } from "./gameData.ts";

export type GameDataBackup = {
  version: 1;
  createdAt: string;
  data: GameDataSnapshot;
};

export type GameBackupStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export const GAME_DATA_BACKUP_PREFIX = "pomotm:game-data-guest-backup:v1:";

function backupKey(ownerHash: string): string {
  return `${GAME_DATA_BACKUP_PREFIX}${ownerHash}`;
}

export function readGameDataBackup(
  storage: GameBackupStorage,
  ownerHash: string,
  isValid: (value: unknown) => value is GameDataSnapshot,
): GameDataBackup | null {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(backupKey(ownerHash)) ?? "null");
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Partial<GameDataBackup>;
    if (value.version !== 1 || typeof value.createdAt !== "string" || !isValid(value.data)) return null;
    return { version: 1, createdAt: value.createdAt, data: value.data };
  } catch {
    return null;
  }
}

export function preserveGuestGameData(
  storage: GameBackupStorage,
  ownerHash: string,
  data: GameDataSnapshot,
  isValid: (value: unknown) => value is GameDataSnapshot,
  now = new Date().toISOString(),
): GameDataBackup {
  const backup: GameDataBackup = { version: 1, createdAt: now, data };
  storage.setItem(backupKey(ownerHash), JSON.stringify(backup));
  const verified = readGameDataBackup(storage, ownerHash, isValid);
  if (!verified || JSON.stringify(verified.data) !== JSON.stringify(data)) {
    throw new Error("Guest game data backup could not be verified.");
  }
  return verified;
}

export function removeGameDataBackup(storage: GameBackupStorage, ownerHash: string): void {
  storage.removeItem(backupKey(ownerHash));
}

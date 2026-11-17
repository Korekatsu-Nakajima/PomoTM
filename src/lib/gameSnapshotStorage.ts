export const ACTIVE_GAME_SNAPSHOT_STORAGE_KEY = "pomotm:game-data-active-snapshot:v1";

export type CommittedGameSnapshot<T> = {
  version: 1;
  generation: string;
  ownerHash: string | null;
  data: T;
};

export type GameSnapshotStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function validOwnerHash(value: unknown): value is string | null {
  return value === null || (typeof value === "string" && /^[a-f0-9]{64}$/.test(value));
}

export function readCommittedGameSnapshot<T>(
  storage: GameSnapshotStorage,
  isValidData: (value: unknown) => value is T,
): CommittedGameSnapshot<T> | null {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(ACTIVE_GAME_SNAPSHOT_STORAGE_KEY) ?? "null");
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Partial<CommittedGameSnapshot<T>>;
    if (value.version !== 1
      || typeof value.generation !== "string"
      || value.generation.length < 1
      || !validOwnerHash(value.ownerHash)
      || !isValidData(value.data)) return null;
    return value as CommittedGameSnapshot<T>;
  } catch {
    return null;
  }
}

export function readCommittedGameSnapshotForOwner<T>(
  storage: GameSnapshotStorage,
  ownerHash: string | null,
  isValidData: (value: unknown) => value is T,
): CommittedGameSnapshot<T> | null {
  const committed = readCommittedGameSnapshot(storage, isValidData);
  return committed?.ownerHash === ownerHash ? committed : null;
}

function generationId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
}

export function commitGameSnapshot<T>(
  storage: GameSnapshotStorage,
  ownerHash: string | null,
  data: T,
  isValidData: (value: unknown) => value is T,
  generation = generationId(),
): CommittedGameSnapshot<T> {
  if (!validOwnerHash(ownerHash) || !isValidData(data)) throw new Error("Game snapshot is invalid.");
  const committed: CommittedGameSnapshot<T> = { version: 1, generation, ownerHash, data };
  const serialized = JSON.stringify(committed);
  storage.setItem(ACTIVE_GAME_SNAPSHOT_STORAGE_KEY, serialized);
  const verified = readCommittedGameSnapshot(storage, isValidData);
  if (!verified || JSON.stringify(verified) !== serialized) {
    throw new Error("Committed game snapshot could not be verified.");
  }
  return verified;
}

export function removeCommittedGameSnapshot(storage: GameSnapshotStorage): void {
  storage.removeItem(ACTIVE_GAME_SNAPSHOT_STORAGE_KEY);
}

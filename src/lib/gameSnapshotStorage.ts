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

export type GameSnapshotInspection<T> =
  | { status: "missing" }
  | { status: "unsupported-version" }
  | { status: "invalid-envelope" }
  | { status: "invalid-data" }
  | { status: "owner-mismatch"; snapshot: CommittedGameSnapshot<T> }
  | { status: "valid"; snapshot: CommittedGameSnapshot<T> };

export function inspectCommittedGameSnapshot<T>(
  storage: GameSnapshotStorage,
  isValidData: (value: unknown) => value is T,
  expectedOwnerHash?: string | null,
): GameSnapshotInspection<T> {
  let raw: string | null;
  try {
    raw = storage.getItem(ACTIVE_GAME_SNAPSHOT_STORAGE_KEY);
  } catch {
    return { status: "invalid-envelope" };
  }
  if (raw === null) return { status: "missing" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: "invalid-envelope" };
  }
  if (!parsed || typeof parsed !== "object") return { status: "invalid-envelope" };
  const value = parsed as Partial<CommittedGameSnapshot<T>>;
  if (value.version !== 1) return { status: "unsupported-version" };
  if (typeof value.generation !== "string"
    || value.generation.length < 1
    || !validOwnerHash(value.ownerHash)) return { status: "invalid-envelope" };
  if (!isValidData(value.data)) return { status: "invalid-data" };
  const snapshot = value as CommittedGameSnapshot<T>;
  if (expectedOwnerHash !== undefined && snapshot.ownerHash !== expectedOwnerHash) {
    return { status: "owner-mismatch", snapshot };
  }
  return { status: "valid", snapshot };
}

export function readCommittedGameSnapshot<T>(
  storage: GameSnapshotStorage,
  isValidData: (value: unknown) => value is T,
): CommittedGameSnapshot<T> | null {
  const inspection = inspectCommittedGameSnapshot(storage, isValidData);
  return inspection.status === "valid" ? inspection.snapshot : null;
}

export function readCommittedGameSnapshotForOwner<T>(
  storage: GameSnapshotStorage,
  ownerHash: string | null,
  isValidData: (value: unknown) => value is T,
): CommittedGameSnapshot<T> | null {
  const inspection = inspectCommittedGameSnapshot(storage, isValidData, ownerHash);
  return inspection.status === "valid" ? inspection.snapshot : null;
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

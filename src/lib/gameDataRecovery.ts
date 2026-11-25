import { isSafeAltitude } from "./altitudeSafety.ts";
import {
  gameDataSnapshotsEqual,
  isSafeGameDataSnapshot,
  type GameDataSnapshot,
} from "./gameDataSnapshot.ts";

export type AltitudeRecoverySource = "server" | "account-cache" | "canonical" | "backup" | "legacy";

export type AltitudeRecoveryCandidate = {
  source: AltitudeRecoverySource;
  ownerHash: string | null;
  altitude: number;
  revision: number | null;
};

const SOURCE_PRIORITY: Record<AltitudeRecoverySource, number> = {
  server: 5,
  "account-cache": 4,
  canonical: 3,
  backup: 2,
  legacy: 1,
};

export function selectAltitudeRecoveryCandidate(
  candidates: readonly AltitudeRecoveryCandidate[],
  expectedOwnerHash: string | null,
): AltitudeRecoveryCandidate | null {
  return candidates
    .filter((candidate) => (
      candidate.ownerHash === expectedOwnerHash
      && isSafeAltitude(candidate.altitude)
      && (candidate.revision === null || (Number.isSafeInteger(candidate.revision) && candidate.revision > 0))
    ))
    .sort((left, right) => {
      const revisionDifference = (right.revision ?? -1) - (left.revision ?? -1);
      if (revisionDifference !== 0) return revisionDifference;
      return SOURCE_PRIORITY[right.source] - SOURCE_PRIORITY[left.source];
    })[0] ?? null;
}

export function replaceSnapshotAltitude(
  snapshot: GameDataSnapshot,
  altitude: number,
): GameDataSnapshot {
  if (!isSafeAltitude(altitude)) throw new Error("Recovery altitude is invalid.");
  const repaired = { ...snapshot, maxAltitude: altitude };
  if (!isSafeGameDataSnapshot(repaired)) throw new Error("Recovered game snapshot is invalid.");
  return repaired;
}

export function onlyAltitudeChanged(
  before: GameDataSnapshot,
  after: GameDataSnapshot,
): boolean {
  return gameDataSnapshotsEqual(
    { ...before, maxAltitude: after.maxAltitude },
    after,
  );
}

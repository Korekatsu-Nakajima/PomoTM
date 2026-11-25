import test from "node:test";
import assert from "node:assert/strict";
import {
  altitudeFromSurfaceY,
  isSafeAltitudeBodyGeometry,
} from "../src/lib/altitudeSafety.ts";
import {
  inspectGameDataSnapshot,
  isGameDataSnapshot,
  isSafeGameDataSnapshot,
} from "../src/lib/gameDataSnapshot.ts";
import {
  onlyAltitudeChanged,
  replaceSnapshotAltitude,
  selectAltitudeRecoveryCandidate,
} from "../src/lib/gameDataRecovery.ts";

const snapshot = {
  version: 1,
  counts: { normal: 12, gold: 3 },
  goldenTomatoes: 7,
  activeBuffs: { doubleDrop: true, balloonBoost: false, goldBoost: true },
  buffRemaining: { doubleDrop: 120, balloonBoost: 0, goldBoost: 90 },
  itemCounts: { doubleDrop: 2, balloonBoost: 4, goldBoost: 6 },
  unlockedItems: { ufo: true, bird: true, balloon: false, octopus: true },
  maxAltitude: 2_345,
  totalGoldTomatoes: 19,
};

test("altitude geometry excludes non-finite, inverted, and extreme finite bodies", () => {
  const body = {
    position: { x: 50, y: 50 },
    bounds: { min: { x: 25, y: 25 }, max: { x: 75, y: 75 } },
  };
  assert.equal(isSafeAltitudeBodyGeometry(body, 1_000), true);
  assert.equal(isSafeAltitudeBodyGeometry({ ...body, position: { x: 50, y: Number.NaN } }, 1_000), false);
  assert.equal(isSafeAltitudeBodyGeometry({ ...body, bounds: { min: { x: 25, y: 75 }, max: { x: 75, y: 25 } } }, 1_000), false);
  assert.equal(isSafeAltitudeBodyGeometry({ ...body, bounds: { min: { x: 25, y: -3_000_000 }, max: { x: 75, y: 75 } } }, 1_000), false);
  assert.equal(altitudeFromSurfaceY(1_000, -3_000_000), null);
});

test("snapshot structure and altitude safety are classified separately", () => {
  const anomalous = { ...snapshot, maxAltitude: 1_700_000_000 };
  assert.equal(isGameDataSnapshot(anomalous), true);
  assert.equal(isSafeGameDataSnapshot(anomalous), false);
  assert.equal(inspectGameDataSnapshot(anomalous), "altitude-anomaly");
  assert.equal(inspectGameDataSnapshot({ ...snapshot, counts: null }), "invalid");
});

test("recovery uses only same-owner valid candidates and keeps every non-altitude field", () => {
  const owner = "a".repeat(64);
  const candidate = selectAltitudeRecoveryCandidate([
    { source: "server", ownerHash: "b".repeat(64), altitude: 9_000, revision: 9 },
    { source: "backup", ownerHash: owner, altitude: 1_500, revision: null },
    { source: "account-cache", ownerHash: owner, altitude: 2_500, revision: 4 },
    { source: "server", ownerHash: owner, altitude: 1_700_000_000, revision: 5 },
  ], owner);
  assert.deepEqual(candidate, {
    source: "account-cache",
    ownerHash: owner,
    altitude: 2_500,
    revision: 4,
  });

  const anomalous = { ...snapshot, maxAltitude: 1_700_000_000 };
  const repaired = replaceSnapshotAltitude(anomalous, candidate.altitude);
  assert.equal(onlyAltitudeChanged(anomalous, repaired), true);
  assert.deepEqual(repaired.counts, anomalous.counts);
  assert.equal(repaired.goldenTomatoes, anomalous.goldenTomatoes);
  assert.deepEqual(repaired.itemCounts, anomalous.itemCounts);
  assert.deepEqual(repaired.activeBuffs, anomalous.activeBuffs);
  assert.deepEqual(repaired.unlockedItems, anomalous.unlockedItems);
});

test("zero is offered only through explicit recovery when no safe same-owner candidate exists", () => {
  assert.equal(selectAltitudeRecoveryCandidate([], null), null);
  const repaired = replaceSnapshotAltitude({ ...snapshot, maxAltitude: 1_700_000_000 }, 0);
  assert.equal(repaired.maxAltitude, 0);
  assert.equal(onlyAltitudeChanged({ ...snapshot, maxAltitude: 1_700_000_000 }, repaired), true);
});

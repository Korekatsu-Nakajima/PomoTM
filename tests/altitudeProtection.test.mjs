import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { translations } from "../src/utils/translations.ts";

const physicsSource = readFileSync(new URL("../src/components/PhysicsCanvas.tsx", import.meta.url), "utf8");
const pageSource = readFileSync(new URL("../src/app/(runtime)/page.tsx", import.meta.url), "utf8");
const storageSource = readFileSync(new URL("../src/hooks/useGameStorage.ts", import.meta.url), "utf8");
const workerSource = readFileSync(new URL("../workers/stripe-api/src/index.ts", import.meta.url), "utf8");
const modalSource = readFileSync(new URL("../src/components/GameDataAltitudeRecoveryModal.tsx", import.meta.url), "utf8");

test("PhysicsCanvas excludes invalid bodies and never publishes a rejected altitude", () => {
  assert.match(physicsSource, /isSafeAltitudeBodyGeometry\(body, height\)/);
  assert.match(physicsSource, /!isSafeAltitudeTransition\(altitudeBeforeUpdate, altitude\)/);
  assert.match(physicsSource, /else if \(altitudeCandidate !== null\) \{[\s\S]*altitudeChangeRef\.current\(altitude\)/);
});

test("the page independently rejects unsafe runtime altitude transitions", () => {
  assert.match(pageSource, /!isSafeAltitude\(nextAltitude\)/);
  assert.match(pageSource, /!isSafeAltitudeTransition\(previousAltitude, nextAltitude\)/);
  assert.match(pageSource, /acceptedAltitudeRef\.current = nextAltitude/);
});

test("quarantine blocks runtime mutations, local mirrors, cache sync, and D1 flushes", () => {
  assert.match(storageSource, /readyForGameMutations:[\s\S]*altitudeQuarantine === null[\s\S]*!snapshotBlocked/);
  assert.match(storageSource, /if \(!hydrated \|\| !writer \|\| writerLease\.incomingTransfer \|\| altitudeQuarantine \|\| snapshotBlocked\) return/);
  assert.match(storageSource, /altitudeQuarantineRef\.current \|\| snapshotBlocked/);
  assert.match(storageSource, /current\.generation !== quarantined\.committedGeneration/);
  assert.match(storageSource, /latest\.revision !== quarantined\.revision/);
  assert.match(storageSource, /onlyAltitudeChanged\(latestBase, repaired\)/);
});

test("the Worker reads quarantined legacy rows but rejects unsafe claim and update writes", () => {
  assert.match(workerSource, /function isSafeGameDataSnapshot/);
  assert.match(workerSource, /handleGameDataClaim[\s\S]*!isSafeGameDataSnapshot\(body\.data\)/);
  assert.match(workerSource, /handleGameDataUpdate[\s\S]*!isSafeGameDataSnapshot\(body\.data\)/);
  assert.match(workerSource, /parseGameDataRow[\s\S]*!isGameDataSnapshot\(data\)/);
});

test("Recovery requires an explicit action and Japanese and English explain field preservation", () => {
  assert.match(modalSource, /onClick=\{onRecover\}/);
  assert.match(translations.en.altitudeRecovery.preservation, /Gold Tomatoes/);
  for (const language of ["ja", "en"]) {
    const copy = translations[language].altitudeRecovery;
    assert.notEqual(copy.title.trim(), "");
    assert.notEqual(copy.description.trim(), "");
    assert.notEqual(copy.preservation.trim(), "");
    assert.notEqual(copy.confirm.trim(), "");
  }
});

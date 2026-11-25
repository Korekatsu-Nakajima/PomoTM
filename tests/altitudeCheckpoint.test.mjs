import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ALTITUDE_CHECKPOINT_INTERVAL_METERS,
  getAltitudeCheckpointProgress,
} from "../src/lib/altitudeCheckpoint.ts";
import { translations } from "../src/utils/translations.ts";
import {
  MAX_SAFE_ALTITUDE_METERS,
  isSafeAltitude,
  isSafeAltitudeTransition,
} from "../src/lib/altitudeSafety.ts";

const pageSource = readFileSync(
  new URL("../src/app/(runtime)/page.tsx", import.meta.url),
  "utf8",
);

test("checkpoints advance in presentation-only 500 meter intervals", () => {
  assert.equal(ALTITUDE_CHECKPOINT_INTERVAL_METERS, 500);
  assert.deepEqual(getAltitudeCheckpointProgress(0), {
    currentAltitude: 0,
    nextCheckpoint: 500,
    progressPercentage: 0,
  });
  assert.deepEqual(getAltitudeCheckpointProgress(2_250), {
    currentAltitude: 2_250,
    nextCheckpoint: 2_500,
    progressPercentage: 90,
  });
});

test("reaching a checkpoint selects the following checkpoint", () => {
  const atCheckpoint = getAltitudeCheckpointProgress(2_500);
  assert.equal(atCheckpoint.nextCheckpoint, 3_000);
  assert.equal(atCheckpoint.progressPercentage, (2_500 / 3_000) * 100);

  assert.equal(getAltitudeCheckpointProgress(2_499).nextCheckpoint, 2_500);
  assert.equal(getAltitudeCheckpointProgress(2_501).nextCheckpoint, 3_000);
});

test("invalid altitude values fail safely and progress stays within zero to one hundred", () => {
  for (const altitude of [Number.NaN, Number.POSITIVE_INFINITY, -1, 10_000_000]) {
    const result = getAltitudeCheckpointProgress(altitude);
    assert.equal(result.currentAltitude, 0);
    assert.equal(result.nextCheckpoint, 500);
    assert.equal(result.progressPercentage, 0);
  }

  for (const altitude of [0, 499, 500, 2_250, MAX_SAFE_ALTITUDE_METERS]) {
    const result = getAltitudeCheckpointProgress(altitude);
    assert.ok(result.progressPercentage >= 0);
    assert.ok(result.progressPercentage <= 100);
  }
});

test("shared altitude safety rejects corrupt values and implausible single updates", () => {
  assert.equal(isSafeAltitude(0), true);
  assert.equal(isSafeAltitude(2_250), true);
  assert.equal(isSafeAltitude(-1), false);
  assert.equal(isSafeAltitude(Number.NaN), false);
  assert.equal(isSafeAltitude(Number.POSITIVE_INFINITY), false);
  assert.equal(isSafeAltitude(10_000_000), false);
  assert.equal(isSafeAltitudeTransition(2_250, 2_500), true);
  assert.equal(isSafeAltitudeTransition(2_250, 12_250), false);
});

test("the timer page places the checkpoint beside the existing top status without a duplicate bottom badge", () => {
  assert.match(pageSource, /absolute inset-x-3 top-\[4\.6rem\]/);
  assert.match(pageSource, /role="progressbar"/);
  assert.match(pageSource, /aria-valuemin=\{0\}/);
  assert.match(pageSource, /aria-valuemax=\{100\}/);
  assert.doesNotMatch(pageSource, /absolute bottom-3 right-3/);
});

test("checkpoint copy is complete in Japanese and English", () => {
  for (const language of ["ja", "en"]) {
    assert.notEqual(translations[language].header.nextCheckpoint.trim(), "");
    assert.notEqual(translations[language].header.checkpointProgress.trim(), "");
  }
});

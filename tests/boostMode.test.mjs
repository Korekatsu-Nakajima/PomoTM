import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { canUseBoostMode } from "../src/lib/boostMode.ts";
import { CONFIG } from "../src/lib/config.ts";
import {
  replaceHighVolumeSupplyInterval,
  shouldUseHighVolumeTomatoSupply,
} from "../src/lib/tomatoSupply.ts";

const physicsCanvasSource = readFileSync(
  new URL("../src/components/PhysicsCanvas.tsx", import.meta.url),
  "utf8",
);

test("Boost access fails closed for Guest, Free, unresolved, and failed Premium states", () => {
  assert.equal(canUseBoostMode(false, true), false);
  assert.equal(canUseBoostMode(false, false), false);
  assert.equal(canUseBoostMode(true, false), false);
  assert.equal(canUseBoostMode(true, true), true);
});

test("Debug and authorized Boost select the same high-volume tomato supply", () => {
  assert.equal(shouldUseHighVolumeTomatoSupply(true, true, false), true);
  assert.equal(shouldUseHighVolumeTomatoSupply(true, false, false), false);
  assert.equal(shouldUseHighVolumeTomatoSupply(false, true, false), false);
  assert.equal(shouldUseHighVolumeTomatoSupply(false, false, true), true);
  assert.equal(shouldUseHighVolumeTomatoSupply(true, true, true), true);
});

test("Boost cannot enable high-volume supply without Premium and ready game data", () => {
  const freeSelection = canUseBoostMode(false, true) && true;
  const unresolvedSelection = canUseBoostMode(true, false) && true;
  const premiumSelection = canUseBoostMode(true, true) && true;

  assert.equal(shouldUseHighVolumeTomatoSupply(false, false, freeSelection), false);
  assert.equal(shouldUseHighVolumeTomatoSupply(false, false, unresolvedSelection), false);
  assert.equal(shouldUseHighVolumeTomatoSupply(false, false, premiumSelection), true);
  assert.equal(shouldUseHighVolumeTomatoSupply(false, false, false), false);
});

test("Boost reuses the existing Debug supply interval", () => {
  assert.equal(CONFIG.debugDropInterval, 1_000);
});

test("Boost supply remains independent from the existing UFO canvas paths", () => {
  assert.doesNotMatch(physicsCanvasSource, /\bboostMode(?:Ref)?\b/);
  assert.doesNotMatch(physicsCanvasSource, /BOOST_CARRIER_POLICY|boostCarrierEvents/);
  assert.match(
    physicsCanvasSource,
    /const isUfoDebugActive = \(\) => isDebugModeRef\.current && debugUfoModeRef\.current/,
  );
  assert.match(physicsCanvasSource, /while \(ufoEvents\.length < 5\)/);
});

test("Repeated mode changes replace the high-volume supply interval instead of duplicating it", () => {
  let nextHandle = 1;
  let maximumActive = 0;
  const active = new Map();
  const scheduler = {
    set(callback, intervalMs) {
      const handle = nextHandle++;
      active.set(handle, { callback, intervalMs });
      maximumActive = Math.max(maximumActive, active.size);
      return handle;
    },
    clear(handle) {
      active.delete(handle);
    },
  };
  let supplies = 0;
  let interval = null;

  interval = replaceHighVolumeSupplyInterval(
    interval,
    true,
    () => { supplies += 1; },
    scheduler,
    CONFIG.debugDropInterval,
  );
  interval = replaceHighVolumeSupplyInterval(
    interval,
    true,
    () => { supplies += 1; },
    scheduler,
    CONFIG.debugDropInterval,
  );
  assert.equal(active.size, 1);
  assert.equal(maximumActive, 1);
  assert.equal(active.get(interval).intervalMs, CONFIG.debugDropInterval);

  active.get(interval).callback();
  assert.equal(supplies, 1);

  interval = replaceHighVolumeSupplyInterval(
    interval,
    false,
    () => { supplies += 1; },
    scheduler,
    CONFIG.debugDropInterval,
  );
  assert.equal(interval, null);
  assert.equal(active.size, 0);
});

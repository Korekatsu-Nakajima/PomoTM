import test from "node:test";
import assert from "node:assert/strict";
import {
  BOOST_CARRIER_POLICY,
  canUseBoostMode,
  shouldShowBoostCarriers,
} from "../src/lib/boostMode.ts";

test("Boost access fails closed for Guest, Free, unresolved, and failed Premium states", () => {
  assert.equal(canUseBoostMode(false, true), false);
  assert.equal(canUseBoostMode(false, false), false);
  assert.equal(canUseBoostMode(true, false), false);
  assert.equal(canUseBoostMode(true, true), true);
});

test("Boost carriers require an authorized enabled state and a running visible timer", () => {
  assert.equal(shouldShowBoostCarriers(true, true, false), true);
  assert.equal(shouldShowBoostCarriers(false, true, false), false);
  assert.equal(shouldShowBoostCarriers(true, false, false), false);
  assert.equal(shouldShowBoostCarriers(true, true, true), false);
});

test("Boost policy is bounded and never generates reward-bearing tomatoes", () => {
  assert.equal(BOOST_CARRIER_POLICY.maxConcurrentCarriers, 3);
  assert.equal(BOOST_CARRIER_POLICY.dropsTomatoes, false);
  assert.ok(BOOST_CARRIER_POLICY.hoverDurationMinMs > 0);
  assert.ok(
    BOOST_CARRIER_POLICY.hoverDurationMaxMs
      >= BOOST_CARRIER_POLICY.hoverDurationMinMs,
  );
});

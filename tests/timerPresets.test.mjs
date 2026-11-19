import test from "node:test";
import assert from "node:assert/strict";
import {
  TIMER_PRESETS,
  canApplyTimerPresetNow,
  canUseTimerPreset,
  getTimerPreset,
  qualifiesForStudyProgressDuration,
} from "../src/lib/timerPresets.ts";

test("timer presets expose the approved Classic, Deep Focus, and Long Study durations", () => {
  assert.deepEqual(TIMER_PRESETS.map(({ id, durations, premium }) => ({ id, durations, premium })), [
    { id: "classic", durations: { focus: 1500, break: 300 }, premium: false },
    { id: "deepFocus", durations: { focus: 3000, break: 600 }, premium: true },
    { id: "longStudy", durations: { focus: 5400, break: 900 }, premium: true },
  ]);
});

test("Premium presets fail closed for non-Premium users", () => {
  assert.equal(canUseTimerPreset(getTimerPreset("classic"), false), true);
  assert.equal(canUseTimerPreset(getTimerPreset("deepFocus"), false), false);
  assert.equal(canUseTimerPreset(getTimerPreset("longStudy"), false), false);
  assert.equal(canUseTimerPreset(getTimerPreset("deepFocus"), true), true);
});

test("preset changes are allowed only while paused in Focus mode", () => {
  assert.equal(canApplyTimerPresetNow(false, "focus"), true);
  assert.equal(canApplyTimerPresetNow(true, "focus"), false);
  assert.equal(canApplyTimerPresetNow(false, "break"), false);
  assert.equal(canApplyTimerPresetNow(true, "break"), false);
});

test("existing Study Progress eligibility remains limited to 25-minute Focus completions", () => {
  assert.equal(qualifiesForStudyProgressDuration(1500), true);
  assert.equal(qualifiesForStudyProgressDuration(3000), false);
  assert.equal(qualifiesForStudyProgressDuration(5400), false);
});

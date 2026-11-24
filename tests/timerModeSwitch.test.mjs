import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  getTimerModeSwitchAction,
  shouldApplyConfirmedTimerModeSwitch,
} from "../src/lib/timerModeSwitch.ts";
import { translations } from "../src/utils/translations.ts";

const pageSource = readFileSync(
  new URL("../src/app/(runtime)/page.tsx", import.meta.url),
  "utf8",
);
const dialogSource = readFileSync(
  new URL("../src/components/TimerModeSwitchDialog.tsx", import.meta.url),
  "utf8",
);

test("paused timers switch directly in both directions", () => {
  assert.equal(getTimerModeSwitchAction("Pomo", "break", false), "switch");
  assert.equal(getTimerModeSwitchAction("break", "Pomo", false), "switch");
});

test("running timers require confirmation in both directions", () => {
  assert.equal(getTimerModeSwitchAction("Pomo", "break", true), "confirm");
  assert.equal(getTimerModeSwitchAction("break", "Pomo", true), "confirm");
});

test("the current mode is always a no-op", () => {
  assert.equal(getTimerModeSwitchAction("Pomo", "Pomo", false), "none");
  assert.equal(getTimerModeSwitchAction("Pomo", "Pomo", true), "none");
  assert.equal(getTimerModeSwitchAction("break", "break", false), "none");
  assert.equal(getTimerModeSwitchAction("break", "break", true), "none");
});

test("running Boost uses the same protected Pomo-to-break boundary", () => {
  assert.equal(getTimerModeSwitchAction("Pomo", "break", true), "confirm");
});

test("confirmation becomes a no-op if the timer naturally reaches the requested mode", () => {
  assert.equal(shouldApplyConfirmedTimerModeSwitch("Pomo", "break"), true);
  assert.equal(shouldApplyConfirmedTimerModeSwitch("break", "break"), false);
});

test("the page guards duplicate requests and only applies a pending confirmed mode", () => {
  assert.match(pageSource, /if \(pendingTimerModeRef\.current !== null\) return;/);
  assert.match(pageSource, /pendingTimerModeRef\.current = null;\s*setPendingTimerMode\(null\);/);
  assert.match(pageSource, /shouldApplyConfirmedTimerModeSwitch\(timerMode, requestedMode\)/);
});

test("cancel only dismisses the pending request without timer, Boost, or reward side effects", () => {
  const cancelHandler = pageSource.match(
    /const cancelTimerModeSwitch = useCallback\(\(\) => \{([\s\S]*?)\n  \}, \[\]\);/,
  );
  assert.ok(cancelHandler);
  assert.match(cancelHandler[1], /pendingTimerModeRef\.current = null/);
  assert.match(cancelHandler[1], /setPendingTimerMode\(null\)/);
  assert.doesNotMatch(cancelHandler[1], /applyTimerMode|clearBonusBreakState|setBoostModeEnabled|timer\.(?:pause|reset|start)/);
});

test("confirm clears the request before applying the existing switch exactly once", () => {
  const confirmHandler = pageSource.match(
    /const confirmTimerModeSwitch = useCallback\(\(\) => \{([\s\S]*?)\n  \}, \[applyTimerMode, clearBonusBreakState, timerMode\]\);/,
  );
  assert.ok(confirmHandler);
  assert.match(confirmHandler[1], /pendingTimerModeRef\.current = null;\s*setPendingTimerMode\(null\);/);
  assert.equal(confirmHandler[1].match(/clearBonusBreakState\(\)/g)?.length, 1);
  assert.equal(confirmHandler[1].match(/applyTimerMode\(requestedMode\)/g)?.length, 1);
});

test("the confirmation copy is complete in Japanese and English", () => {
  for (const language of ["ja", "en"]) {
    for (const key of [
      "modeSwitchTitle",
      "modeSwitchDescription",
      "modeSwitchCancel",
      "modeSwitchConfirm",
    ]) {
      assert.equal(typeof translations[language].timer[key], "string");
      assert.notEqual(translations[language].timer[key].trim(), "");
    }
  }
});

test("the dialog is modal, keyboard-dismissible, and traps its two actions", () => {
  assert.match(dialogSource, /role="dialog"/);
  assert.match(dialogSource, /aria-modal="true"/);
  assert.match(dialogSource, /event\.key === "Escape"/);
  assert.match(dialogSource, /event\.key !== "Tab"/);
  assert.match(dialogSource, /cancelButtonRef\.current\?\.focus\(\)/);
});

test("the dialog remains contained on mobile and separates actions on wider screens", () => {
  assert.match(dialogSource, /inset-0[^\"]*p-4/);
  assert.match(dialogSource, /w-full max-w-md/);
  assert.match(dialogSource, /sm:grid-cols-2/);
});

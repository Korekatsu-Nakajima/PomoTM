import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  isGameControlMessage,
  isGameControlTransferPayload,
  isTimerControlState,
  shouldYieldToReservedTransfer,
} from "../src/lib/tabControlTransfer.ts";

const validTimer = {
  version: 1,
  mode: "Pomo",
  remaining: 1_200,
  running: true,
  durations: { Pomo: 1_500, break: 300 },
  autoLoopEnabled: true,
  PomoSessionStarted: true,
  PomoSessionEligible: true,
};

const validPayload = {
  version: 1,
  ownerHash: "owner-a",
  timer: validTimer,
  boostModeEnabled: true,
};

test("timer handoff accepts the complete running timer state", () => {
  assert.equal(isTimerControlState(validTimer), true);
  assert.equal(isGameControlTransferPayload(validPayload), true);
});

test("timer handoff rejects invalid or out-of-range timer data", () => {
  assert.equal(isTimerControlState({ ...validTimer, remaining: 1_501 }), false);
  assert.equal(isTimerControlState({ ...validTimer, remaining: Number.NaN }), false);
  assert.equal(isTimerControlState({ ...validTimer, durations: { Pomo: 0, break: 300 } }), false);
});

test("handoff messages reject malformed payloads", () => {
  assert.equal(isGameControlMessage({
    type: "handoff",
    requestId: "request-a",
    requesterTabId: "tab-b",
    payload: validPayload,
  }), true);
  assert.equal(isGameControlMessage({
    type: "handoff",
    requestId: "request-a",
    requesterTabId: "tab-b",
    payload: { ...validPayload, ownerHash: 42 },
  }), false);
});

test("only non-target tabs yield to a live transfer reservation", () => {
  const reservation = { requesterTabId: "tab-b", expiresAt: 2_000 };
  assert.equal(shouldYieldToReservedTransfer(reservation, "tab-a", 1_000), true);
  assert.equal(shouldYieldToReservedTransfer(reservation, "tab-b", 1_000), false);
  assert.equal(shouldYieldToReservedTransfer(reservation, "tab-a", 2_000), false);
});

test("writer save and quarantine gates precede voluntary lock release", async () => {
  const source = await readFile(new URL("../src/hooks/useGameStorage.ts", import.meta.url), "utf8");
  const transferStart = source.indexOf("const completeIncomingControlTransfer");
  const transferEnd = source.indexOf("useEffect(() => {\n    if (!hydrated", transferStart);
  const transfer = source.slice(transferStart, transferEnd);
  assert.match(transfer, /altitudeQuarantineRef\.current/);
  assert.match(transfer, /currentSnapshotRef\.current = snapshot/);
  assert.match(transfer, /writeLocalGameData\(snapshot, ownerHash\)/);
  assert.match(transfer, /await flushAccountData\(\)/);
  assert.ok(transfer.indexOf("writeLocalGameData") < transfer.indexOf("releaseIncomingTransfer"));
  assert.ok(transfer.indexOf("await flushAccountData") < transfer.indexOf("releaseIncomingTransfer"));
});

test("handoff posts the validated payload before releasing the Web Lock", async () => {
  const source = await readFile(new URL("../src/hooks/useGameWriterLease.ts", import.meta.url), "utf8");
  const releaseStart = source.indexOf("const releaseIncomingTransfer");
  const releaseEnd = source.indexOf("return {", releaseStart);
  const release = source.slice(releaseStart, releaseEnd);
  assert.ok(release.indexOf('type: "handoff"') < release.indexOf("releaseRef.current()"));
  assert.match(source, /shouldYieldToReservedTransfer/);
  assert.match(source, /if \(incomingRef\.current\) \{[\s\S]*reason: "busy"/);
  assert.match(source, /incomingTimeoutRef\.current = setTimeout\([\s\S]*reason: "timeout"/);
});

test("timer transfer preserves session eligibility and can abandon stale resume", async () => {
  const source = await readFile(new URL("../src/hooks/useTimer.ts", import.meta.url), "utf8");
  assert.match(source, /PomoSessionStarted: PomoSessionStartedRef\.current/);
  assert.match(source, /PomoSessionEligible: PomoSessionEligibleRef\.current/);
  assert.match(source, /const abandonTransferredControl/);
  assert.match(source, /resumeAfterSuspensionRef\.current = false/);
});

test("incoming transfer freezes mutations and is rejected during quarantine", async () => {
  const source = await readFile(new URL("../src/hooks/useGameStorage.ts", import.meta.url), "utf8");
  assert.match(source, /readyForGameMutations[\s\S]*writerLease\.incomingTransfer === null/);
  assert.match(source, /completeIncomingControlTransfer[\s\S]*altitudeQuarantineRef\.current/);
  assert.match(source, /normalizeSnapshot\([\s\S]*writeLocalGameData\(snapshot, ownerHash\)/);
});

test("waiting-tab confirmation keeps cancel separate from the transfer request", async () => {
  const source = await readFile(new URL("../src/components/MultiTabControlDialog.tsx", import.meta.url), "utf8");
  assert.match(source, /onClick=\{\(\) => setOpen\(false\)\}/);
  assert.match(source, /onRequest\(\);[\s\S]*setOpen\(false\)/);
  assert.match(source, /aria-modal="true"/);
});

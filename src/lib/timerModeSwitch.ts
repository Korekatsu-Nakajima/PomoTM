import type { TimerMode } from "@/lib/config";

export type TimerModeSwitchAction = "none" | "switch" | "confirm";

export function getTimerModeSwitchAction(
  currentMode: TimerMode,
  requestedMode: TimerMode,
  running: boolean,
): TimerModeSwitchAction {
  if (currentMode === requestedMode) return "none";
  return running ? "confirm" : "switch";
}

export function shouldApplyConfirmedTimerModeSwitch(
  currentMode: TimerMode,
  requestedMode: TimerMode,
): boolean {
  return currentMode !== requestedMode;
}

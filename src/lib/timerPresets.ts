import type { TimerMode } from "@/lib/config";

export type TimerPresetId = "classic" | "deepFocus" | "longStudy";

export type TimerDurations = {
  focus: number;
  break: number;
};

export type TimerPreset = {
  id: TimerPresetId;
  durations: TimerDurations;
  premium: boolean;
};

export const TIMER_PRESETS: readonly TimerPreset[] = [
  { id: "classic", durations: { focus: 25 * 60, break: 5 * 60 }, premium: false },
  { id: "deepFocus", durations: { focus: 50 * 60, break: 10 * 60 }, premium: true },
  { id: "longStudy", durations: { focus: 90 * 60, break: 15 * 60 }, premium: true },
] as const;

export function getTimerPreset(id: TimerPresetId): TimerPreset {
  const preset = TIMER_PRESETS.find((candidate) => candidate.id === id);
  if (!preset) throw new RangeError("Unknown timer preset.");
  return preset;
}

export function canUseTimerPreset(preset: TimerPreset, isPremium: boolean): boolean {
  return !preset.premium || isPremium;
}

export function canApplyTimerPresetNow(running: boolean, mode: TimerMode): boolean {
  return !running && mode === "focus";
}

export function qualifiesForStudyProgressDuration(focusSeconds: number): boolean {
  return focusSeconds === 25 * 60;
}

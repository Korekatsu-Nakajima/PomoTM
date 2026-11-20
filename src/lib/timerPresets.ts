import type { TimerMode } from "@/lib/config";

export type TimerPresetId = "classic" | "deepPomo" | "longStudy";

export type TimerDurations = {
  Pomo: number;
  break: number;
};

export type TimerPreset = {
  id: TimerPresetId;
  durations: TimerDurations;
  premium: boolean;
};

export const TIMER_PRESETS: readonly TimerPreset[] = [
  { id: "classic", durations: { Pomo: 25 * 60, break: 5 * 60 }, premium: false },
  { id: "deepPomo", durations: { Pomo: 50 * 60, break: 10 * 60 }, premium: true },
  { id: "longStudy", durations: { Pomo: 90 * 60, break: 15 * 60 }, premium: true },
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
  return !running && mode === "Pomo";
}

export function qualifiesForStudyProgressDuration(PomoSeconds: number): boolean {
  return PomoSeconds === 25 * 60;
}

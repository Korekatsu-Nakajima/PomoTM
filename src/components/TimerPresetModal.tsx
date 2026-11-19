"use client";

import { Check, Clock3, Gem, X } from "lucide-react";
import {
  TIMER_PRESETS,
  canApplyTimerPresetNow,
  type TimerPresetId,
} from "@/lib/timerPresets";
import type { TimerMode } from "@/lib/config";
import type { TranslationDictionary } from "@/utils/translations";

type TimerPresetModalProps = {
  isOpen: boolean;
  isPremium: boolean;
  mode: TimerMode;
  running: boolean;
  selectedPreset: TimerPresetId;
  copy: TranslationDictionary["timerPresets"];
  onClose: () => void;
  onRequestPremium: () => void;
  onSelect: (preset: TimerPresetId) => void;
};

export function TimerPresetModal({
  isOpen,
  isPremium,
  mode,
  running,
  selectedPreset,
  copy,
  onClose,
  onRequestPremium,
  onSelect,
}: TimerPresetModalProps) {
  if (!isOpen) return null;
  const canApply = canApplyTimerPresetNow(running, mode);
  const names = {
    classic: copy.classicName,
    deepFocus: copy.deepFocusName,
    longStudy: copy.longStudyName,
  };
  const descriptions = {
    classic: copy.classicDescription,
    deepFocus: copy.deepFocusDescription,
    longStudy: copy.longStudyDescription,
  };

  return (
    <div className="absolute inset-0 z-[48] grid place-items-center bg-neutral-950/70 p-4 backdrop-blur-sm" role="presentation" onMouseDown={onClose}>
      <section className="max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-3xl border border-neutral-700 bg-neutral-900 p-5 text-white shadow-2xl sm:p-6" role="dialog" aria-modal="true" aria-labelledby="timer-preset-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300"><Clock3 size={20} aria-hidden="true" /></span>
            <div>
              <h2 id="timer-preset-title" className="text-lg font-black">{copy.title}</h2>
              <p className="mt-1 text-sm leading-6 text-neutral-300">{copy.description}</p>
            </div>
          </div>
          <button type="button" className="grid size-9 shrink-0 place-items-center rounded-full text-neutral-400 transition hover:bg-neutral-800 hover:text-white" aria-label={copy.close} title={copy.close} onClick={onClose}><X size={18} aria-hidden="true" /></button>
        </header>

        <div className="mt-5 grid gap-3">
          {TIMER_PRESETS.map((preset) => {
            const selected = selectedPreset === preset.id;
            const premiumLocked = preset.premium && !isPremium;
            return (
              <button
                key={preset.id}
                type="button"
                className={`w-full rounded-2xl border p-4 text-left transition ${selected ? "border-emerald-400 bg-emerald-400/10" : "border-neutral-700 bg-neutral-950/60 hover:border-neutral-500"} disabled:cursor-default disabled:opacity-55`}
                disabled={!canApply || selected}
                aria-pressed={selected}
                onClick={() => premiumLocked ? onRequestPremium() : onSelect(preset.id)}
              >
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black">{names[preset.id]}</span>
                  <span className="flex items-center gap-2">
                    {preset.premium && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-black text-emerald-800"><Gem size={11} aria-hidden="true" />{copy.premiumOnly}</span>}
                    {selected && <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-300"><Check size={14} aria-hidden="true" />{copy.selected}</span>}
                  </span>
                </span>
                <span className="mt-2 block text-sm font-bold tabular-nums text-neutral-200">{copy.durationPattern.replace("{focus}", String(preset.durations.focus / 60)).replace("{break}", String(preset.durations.break / 60))}</span>
                <span className="mt-1 block text-sm leading-5 text-neutral-400">{descriptions[preset.id]}</span>
                {premiumLocked && <span className="mt-3 block text-xs font-black text-emerald-300">{copy.viewPremium}</span>}
              </button>
            );
          })}
        </div>

        {!canApply && <p className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">{running ? copy.pauseToChange : copy.focusModeToChange}</p>}
        <p className="mt-4 text-xs leading-5 text-neutral-400">{copy.studyProgressNotice}</p>
      </section>
    </div>
  );
}

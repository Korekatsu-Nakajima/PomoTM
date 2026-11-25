"use client";

import { AlertTriangle, RefreshCw, ShieldCheck, X } from "lucide-react";
import type { Language, TranslationDictionary } from "@/utils/translations";

type Props = {
  exists: boolean;
  isOpen: boolean;
  isBreak: boolean;
  language: Language;
  copy: TranslationDictionary["altitudeRecovery"];
  busy: boolean;
  canRecover: boolean;
  hasError: boolean;
  detectedAltitude: number | null;
  recoveryAltitude: number | null;
  hasRecoveryCandidate: boolean;
  onClose: () => void;
  onReopen: () => void;
  onRecover: () => void;
};

export function GameDataAltitudeRecoveryModal({
  exists,
  isOpen,
  isBreak,
  language,
  copy,
  busy,
  canRecover,
  hasError,
  detectedAltitude,
  recoveryAltitude,
  hasRecoveryCandidate,
  onClose,
  onReopen,
  onRecover,
}: Props) {
  if (!exists) return null;
  const formatAltitude = (value: number | null) => `${(value ?? 0).toLocaleString(language === "ja" ? "ja-JP" : "en-US")} m`;

  if (!isOpen) {
    return (
      <button
        type="button"
        className={`absolute bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full border px-4 py-2 text-xs font-black shadow-xl backdrop-blur transition sm:bottom-20 ${isBreak ? "border-rose-300 bg-rose-50/95 text-rose-900 hover:bg-rose-100" : "border-rose-400/50 bg-neutral-900/95 text-rose-200 hover:bg-neutral-800"}`}
        onClick={onReopen}
      >
        {copy.reopen}
      </button>
    );
  }

  return (
    <div className={`absolute inset-0 z-[120] grid place-items-center overflow-y-auto p-4 backdrop-blur-md ${isBreak ? "bg-neutral-200/90" : "bg-neutral-950/90"}`}>
      <section
        className={`my-auto w-full max-w-lg rounded-3xl border p-6 shadow-2xl ${isBreak ? "border-neutral-300 bg-white text-neutral-950" : "border-neutral-700 bg-neutral-900 text-white"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="altitude-recovery-title"
        aria-describedby="altitude-recovery-description"
      >
        <header className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 gap-3">
            <span className={`grid size-10 shrink-0 place-items-center rounded-full ${isBreak ? "bg-rose-100 text-rose-700" : "bg-rose-400/15 text-rose-300"}`}>
              <AlertTriangle size={20} aria-hidden="true" />
            </span>
            <div>
              <h2 id="altitude-recovery-title" className="text-lg font-black">{copy.title}</h2>
              <p id="altitude-recovery-description" className={`mt-2 text-sm leading-relaxed ${isBreak ? "text-neutral-600" : "text-neutral-300"}`}>
                {copy.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            className={`grid size-9 shrink-0 place-items-center rounded-full ring-1 ring-inset transition disabled:cursor-wait disabled:opacity-50 ${isBreak ? "bg-white text-neutral-700 ring-neutral-300 hover:bg-neutral-100" : "bg-neutral-800 text-neutral-200 ring-neutral-700 hover:bg-neutral-700"}`}
            disabled={busy}
            aria-label={copy.cancel}
            title={copy.cancel}
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <dl className={`mt-5 grid grid-cols-2 gap-3 rounded-2xl border p-4 ${isBreak ? "border-neutral-200 bg-neutral-50" : "border-neutral-700 bg-neutral-950/60"}`}>
          <div>
            <dt className={`text-xs font-bold ${isBreak ? "text-neutral-500" : "text-neutral-400"}`}>{copy.detected}</dt>
            <dd className="mt-1 break-words text-base font-black text-rose-500">{formatAltitude(detectedAltitude)}</dd>
          </div>
          <div>
            <dt className={`text-xs font-bold ${isBreak ? "text-neutral-500" : "text-neutral-400"}`}>{copy.candidate}</dt>
            <dd className="mt-1 text-base font-black text-emerald-500">{formatAltitude(recoveryAltitude)}</dd>
          </div>
        </dl>

        {!hasRecoveryCandidate && (
          <p className={`mt-3 rounded-2xl border px-4 py-3 text-sm ${isBreak ? "border-amber-200 bg-amber-50 text-amber-900" : "border-amber-400/40 bg-amber-400/10 text-amber-200"}`}>
            {copy.zeroCandidate}
          </p>
        )}
        <p className={`mt-4 flex items-start gap-2 text-sm leading-relaxed ${isBreak ? "text-neutral-700" : "text-neutral-200"}`}>
          <ShieldCheck className="mt-0.5 shrink-0 text-emerald-500" size={18} aria-hidden="true" />
          {copy.preservation}
        </p>
        {hasError && (
          <p className={`mt-4 rounded-2xl border px-4 py-3 text-sm font-semibold ${isBreak ? "border-rose-200 bg-rose-50 text-rose-800" : "border-rose-400/40 bg-rose-400/10 text-rose-200"}`} role="alert">
            {copy.error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            className={`rounded-full px-5 py-3 text-sm font-black transition disabled:cursor-wait disabled:opacity-50 ${isBreak ? "bg-neutral-100 text-neutral-800 hover:bg-neutral-200" : "bg-neutral-800 text-neutral-100 hover:bg-neutral-700"}`}
            disabled={busy}
            onClick={onClose}
          >
            {copy.cancel}
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-black text-neutral-950 transition hover:bg-emerald-400 disabled:cursor-wait disabled:opacity-50"
            disabled={busy || !canRecover}
            onClick={onRecover}
          >
            {busy && <RefreshCw className="animate-spin" size={16} aria-hidden="true" />}
            {busy ? copy.processing : copy.confirm}
          </button>
        </div>
      </section>
    </div>
  );
}

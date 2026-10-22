"use client";

import { Database, HardDrive, RefreshCw, X } from "lucide-react";
import type { Language } from "@/utils/translations";

type GameDataConflictModalProps = {
  exists: boolean;
  isOpen: boolean;
  isBreak: boolean;
  language: Language;
  busy: boolean;
  hasError: boolean;
  onClose: () => void;
  onReopen: () => void;
  onUseAccount: () => void;
  onUseDevice: () => void;
};

const copy = {
  ja: {
    title: "ゲームデータを選択",
    description: "この端末のGuestデータと、アカウントのデータが両方見つかりました。自動的な統合や上書きは行いません。使用するデータを選んでください。",
    accountTitle: "アカウントのデータを使用",
    accountDescription: "D1に保存されているアカウントデータをこの端末へ読み込みます。",
    deviceTitle: "この端末のGuestデータを使用",
    deviceDescription: "現在この端末にあるデータで、アカウントの既存データを上書きします。",
    close: "後で選択",
    reopen: "ゲームデータを選択",
    error: "同期を完了できませんでした。双方のデータは保持されています。もう一度選択してください。",
    processing: "同期中",
  },
  en: {
    title: "Choose game data",
    description: "Both Guest data on this device and account data were found. Nothing will be merged or overwritten automatically. Choose which data to use.",
    accountTitle: "Use account data",
    accountDescription: "Load the account data stored in D1 onto this device.",
    deviceTitle: "Use this device's Guest data",
    deviceDescription: "Replace the existing account data with the Guest data currently on this device.",
    close: "Choose later",
    reopen: "Choose game data",
    error: "Sync could not be completed. Both copies are still preserved. Please choose again.",
    processing: "Syncing",
  },
} as const;

export function GameDataConflictModal({
  exists,
  isOpen,
  isBreak,
  language,
  busy,
  hasError,
  onClose,
  onReopen,
  onUseAccount,
  onUseDevice,
}: GameDataConflictModalProps) {
  if (!exists) return null;
  const text = copy[language];

  if (!isOpen) {
    return (
      <button
        type="button"
        className={`absolute bottom-16 left-1/2 z-40 -translate-x-1/2 rounded-full border px-4 py-2 text-xs font-black shadow-xl backdrop-blur transition sm:bottom-20 ${isBreak ? "border-amber-300 bg-amber-50/95 text-amber-900 hover:bg-amber-100" : "border-amber-400/50 bg-neutral-900/95 text-amber-200 hover:bg-neutral-800"}`}
        onClick={onReopen}
      >
        {text.reopen}
      </button>
    );
  }

  return (
    <div
      className={`absolute inset-0 z-[110] grid place-items-center overflow-y-auto p-4 backdrop-blur-md ${isBreak ? "bg-neutral-200/90" : "bg-neutral-950/90"}`}
      role="presentation"
      onMouseDown={() => {
        if (!busy) onClose();
      }}
    >
      <section
        className={`my-auto w-full max-w-lg rounded-3xl border p-6 shadow-2xl ${isBreak ? "border-neutral-300 bg-white text-neutral-950" : "border-neutral-700 bg-neutral-900 text-white"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-data-conflict-title"
        aria-describedby="game-data-conflict-description"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="game-data-conflict-title" className="text-lg font-black">{text.title}</h2>
            <p id="game-data-conflict-description" className={`mt-2 text-sm leading-relaxed ${isBreak ? "text-neutral-600" : "text-neutral-300"}`}>
              {text.description}
            </p>
          </div>
          <button
            type="button"
            className={`grid size-9 shrink-0 place-items-center rounded-full ring-1 ring-inset transition disabled:cursor-wait disabled:opacity-50 ${isBreak ? "bg-white text-neutral-700 ring-neutral-300 hover:bg-neutral-100" : "bg-neutral-800 text-neutral-200 ring-neutral-700 hover:bg-neutral-700"}`}
            disabled={busy}
            aria-label={text.close}
            title={text.close}
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {hasError && (
          <p className={`mt-4 rounded-2xl border px-4 py-3 text-sm font-semibold ${isBreak ? "border-rose-200 bg-rose-50 text-rose-800" : "border-rose-400/40 bg-rose-400/10 text-rose-200"}`} role="alert">
            {text.error}
          </p>
        )}

        <div className="mt-5 grid gap-3">
          <button
            type="button"
            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition disabled:cursor-wait disabled:opacity-60 ${isBreak ? "border-sky-200 bg-sky-50 hover:bg-sky-100" : "border-sky-400/40 bg-sky-400/10 hover:bg-sky-400/15"}`}
            disabled={busy}
            onClick={onUseAccount}
          >
            <Database className={`mt-0.5 shrink-0 ${isBreak ? "text-sky-700" : "text-sky-300"}`} size={21} aria-hidden="true" />
            <span>
              <span className="block text-sm font-black">{text.accountTitle}</span>
              <span className={`mt-1 block text-xs leading-relaxed ${isBreak ? "text-neutral-600" : "text-neutral-300"}`}>{text.accountDescription}</span>
            </span>
          </button>
          <button
            type="button"
            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition disabled:cursor-wait disabled:opacity-60 ${isBreak ? "border-amber-200 bg-amber-50 hover:bg-amber-100" : "border-amber-400/40 bg-amber-400/10 hover:bg-amber-400/15"}`}
            disabled={busy}
            onClick={onUseDevice}
          >
            <HardDrive className={`mt-0.5 shrink-0 ${isBreak ? "text-amber-700" : "text-amber-300"}`} size={21} aria-hidden="true" />
            <span>
              <span className="block text-sm font-black">{text.deviceTitle}</span>
              <span className={`mt-1 block text-xs leading-relaxed ${isBreak ? "text-neutral-600" : "text-neutral-300"}`}>{text.deviceDescription}</span>
            </span>
          </button>
        </div>

        {busy && (
          <p className={`mt-4 flex items-center justify-center gap-2 text-sm font-bold ${isBreak ? "text-neutral-600" : "text-neutral-300"}`} role="status">
            <RefreshCw className="animate-spin" size={16} aria-hidden="true" />
            {text.processing}
          </p>
        )}
      </section>
    </div>
  );
}

"use client";

import { ArchiveRestore, Trash2 } from "lucide-react";
import type { Language } from "@/utils/translations";

export function GameDataBackupNotice({ language, isBreak, busy, onRestore, onDiscard }: {
  language: Language;
  isBreak: boolean;
  busy: boolean;
  onRestore: () => void;
  onDiscard: () => void;
}) {
  const text = language === "ja" ? {
    message: "アカウントデータ選択前の Guest ゲームデータを復旧用に保護しています。",
    restore: "Guest データを復旧",
    discard: "バックアップを削除",
  } : {
    message: "The Guest game data from before account selection is protected as a recovery backup.",
    restore: "Restore Guest data",
    discard: "Delete backup",
  };

  return (
    <aside className={`absolute bottom-16 left-1/2 z-50 w-[min(92vw,36rem)] -translate-x-1/2 rounded-2xl border p-4 shadow-2xl backdrop-blur sm:bottom-20 ${isBreak ? "border-emerald-200 bg-white/95 text-neutral-900" : "border-emerald-400/40 bg-neutral-900/95 text-white"}`} role="status">
      <p className="text-xs font-bold leading-relaxed">{text.message}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="flex items-center gap-2 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-black text-neutral-950 disabled:opacity-60" disabled={busy} onClick={onRestore}><ArchiveRestore size={15} />{text.restore}</button>
        <button type="button" className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-60 ${isBreak ? "border-neutral-300 bg-neutral-100" : "border-neutral-700 bg-neutral-800"}`} disabled={busy} onClick={onDiscard}><Trash2 size={15} />{text.discard}</button>
      </div>
    </aside>
  );
}

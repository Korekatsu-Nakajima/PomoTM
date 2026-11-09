"use client";

import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { AlertTriangle, CloudUpload, LogOut, X } from "lucide-react";
import type { StudyProgressState } from "@/hooks/useStudyProgress";
import { auth } from "@/lib/firebase";
import { isLanguage, LANGUAGE_STORAGE_KEY, type Language } from "@/utils/translations";

const copy = {
  ja: {
    title: "ゲスト学習履歴を移行",
    description: "移行先を確認してください。認証の成功だけでは履歴は移行されません。",
    account: "移行先アカウント",
    uid: "Firebase UID（確認用）",
    sessions: "フォーカス完了",
    total: "合計集中時間",
    import: "このアカウントへ移行",
    retry: "移行を再試行",
    later: "今は移行しない",
    another: "別のアカウントを選ぶ",
    importing: "バックアップを保護して移行中…",
    failed: "移行は完了していません。ゲスト履歴と復旧用バックアップは保持されています。",
    blocked: "別のアカウント向けの未完了バックアップがあります。データ混同を防ぐため、このアカウントには移行できません。元のアカウントで再試行してください。",
    minutes: (value: number) => `${value.toLocaleString("ja-JP")} 分`,
    sessionCount: (value: number) => `${value.toLocaleString("ja-JP")} 回`,
  },
  en: {
    title: "Move Guest study history",
    description: "Confirm the destination. Signing in does not move history until you approve this import.",
    account: "Destination account",
    uid: "Firebase UID (confirmation)",
    sessions: "Focus completions",
    total: "Total focus time",
    import: "Import to this account",
    retry: "Retry import",
    later: "Not now",
    another: "Choose another account",
    importing: "Protecting the backup and importing…",
    failed: "The import is incomplete. Guest history and its recovery backup are still preserved.",
    blocked: "An incomplete backup belongs to another account. To prevent cross-account contamination, sign back into that account to retry.",
    minutes: (value: number) => `${value.toLocaleString("en-US")} min`,
    sessionCount: (value: number) => value.toLocaleString("en-US"),
  },
} as const;

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(saved) ? saved : "ja";
  } catch {
    return "ja";
  }
}

export function GuestStudyImportModal({ progress }: { progress: StudyProgressState }) {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const request = progress.guestImport;

  useEffect(() => {
    const update = (event: StorageEvent) => {
      if (event.key === LANGUAGE_STORAGE_KEY && isLanguage(event.newValue)) setLanguage(event.newValue);
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);

  if (!request) return null;
  const text = copy[language];
  const busy = request.status === "importing";
  const blocked = request.status === "blocked-by-another-account";
  const failed = request.status === "failed";

  const chooseAnotherAccount = async () => {
    progress.cancelGuestImport();
    if (auth) await signOut(auth).catch(() => undefined);
  };

  return (
    <div className="fixed inset-0 z-[140] grid place-items-center overflow-y-auto bg-neutral-950/85 p-4 backdrop-blur-md" role="presentation">
      <section className="my-auto w-full max-w-lg rounded-3xl border border-neutral-700 bg-neutral-900 p-6 text-white shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="guest-study-import-title">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="guest-study-import-title" className="flex items-center gap-2 text-xl font-black"><CloudUpload className="text-emerald-400" size={22} />{text.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-300">{text.description}</p>
          </div>
          <button type="button" className="grid size-9 shrink-0 place-items-center rounded-full bg-neutral-800 text-neutral-200 ring-1 ring-neutral-700 disabled:opacity-50" disabled={busy} onClick={progress.cancelGuestImport} aria-label={text.later}><X size={18} /></button>
        </header>

        <dl className="mt-5 grid gap-3 rounded-2xl border border-neutral-700 bg-neutral-950/60 p-4 text-sm">
          <div className="flex justify-between gap-4"><dt className="text-neutral-400">{text.account}</dt><dd className="min-w-0 truncate font-bold">{request.accountLabel}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-neutral-400">{text.uid}</dt><dd className="font-mono font-bold">{request.uidHint}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-neutral-400">{text.sessions}</dt><dd className="font-bold">{text.sessionCount(request.sessionCount)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-neutral-400">{text.total}</dt><dd className="font-bold">{text.minutes(Math.round(request.totalFocusSeconds / 60))}</dd></div>
        </dl>

        {(failed || blocked) && <p className="mt-4 flex gap-2 rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100" role="alert"><AlertTriangle className="mt-0.5 shrink-0" size={18} />{blocked ? text.blocked : text.failed}</p>}
        {busy && <p className="mt-4 text-center text-sm font-bold text-emerald-300" role="status">{text.importing}</p>}

        <div className="mt-5 grid gap-3">
          {!blocked && <button type="button" className="rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-black text-neutral-950 transition hover:bg-emerald-400 disabled:cursor-wait disabled:opacity-60" disabled={busy} onClick={() => void progress.confirmGuestImport()}>{failed ? text.retry : text.import}</button>}
          <button type="button" className="flex items-center justify-center gap-2 rounded-2xl border border-neutral-700 bg-neutral-800 px-4 py-3 text-sm font-bold hover:bg-neutral-700 disabled:opacity-60" disabled={busy} onClick={() => void chooseAnotherAccount()}><LogOut size={17} />{text.another}</button>
          {!blocked && <button type="button" className="px-4 py-2 text-sm font-bold text-neutral-400 hover:text-white disabled:opacity-60" disabled={busy} onClick={progress.cancelGuestImport}>{text.later}</button>}
        </div>
      </section>
    </div>
  );
}

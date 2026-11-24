"use client";
/* eslint-disable @next/next/no-img-element -- Generated Blob previews have no stable URL for next/image. */

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Clipboard,
  Download,
  Image as ImageIcon,
  Instagram,
  MessageCircle,
  RotateCcw,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import {
  buildStudyCardSummary,
  DEFAULT_STUDY_CARD_METRICS,
  selectedStudyCardMetrics,
  STUDY_CARD_FORMATS,
  type StudyCardFormat,
  type StudyCardMetric,
  type StudyCardMetricSelection,
} from "@/lib/studyCard";
import {
  canvasToPngBlob,
  renderStudyCardImage,
  type StudyCardImageMetric,
} from "@/lib/studyCardImage";
import type { StudyDailyRecord } from "@/lib/studyProgressCore";
import type { Language, TranslationDictionary } from "@/utils/translations";

const PUBLIC_APP_URL = "https://pomotm.com";

type StudyCardProps = {
  daily: readonly StudyDailyRecord[];
  todayKey: string;
  currentStreak: number;
  goldTomatoes: number | null;
  language: Language;
  copy: TranslationDictionary["studyCard"];
};

type OperationStatus = { tone: "success" | "info" | "error"; message: string } | null;

function formatPomoTime(seconds: number, language: Language): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (language === "ja") return hours > 0 ? `${hours}時間 ${minutes}分` : `${minutes}分`;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function formatDateKey(dateKey: string, language: Language, dateStyle: "long" | "medium"): string {
  return new Intl.DateTimeFormat(language === "ja" ? "ja-JP" : "en-US", {
    dateStyle,
    timeZone: "UTC",
  }).format(new Date(`${dateKey}T00:00:00Z`));
}

function fillTemplate(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, value),
    template,
  );
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function buildShareText(
  metrics: readonly StudyCardMetric[],
  summary: ReturnType<typeof buildStudyCardSummary>,
  language: Language,
  copy: TranslationDictionary["studyCard"],
): string {
  const locale = language === "ja" ? "ja-JP" : "en-US";
  const lines = metrics.map((metric) => {
    if (metric === "PomoTime") {
      return fillTemplate(copy.sharePomoTime, { value: formatPomoTime(summary.totalPomoSeconds, language) });
    }
    if (metric === "sessions") {
      return fillTemplate(copy.shareSessions, { value: summary.completedPomoSessions.toLocaleString(locale) });
    }
    if (metric === "streak") {
      return fillTemplate(copy.shareStreak, { value: summary.currentStreak.toLocaleString(locale) });
    }
    return fillTemplate(copy.shareGold, { value: (summary.goldTomatoes ?? 0).toLocaleString(locale) });
  });
  return [copy.shareIntro, "", copy.shareThisWeek, ...lines.map((line) => `• ${line}`), "", copy.shareClosing, PUBLIC_APP_URL].join("\n");
}

export function StudyCard({
  daily,
  todayKey,
  currentStreak,
  goldTomatoes,
  language,
  copy,
}: StudyCardProps) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<StudyCardFormat>("square");
  const [selection, setSelection] = useState<StudyCardMetricSelection>(() => ({
    ...DEFAULT_STUDY_CARD_METRICS,
  }));
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pngBlob, setPngBlob] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState(false);
  const [operationStatus, setOperationStatus] = useState<OperationStatus>(null);
  const [editedShareText, setEditedShareText] = useState("");
  const summary = useMemo(
    () => buildStudyCardSummary(daily, todayKey, currentStreak, goldTomatoes),
    [currentStreak, daily, goldTomatoes, todayKey],
  );
  const metrics = useMemo(
    () => selectedStudyCardMetrics(selection, goldTomatoes),
    [goldTomatoes, selection],
  );
  const locale = language === "ja" ? "ja-JP" : "en-US";
  const imageMetrics = useMemo<StudyCardImageMetric[]>(() => metrics.map((metric) => {
    if (metric === "PomoTime") {
      return { label: copy.PomoTime, value: formatPomoTime(summary.totalPomoSeconds, language), accent: "tomato" };
    }
    if (metric === "sessions") {
      return { label: copy.PomoSessions, value: summary.completedPomoSessions.toLocaleString(locale), accent: "green" };
    }
    if (metric === "streak") {
      return {
        label: copy.currentStreak,
        value: fillTemplate(copy.daysValue, { value: summary.currentStreak.toLocaleString(locale) }),
        accent: "violet",
      };
    }
    return {
      label: copy.goldTomatoes,
      value: (summary.goldTomatoes ?? 0).toLocaleString(locale),
      accent: "amber",
    };
  }), [copy, language, locale, metrics, summary]);
  const generatedShareText = useMemo(
    () => buildShareText(metrics, summary, language, copy),
    [copy, language, metrics, summary],
  );
  const shareText = editedShareText || generatedShareText;
  const periodLabel = fillTemplate(copy.periodValue, {
    start: formatDateKey(summary.startDate, language, "medium"),
    end: formatDateKey(summary.endDate, language, "medium"),
  });
  const imageCopy = useMemo(() => ({
    title: copy.cardTitle,
    period: periodLabel,
    generatedOn: fillTemplate(copy.generatedOn, { date: formatDateKey(todayKey, language, "long") }),
    weeklyProgress: copy.weeklyProgress,
    noPomoActivity: copy.noPomoActivity,
    footerTagline: copy.footerTagline,
    dayLabels: summary.days.map((day) => new Intl.DateTimeFormat(locale, {
      weekday: "narrow",
      timeZone: "UTC",
    }).format(new Date(`${day.date}T00:00:00Z`))),
  }), [copy, language, locale, periodLabel, summary.days, todayKey]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let createdUrl: string | null = null;
    queueMicrotask(() => {
      if (cancelled) return;
      setGenerating(true);
      setGenerationError(false);
      setOperationStatus(null);
      setPreviewUrl(null);
      setPngBlob(null);
    });
    void renderStudyCardImage({ format, summary, metrics: imageMetrics, copy: imageCopy })
      .then(canvasToPngBlob)
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setPreviewUrl(createdUrl);
        setPngBlob(blob);
        setGenerating(false);
      })
      .catch(() => {
        if (cancelled) return;
        setPreviewUrl(null);
        setPngBlob(null);
        setGenerationError(true);
        setGenerating(false);
      });
    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [format, imageCopy, imageMetrics, open, summary]);

  const fileName = `pomotm-study-card-${summary.endDate}-${format}.png`;
  const fileForShare = () => pngBlob ? new File([pngBlob], fileName, { type: "image/png" }) : null;
  const shareTextWithoutAppUrl = shareText.replace(new RegExp(`\\n?${PUBLIC_APP_URL.replaceAll(".", "\\.")}\\s*$`), "");

  const updateMetric = (metric: StudyCardMetric) => {
    setSelection((current) => ({ ...current, [metric]: !current[metric] }));
    setEditedShareText("");
  };

  const handleDownload = () => {
    if (!pngBlob) return;
    downloadBlob(pngBlob, fileName);
    setOperationStatus({ tone: "success", message: copy.downloadSuccess });
  };

  const handleCopyImage = async () => {
    if (!pngBlob) return;
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined"
      || (typeof ClipboardItem.supports === "function" && !ClipboardItem.supports("image/png"))) {
      setOperationStatus({ tone: "info", message: copy.copyImageUnavailable });
      return;
    }
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
      setOperationStatus({ tone: "success", message: copy.copyImageSuccess });
    } catch {
      setOperationStatus({ tone: "error", message: copy.copyImageFailed });
    }
  };

  const handleCopyText = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = shareText;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.append(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        textarea.remove();
        if (!copied) throw new Error("Copy failed.");
      }
      setOperationStatus({ tone: "success", message: copy.copyTextSuccess });
    } catch {
      setOperationStatus({ tone: "error", message: copy.copyTextFailed });
    }
  };

  const shareNative = async (instagram = false) => {
    const file = fileForShare();
    if (!file || !navigator.share) {
      if (instagram && pngBlob) {
        downloadBlob(pngBlob, fileName);
        setOperationStatus({ tone: "info", message: copy.instagramFallback });
      } else {
        setOperationStatus({ tone: "info", message: copy.nativeShareUnavailable });
      }
      return;
    }
    const fileData: ShareData = { files: [file], title: copy.cardTitle, text: shareText };
    try {
      if (navigator.canShare?.(fileData)) {
        await navigator.share(fileData);
        setOperationStatus({ tone: "success", message: instagram ? copy.instagramShareHint : copy.nativeShareSuccess });
        return;
      }
      if (instagram) {
        downloadBlob(file, fileName);
        setOperationStatus({ tone: "info", message: copy.instagramFallback });
        return;
      }
      await navigator.share({ title: copy.cardTitle, text: shareTextWithoutAppUrl, url: PUBLIC_APP_URL });
      setOperationStatus({ tone: "info", message: copy.nativeTextOnly });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setOperationStatus({ tone: "error", message: copy.shareFailed });
    }
  };

  const handleXShare = () => {
    const params = new URLSearchParams({ text: shareTextWithoutAppUrl, url: PUBLIC_APP_URL });
    window.open(`https://twitter.com/intent/tweet?${params.toString()}`, "_blank", "noopener,noreferrer");
    setOperationStatus({ tone: "info", message: copy.xImageHint });
  };

  const handleLineShare = () => {
    const params = new URLSearchParams({ url: PUBLIC_APP_URL, text: shareTextWithoutAppUrl });
    window.open(`https://social-plugins.line.me/lineit/share?${params.toString()}`, "_blank", "noopener,noreferrer");
    setOperationStatus({ tone: "info", message: copy.lineImageHint });
  };

  const availableMetricCount = selectedStudyCardMetrics(selection, goldTomatoes).length;

  return (
    <>
      <section className="overflow-hidden rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-emerald-50 p-5 shadow-sm dark:border-orange-950 dark:from-orange-950/30 dark:via-neutral-900 dark:to-emerald-950/20 sm:p-6" aria-labelledby="study-card-heading">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"><Sparkles size={21} aria-hidden="true" /></span>
            <div>
              <h2 id="study-card-heading" className="text-lg font-black">{copy.title}</h2>
              <p className="mt-1 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">{copy.description}</p>
            </div>
          </div>
          <button type="button" className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white shadow-sm transition hover:bg-orange-700" onClick={() => setOpen(true)}>
            <ImageIcon size={18} aria-hidden="true" />
            {copy.createButton}
          </button>
        </div>
      </section>

      {open && createPortal(
        <div className="fixed inset-0 z-[100] flex items-end justify-center overflow-hidden bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
          <section className="flex h-full max-h-full w-full max-w-6xl flex-col overflow-hidden rounded-t-3xl bg-neutral-50 text-neutral-950 shadow-2xl dark:bg-neutral-950 dark:text-white sm:h-[92dvh] sm:max-h-[92dvh] sm:rounded-3xl" role="dialog" aria-modal="true" aria-labelledby="study-card-modal-title">
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-neutral-200 px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] dark:border-neutral-800 sm:px-6 sm:pt-4">
              <div>
                <h2 id="study-card-modal-title" className="text-xl font-black">{copy.modalTitle}</h2>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{copy.modalDescription}</p>
              </div>
              <button type="button" className="grid size-10 shrink-0 place-items-center rounded-full border border-neutral-200 bg-white transition hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800" aria-label={copy.close} onClick={() => setOpen(false)}><X size={19} /></button>
            </header>

            <div className="grid min-h-0 flex-1 grid-rows-[minmax(11rem,36dvh)_minmax(0,1fr)] overflow-hidden sm:grid-rows-[minmax(14rem,38dvh)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.08fr)_minmax(22rem,0.92fr)] lg:grid-rows-1">
              <div className="flex min-h-0 items-center justify-center overflow-hidden border-b border-neutral-200 bg-[radial-gradient(circle_at_top,#ffedd5,transparent_58%)] p-3 dark:border-neutral-800 dark:bg-[radial-gradient(circle_at_top,#431407,transparent_58%)] sm:p-5 lg:border-b-0 lg:p-7">
                <div className="relative flex h-full max-h-full w-full items-center justify-center">
                  {generating && <div className="absolute inset-0 z-10 grid place-items-center rounded-3xl bg-white/80 text-sm font-black backdrop-blur-sm dark:bg-neutral-950/80">{copy.generating}</div>}
                  {generationError && <div className="rounded-2xl border border-rose-300 bg-rose-50 p-5 text-center text-sm font-bold text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">{copy.generationError}</div>}
                  {previewUrl && !generationError && (
                    <img src={previewUrl} alt={copy.previewAlt} className="h-auto max-h-full w-auto max-w-full rounded-2xl object-contain shadow-2xl" style={{ aspectRatio: STUDY_CARD_FORMATS[format].aspectRatio }} />
                  )}
                </div>
              </div>

              <div className="min-h-0 space-y-6 overflow-y-auto overscroll-contain bg-neutral-50 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] touch-pan-y dark:bg-neutral-950 sm:p-6 lg:border-l lg:border-neutral-200 lg:dark:border-neutral-800">
                <fieldset>
                  <legend className="text-sm font-black">{copy.formatLabel}</legend>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {(["square", "portrait", "story"] as const).map((value) => (
                      <button key={value} type="button" className={`rounded-xl border px-2 py-3 text-xs font-black transition ${format === value ? "border-orange-500 bg-orange-50 text-orange-800 dark:bg-orange-950/50 dark:text-orange-200" : "border-neutral-200 bg-white text-neutral-600 hover:border-orange-300 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"}`} aria-pressed={format === value} onClick={() => setFormat(value)}>
                        {copy[value]}
                        <span className="mt-1 block text-[10px] font-bold opacity-70">{STUDY_CARD_FORMATS[value].width}×{STUDY_CARD_FORMATS[value].height}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="text-sm font-black">{copy.customizeLabel}</legend>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    {(["PomoTime", "sessions", "streak", "gold"] as const).map((metric) => {
                      const unavailable = metric === "gold" && goldTomatoes === null;
                      const lastSelected = selection[metric] && availableMetricCount === 1;
                      return (
                        <label key={metric} className={`flex items-center gap-3 rounded-xl border p-3 text-sm font-bold ${unavailable ? "cursor-not-allowed border-neutral-200 bg-neutral-100 opacity-60 dark:border-neutral-800 dark:bg-neutral-900" : "cursor-pointer border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"}`}>
                          <input type="checkbox" className="size-4 accent-orange-600" checked={selection[metric] && !unavailable} disabled={unavailable || lastSelected} onChange={() => updateMetric(metric)} />
                          <span>{copy[metric]}</span>
                        </label>
                      );
                    })}
                  </div>
                  {goldTomatoes === null && <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">{copy.goldUnavailable}</p>}
                  <p className="mt-3 rounded-xl bg-neutral-100 p-3 text-xs leading-5 text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400">{copy.appUsageUnavailable}</p>
                </fieldset>

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="study-card-share-text" className="text-sm font-black">{copy.postTextLabel}</label>
                    <button type="button" className="inline-flex items-center gap-1 text-xs font-black text-orange-700 hover:text-orange-600 dark:text-orange-300" onClick={() => setEditedShareText("")}><RotateCcw size={13} />{copy.resetText}</button>
                  </div>
                  <textarea id="study-card-share-text" className="mt-2 min-h-40 w-full resize-y rounded-xl border border-neutral-200 bg-white p-3 text-sm leading-6 outline-none transition focus:border-orange-500 dark:border-neutral-800 dark:bg-neutral-900" value={shareText} onChange={(event) => setEditedShareText(event.target.value)} />
                </div>

                <div>
                  <h3 className="text-sm font-black">{copy.shareLabel}</h3>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button type="button" disabled={!pngBlob || generating} className="inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 px-3 py-3 text-xs font-black text-white disabled:opacity-40 dark:bg-white dark:text-neutral-950" onClick={handleDownload}><Download size={16} />{copy.downloadImage}</button>
                    <button type="button" disabled={!pngBlob || generating} className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-3 py-3 text-xs font-black disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900" onClick={() => void handleCopyImage()}><Clipboard size={16} />{copy.copyImage}</button>
                    <button type="button" className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-3 py-3 text-xs font-black dark:border-neutral-700 dark:bg-neutral-900" onClick={() => void handleCopyText()}><Check size={16} />{copy.copyText}</button>
                    <button type="button" className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-3 py-3 text-xs font-black text-white" onClick={handleXShare}>𝕏 {copy.shareX}</button>
                    <button type="button" disabled={!pngBlob || generating} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-orange-500 px-3 py-3 text-xs font-black text-white disabled:opacity-40" onClick={() => void shareNative(true)}><Instagram size={16} />{copy.shareInstagram}</button>
                    <button type="button" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#06c755] px-3 py-3 text-xs font-black text-white" onClick={handleLineShare}><MessageCircle size={16} />{copy.shareLine}</button>
                    <button type="button" disabled={!pngBlob || generating} className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-3 py-3 text-xs font-black text-white disabled:opacity-40" onClick={() => void shareNative()}><Share2 size={16} />{copy.shareApps}</button>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-neutral-500 dark:text-neutral-400">{copy.nativeAppsHint}</p>
                  <p className="mt-3 text-xs leading-5 text-neutral-500 dark:text-neutral-400">{copy.sharePrivacy}</p>
                </div>

                {operationStatus && (
                  <p className={`rounded-xl p-3 text-xs font-bold ${operationStatus.tone === "success" ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200" : operationStatus.tone === "error" ? "bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200" : "bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200"}`} role="status">{operationStatus.message}</p>
                )}
              </div>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import type { User } from "firebase/auth";
import { BarChart3, CalendarDays, Clock3, Flame, Gem, History, LockKeyhole, Sparkles, TrendingUp } from "lucide-react";
import { AuthModal } from "@/components/AuthModal";
import type { PremiumEntitlementState } from "@/hooks/usePremiumEntitlement";
import { startPremiumCheckout } from "@/lib/premium";
import {
  buildPremiumStudyInsightReport,
  type PremiumStudyPeriod,
  type StudyTrendPoint,
} from "@/lib/premiumStudyInsights";
import type { StudyDailyRecord } from "@/lib/studyProgressCore";
import type { Language, TranslationDictionary } from "@/utils/translations";

type PremiumStudyReportProps = {
  daily: readonly StudyDailyRecord[];
  selectedDate: string;
  todayKey: string;
  language: Language;
  copy: TranslationDictionary["study"];
  authUser: User | null;
  entitlement: PremiumEntitlementState;
  onRetryEntitlement: () => void;
};

function formatFocusTime(seconds: number, language: Language): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (language === "ja") return hours > 0 ? `${hours}時間 ${minutes}分` : `${minutes}分`;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function dateLabel(dateKey: string, language: Language, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(language === "ja" ? "ja-JP" : "en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${dateKey}T00:00:00Z`));
}

function TrendBars({
  points,
  language,
  title,
}: {
  points: readonly StudyTrendPoint[];
  language: Language;
  title: string;
}) {
  const maximum = Math.max(1, ...points.map((point) => point.focusSeconds));
  return (
    <div>
      <h4 className="text-xs font-black uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">{title}</h4>
      <div className="mt-3 flex h-36 items-end gap-1.5 rounded-2xl bg-neutral-100 px-2 pt-4 dark:bg-neutral-950 sm:gap-2 sm:px-3">
        {points.map((point) => {
          const label = point.start === point.end
            ? dateLabel(point.start, language, { weekday: "short", month: undefined })
            : dateLabel(point.start, language);
          const value = formatFocusTime(point.focusSeconds, language);
          const height = point.focusSeconds > 0 ? Math.max(8, point.focusSeconds / maximum * 100) : 2;
          return (
            <div key={`${point.start}-${point.end}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${label}: ${value}`}>
              <span className="text-[9px] font-bold tabular-nums text-neutral-500 dark:text-neutral-400 sm:text-[10px]">{point.focusSeconds > 0 ? value : "0"}</span>
              <span className="w-full max-w-10 rounded-t-md bg-red-500 dark:bg-red-400" style={{ height: `${height}%` }} aria-hidden="true" />
              <span className="max-w-full truncate text-[9px] font-bold text-neutral-500 dark:text-neutral-400 sm:text-[10px]">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PremiumStudyReport({
  daily,
  selectedDate,
  todayKey,
  language,
  copy,
  authUser,
  entitlement,
  onRetryEntitlement,
}: PremiumStudyReportProps) {
  const [period, setPeriod] = useState<PremiumStudyPeriod>("weekly");
  const [authOpen, setAuthOpen] = useState(false);
  const [startingCheckout, setStartingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState(false);
  const report = useMemo(() => entitlement === "premium"
    ? buildPremiumStudyInsightReport(daily, period, selectedDate, todayKey)
    : null, [daily, entitlement, period, selectedDate, todayKey]);
  const locale = language === "ja" ? "ja-JP" : "en-US";
  const weekdays = Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(locale, {
    weekday: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, 10, 1 + index))));

  const handleUpgrade = async () => {
    if (!authUser) {
      setAuthOpen(true);
      return;
    }
    setStartingCheckout(true);
    setCheckoutError(false);
    try {
      await startPremiumCheckout(authUser);
    } catch {
      setCheckoutError(true);
      setStartingCheckout(false);
    }
  };

  const comparisonText = report?.timeTrend === "increase"
    ? copy.comparisonIncrease.replace("{percent}", String(report.comparisonPercent ?? 0))
    : report?.timeTrend === "decrease"
      ? copy.comparisonDecrease.replace("{percent}", String(report.comparisonPercent ?? 0))
      : report?.timeTrend === "stable"
        ? copy.comparisonStable
        : report?.timeTrend === "new"
          ? copy.comparisonNew
          : copy.comparisonNone;

  return (
    <section className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-white via-emerald-50/40 to-white p-5 shadow-sm dark:border-emerald-900 dark:from-neutral-900 dark:via-emerald-950/20 dark:to-neutral-900 sm:p-6" aria-labelledby="premium-study-report-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"><Gem size={20} aria-hidden="true" /></span>
          <div>
            <h2 id="premium-study-report-title" className="text-lg font-black text-neutral-950 dark:text-white">{copy.premiumInsights}</h2>
            <p className="mt-1 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">{copy.premiumInsightsDescription}</p>
          </div>
        </div>
        {entitlement === "premium" && (
          <div className="flex rounded-full border border-emerald-200 bg-white p-1 dark:border-emerald-900 dark:bg-neutral-950" role="group">
            {(["weekly", "monthly"] as const).map((value) => (
              <button key={value} type="button" className={`rounded-full px-3 py-1.5 text-xs font-black transition ${period === value ? "bg-emerald-700 text-white" : "text-neutral-600 hover:bg-emerald-50 dark:text-neutral-300 dark:hover:bg-emerald-950"}`} aria-pressed={period === value} onClick={() => setPeriod(value)}>{value === "weekly" ? copy.premiumWeekly : copy.premiumMonthly}</button>
            ))}
          </div>
        )}
      </div>

      {entitlement === "loading" && <p className="mt-6 rounded-2xl bg-white/80 p-5 text-center text-sm font-bold text-neutral-500 dark:bg-neutral-950/70 dark:text-neutral-400">{copy.premiumChecking}</p>}

      {entitlement === "error" && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center dark:border-rose-900 dark:bg-rose-950/40">
          <p className="text-sm font-bold text-rose-900 dark:text-rose-200">{copy.premiumStatusError}</p>
          <button type="button" className="mt-3 rounded-full border border-current px-4 py-2 text-xs font-black text-rose-800 dark:text-rose-200" onClick={onRetryEntitlement}>{copy.retry}</button>
        </div>
      )}

      {entitlement === "standard" && (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-white/90 p-5 text-center dark:border-emerald-900 dark:bg-neutral-950/70">
          <LockKeyhole className="mx-auto text-emerald-700 dark:text-emerald-300" size={24} aria-hidden="true" />
          <h3 className="mt-3 font-black text-neutral-950 dark:text-white">{copy.premiumLockedTitle}</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-neutral-600 dark:text-neutral-400">{copy.premiumLockedDescription}</p>
          <button type="button" className="mt-4 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-black text-white transition hover:bg-emerald-800 disabled:opacity-60" disabled={startingCheckout} onClick={() => void handleUpgrade()}>{startingCheckout ? copy.premiumChecking : copy.premiumUpgrade}</button>
          {checkoutError && <p className="mt-2 text-xs font-bold text-rose-700 dark:text-rose-300">{copy.premiumStatusError}</p>}
        </div>
      )}

      {report && (
        <div className="mt-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-black text-neutral-950 dark:text-white">{copy.premiumSummary}</h3>
              <p className="text-xs font-bold text-neutral-500 dark:text-neutral-400">{dateLabel(report.start, language)} – {dateLabel(report.end, language)}</p>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: copy.totalFocusTime, value: formatFocusTime(report.totalFocusSeconds, language), icon: Clock3 },
                { label: copy.focusSessions, value: `${report.completedFocusSessions.toLocaleString(locale)} ${copy.sessionsUnit}`, icon: History },
                { label: copy.activeStudyDays, value: `${report.activeStudyDays.toLocaleString(locale)} ${copy.daysUnit}`, icon: CalendarDays },
                { label: copy.longestStreak, value: `${report.longestStreak.toLocaleString(locale)} ${copy.daysUnit}`, icon: Flame },
                { label: copy.averageDailyStudyTime, value: formatFocusTime(report.averageDailyStudySeconds, language), icon: TrendingUp },
                { label: copy.previousPeriodComparison, value: comparisonText, icon: BarChart3 },
              ].map(({ label, value, icon: Icon }) => (
                <article key={label} className="rounded-2xl border border-emerald-100 bg-white p-4 dark:border-emerald-950 dark:bg-neutral-950">
                  <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] text-neutral-500 dark:text-neutral-400"><Icon size={15} className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />{label}</p>
                  <p className="mt-2 text-lg font-black tabular-nums text-neutral-950 dark:text-white">{value}</p>
                </article>
              ))}
            </div>
          </div>

          {report.completedFocusSessions === 0 ? (
            <p className="rounded-2xl bg-white p-5 text-sm text-neutral-600 dark:bg-neutral-950 dark:text-neutral-400">{copy.notEnoughHistory}</p>
          ) : (
            <>
              <div>
                <h3 className="font-black text-neutral-950 dark:text-white">{copy.studyTrends}</h3>
                <div className="mt-3 grid gap-5 lg:grid-cols-2">
                  <TrendBars points={period === "weekly" ? report.dailyTrend : report.weeklyTrend} language={language} title={period === "weekly" ? copy.dailyTrend : copy.weeklyTrend} />
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">{copy.weekdayTendency}</h4>
                    <div className="mt-3 grid grid-cols-7 gap-1.5 rounded-2xl bg-neutral-100 p-3 dark:bg-neutral-950">
                      {report.weekdayFocusSeconds.map((seconds, index) => {
                        const maximum = Math.max(1, ...report.weekdayFocusSeconds);
                        return (
                          <div key={weekdays[index]} className="flex min-w-0 flex-col items-center gap-2" title={`${weekdays[index]}: ${formatFocusTime(seconds, language)}`}>
                            <div className="flex h-24 w-full max-w-8 items-end overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"><span className="w-full rounded-full bg-emerald-500" style={{ height: `${seconds > 0 ? Math.max(8, seconds / maximum * 100) : 0}%` }} /></div>
                            <span className="max-w-full truncate text-[9px] font-black text-neutral-500 dark:text-neutral-400">{new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 10, 1 + index)))}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-2xl bg-white p-5 dark:bg-neutral-950">
                  <h3 className="flex items-center gap-2 font-black text-neutral-950 dark:text-white"><Sparkles size={17} className="text-emerald-600 dark:text-emerald-400" />{copy.personalizedInsights}</h3>
                  <ul className="mt-3 space-y-2 text-sm text-neutral-600 dark:text-neutral-300">
                    {report.mostActiveWeekday !== null && <li>• {copy.mostActiveWeekday.replace("{weekday}", weekdays[report.mostActiveWeekday])}</li>}
                    <li>• {comparisonText}</li>
                    <li>• {report.activeDaysDifference > 0
                      ? copy.frequencyIncrease.replace("{days}", String(report.activeDaysDifference))
                      : report.activeDaysDifference < 0
                        ? copy.frequencyDecrease.replace("{days}", String(Math.abs(report.activeDaysDifference)))
                        : copy.frequencyStable}</li>
                    {report.longestStreak >= 2 && <li>• {copy.consistencyPositive.replace("{days}", String(report.longestStreak))}</li>}
                    {!report.hasEnoughHistoryForTrends && <li>• {copy.limitedHistory}</li>}
                  </ul>
                </div>
                <div className="rounded-2xl bg-white p-5 dark:bg-neutral-950">
                  <h3 className="font-black text-neutral-950 dark:text-white">{copy.nextPeriodRecommendations}</h3>
                  <p className="mt-3 text-sm leading-6 text-neutral-600 dark:text-neutral-300">{{
                    start: copy.recommendationStart,
                    addDay: copy.recommendationAddDay,
                    balance: copy.recommendationBalance,
                    maintain: copy.recommendationMaintain,
                  }[report.recommendation]}</p>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} isBreak={false} language={language} />
    </section>
  );
}

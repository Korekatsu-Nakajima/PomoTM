"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarRange, Clock3, RotateCcw } from "lucide-react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { StudyCalendar } from "@/components/StudyCalendar";
import { PremiumStudyReport } from "@/components/PremiumStudyReport";
import { StudyReport } from "@/components/StudyReport";
import { useGoldTomatoes } from "@/hooks/useGoldTomatoes";
import { usePremiumEntitlement } from "@/hooks/usePremiumEntitlement";
import { useStudyProgress } from "@/hooks/useStudyProgress";
import { auth } from "@/lib/firebase";
import { dateKeyForMonth, shiftMonthKey } from "@/lib/studyCalendar";
import { dateKeyInTimeZone, shiftDateKey } from "@/lib/studyProgressCore";
import { isLanguage, LANGUAGE_STORAGE_KEY, translations, type Language } from "@/utils/translations";

type Period = "daily" | "weekly" | "monthly";

function verifiedUser(user: User | null): User | null {
  if (!user) return null;
  const usesPassword = user.providerData.some((provider) => provider.providerId === "password");
  return usesPassword && !user.emailVerified ? null : user;
}

function initialLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguage(stored)) return stored;
    return navigator.language.toLowerCase().startsWith("ja") ? "ja" : "en";
  } catch {
    return "ja";
  }
}

function formatFocusTime(seconds: number, language: Language): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (language === "ja") return hours > 0 ? `${hours}時間 ${minutes}分` : `${minutes}分`;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

export default function StudyPage() {
  const [language, setLanguage] = useState<Language>("ja");
  const [authUser, setAuthUser] = useState<User | null>(() => verifiedUser(auth?.currentUser ?? null));
  const [authResolved, setAuthResolved] = useState(false);
  const [selectedDate, setSelectedDate] = useState("1970-01-01");
  const [monthKey, setMonthKey] = useState("1970-01");
  const [period, setPeriod] = useState<Period>("daily");
  const progress = useStudyProgress({ authUser, authResolved });
  const goldTomatoes = useGoldTomatoes({ authUser, authResolved });
  const premiumEntitlement = usePremiumEntitlement(authUser, authResolved);
  const t = translations[language];

  useEffect(() => {
    const nextLanguage = initialLanguage();
    setLanguage(nextLanguage);
    document.documentElement.lang = nextLanguage;
  }, []);

  useEffect(() => {
    if (!auth) {
      setAuthUser(null);
      setAuthResolved(true);
      return;
    }
    return onAuthStateChanged(auth, (user) => {
      setAuthUser(verifiedUser(user));
      setAuthResolved(true);
    });
  }, []);

  const todayKey = useMemo(
    () => dateKeyInTimeZone(new Date(), progress.timeZone),
    [progress.timeZone],
  );

  useEffect(() => {
    if (progress.loading) return;
    setSelectedDate((current) => current === "1970-01-01" ? todayKey : current);
    setMonthKey((current) => current === "1970-01" ? todayKey.slice(0, 7) : current);
  }, [progress.loading, todayKey]);

  const moveMonth = (offset: -1 | 1) => {
    const nextMonth = shiftMonthKey(monthKey, offset);
    if (nextMonth > todayKey.slice(0, 7)) return;
    setMonthKey(nextMonth);
    setSelectedDate((current) => dateKeyForMonth(
      nextMonth,
      Number(current.slice(8, 10)),
      todayKey,
    ));
  };

  const selectedPeriod = useMemo(() => {
    let start = selectedDate;
    let end = selectedDate;
    if (period === "weekly") {
      const [selectedYear, selectedMonth, selectedDay] = selectedDate.split("-").map(Number);
      const weekday = new Date(Date.UTC(selectedYear, selectedMonth - 1, selectedDay)).getUTCDay();
      start = shiftDateKey(selectedDate, -weekday);
      end = shiftDateKey(start, 6);
    } else if (period === "monthly") {
      start = `${selectedDate.slice(0, 7)}-01`;
      const [selectedYear, selectedMonth] = selectedDate.split("-").map(Number);
      end = new Date(Date.UTC(selectedYear, selectedMonth, 0)).toISOString().slice(0, 10);
    }
    const records = progress.daily.filter((entry) => entry.date >= start && entry.date <= end);
    return {
      start,
      end,
      sessions: records.reduce((total, entry) => total + entry.focusSessions, 0),
      seconds: records.reduce((total, entry) => total + entry.focusSeconds, 0),
    };
  }, [period, progress.daily, selectedDate]);

  const locale = language === "ja" ? "ja-JP" : "en-US";
  const formatDateKey = (dateKey: string, dateStyle: "long" | "medium" = "long") => (
    new Intl.DateTimeFormat(locale, { dateStyle, timeZone: "UTC" })
      .format(new Date(`${dateKey}T00:00:00Z`))
  );
  const selectedDateLabel = formatDateKey(selectedDate);

  return (
    <main className="h-[100dvh] overflow-y-auto bg-neutral-100 text-neutral-950 dark:bg-neutral-950 dark:text-white">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-black text-red-600 transition hover:text-red-500 dark:text-red-400">
              <ArrowLeft size={17} aria-hidden="true" />
              {t.study.backToTimer}
            </Link>
            <div className="mt-4 flex items-center gap-3">
              <img src="/icons/192TMicon.png" alt="" className="size-12 rounded-2xl shadow-md" />
              <div>
                <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t.study.title}</h1>
                <p className="mt-1 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">{t.study.description}</p>
              </div>
            </div>
          </div>
        </header>

        {progress.loading ? (
          <div className="mt-10 rounded-3xl border border-neutral-200 bg-white p-10 text-center font-bold text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">{t.study.loading}</div>
        ) : (
          <div className="mt-8 space-y-8">
            {progress.syncError && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm font-bold text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200" role="alert">
                <span>{t.study.syncError}</span>
                <button type="button" className="inline-flex items-center gap-2 rounded-full border border-current px-3 py-1.5" onClick={progress.retrySync}><RotateCcw size={15} />{t.study.retry}</button>
              </div>
            )}
            {!progress.isAccountData && (
              <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{t.study.guestNotice}</p>
            )}

            <StudyReport summary={progress.summary} goldTomatoes={goldTomatoes.value} language={language} copy={t.study} />

            <StudyCalendar
              daily={progress.daily}
              monthKey={monthKey}
              todayKey={todayKey}
              selectedDate={selectedDate}
              onSelectedDateChange={(date) => {
                setSelectedDate(date);
                setMonthKey(date.slice(0, 7));
              }}
              onPreviousMonth={() => moveMonth(-1)}
              onNextMonth={() => moveMonth(1)}
              language={language}
              copy={t.study}
            />

            <section className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 sm:p-6" aria-labelledby="period-report-title">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="period-report-title" className="text-lg font-black">{selectedDateLabel}</h2>
                  {period !== "daily" && <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{formatDateKey(selectedPeriod.start, "medium")} – {formatDateKey(selectedPeriod.end, "medium")}</p>}
                </div>
                <div className="flex rounded-full border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-700 dark:bg-neutral-950" role="group">
                  {(["daily", "weekly", "monthly"] as const).map((value) => (
                    <button key={value} type="button" className={`rounded-full px-3 py-1.5 text-xs font-black transition ${period === value ? "bg-red-500 text-white" : "text-neutral-600 hover:bg-white dark:text-neutral-300 dark:hover:bg-neutral-800"}`} aria-pressed={period === value} onClick={() => setPeriod(value)}>{t.study[value]}</button>
                  ))}
                </div>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <article className="rounded-2xl bg-neutral-100 p-4 dark:bg-neutral-950">
                  <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400"><CalendarRange size={16} className="text-red-500" />{t.study.focusSessions}</p>
                  <p className="mt-2 text-2xl font-black tabular-nums">{selectedPeriod.sessions.toLocaleString(locale)} {t.study.sessionsUnit}</p>
                </article>
                <article className="rounded-2xl bg-neutral-100 p-4 dark:bg-neutral-950">
                  <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400"><Clock3 size={16} className="text-red-500" />{t.study.focusTime}</p>
                  <p className="mt-2 text-2xl font-black tabular-nums">{formatFocusTime(selectedPeriod.seconds, language)}</p>
                </article>
              </div>
              {selectedPeriod.sessions === 0 && <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">{t.study.noActivity}</p>}
            </section>

            <PremiumStudyReport
              daily={progress.daily}
              selectedDate={selectedDate}
              todayKey={todayKey}
              language={language}
              copy={t.study}
              authUser={authUser}
              entitlement={premiumEntitlement.state}
              onRetryEntitlement={premiumEntitlement.retry}
            />
          </div>
        )}
      </div>
    </main>
  );
}

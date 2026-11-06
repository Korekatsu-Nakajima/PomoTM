import { CalendarDays, Clock3, Flame, History, Trophy } from "lucide-react";
import type { StudySummary } from "@/lib/studyProgressCore";
import type { Language, TranslationDictionary } from "@/utils/translations";

type StudyReportProps = {
  summary: StudySummary;
  language: Language;
  copy: TranslationDictionary["study"];
};

function formatFocusTime(seconds: number, language: Language): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (language === "ja") return hours > 0 ? `${hours}時間 ${minutes}分` : `${minutes}分`;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

export function StudyReport({ summary, language, copy }: StudyReportProps) {
  const locale = language === "ja" ? "ja-JP" : "en-US";
  const cards = [
    { label: copy.totalFocusSessions, value: summary.totalFocusSessions.toLocaleString(locale), icon: History },
    { label: copy.totalFocusTime, value: formatFocusTime(summary.totalFocusSeconds, language), icon: Clock3 },
    { label: copy.activeStudyDays, value: `${summary.activeStudyDays.toLocaleString(locale)} ${copy.daysUnit}`, icon: CalendarDays },
    { label: copy.currentStreak, value: `${summary.currentStreak.toLocaleString(locale)} ${copy.daysUnit}`, icon: Flame },
    { label: copy.longestStreak, value: `${summary.longestStreak.toLocaleString(locale)} ${copy.daysUnit}`, icon: Trophy },
  ];

  return (
    <section aria-labelledby="study-report-title">
      <h2 id="study-report-title" className="text-lg font-black text-neutral-950 dark:text-white">{copy.report}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">
              <Icon size={16} className="text-red-500" aria-hidden="true" />
              {label}
            </div>
            <p className="mt-3 text-2xl font-black tabular-nums text-neutral-950 dark:text-white">{value}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

import { ChevronLeft, ChevronRight } from "lucide-react";
import { daysInMonth, monthStartWeekday } from "@/lib/studyCalendar";
import type { StudyDailyRecord } from "@/lib/studyProgressCore";
import type { Language, TranslationDictionary } from "@/utils/translations";

type StudyCalendarProps = {
  daily: readonly StudyDailyRecord[];
  monthKey: string;
  todayKey: string;
  selectedDate: string;
  onSelectedDateChange: (date: string) => void;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  language: Language;
  copy: TranslationDictionary["study"];
};

function heatClass(count: number): string {
  if (count >= 4) return "bg-red-800 dark:bg-red-400";
  if (count === 3) return "bg-red-600 dark:bg-red-600";
  if (count === 2) return "bg-red-400 dark:bg-red-800";
  if (count === 1) return "bg-red-200 dark:bg-red-950";
  return "bg-neutral-200 dark:bg-neutral-800";
}

function heatTextClass(count: number): string {
  if (count >= 4) return "text-white dark:text-neutral-950";
  if (count === 3) return "text-white";
  if (count >= 1) return "text-neutral-950 dark:text-white";
  return "text-neutral-700 dark:text-neutral-200";
}

export function StudyCalendar({
  daily,
  monthKey,
  todayKey,
  selectedDate,
  onSelectedDateChange,
  onPreviousMonth,
  onNextMonth,
  language,
  copy,
}: StudyCalendarProps) {
  const locale = language === "ja" ? "ja-JP" : "en-US";
  const dailyMap = new Map(daily.map((entry) => [entry.date, entry]));
  const dates = daysInMonth(monthKey);
  const leadingBlanks = monthStartWeekday(monthKey);
  const trailingBlanks = (7 - ((leadingBlanks + dates.length) % 7)) % 7;
  const weekdays = language === "ja" ? ["日", "月", "火", "水", "木", "金", "土"] : ["S", "M", "T", "W", "T", "F", "S"];
  const monthLabel = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${monthKey}-01T00:00:00Z`));

  return (
    <section className="rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 sm:p-6" aria-labelledby="study-calendar-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="study-calendar-title" className="text-lg font-black text-neutral-950 dark:text-white">{copy.calendar}</h2>
        <div className="flex items-center gap-2">
          <button type="button" className="grid size-9 place-items-center rounded-full border border-neutral-300 text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800" onClick={onPreviousMonth} aria-label={copy.previousMonth} title={copy.previousMonth}><ChevronLeft size={18} aria-hidden="true" /></button>
          <span className="min-w-24 text-center text-sm font-black tabular-nums text-neutral-950 dark:text-white sm:min-w-32 sm:text-base">{monthLabel}</span>
          <button type="button" className="grid size-9 place-items-center rounded-full border border-neutral-300 text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-default disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800" onClick={onNextMonth} disabled={monthKey >= todayKey.slice(0, 7)} aria-label={copy.nextMonth} title={copy.nextMonth}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-2">
        {weekdays.map((weekday, index) => <span key={`${weekday}-${index}`} className="pb-1 text-center text-[10px] font-black text-neutral-400 sm:text-xs" aria-hidden="true">{weekday}</span>)}
        {Array.from({ length: leadingBlanks }, (_, index) => <span key={`leading-${index}`} aria-hidden="true" />)}
        {dates.map((date) => {
          const record = dailyMap.get(date);
          const count = record?.focusSessions ?? 0;
          const future = date > todayKey;
          const label = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
          return (
            <button
              key={date}
              type="button"
              className={`flex h-10 min-w-0 flex-col items-center justify-center rounded-xl ring-offset-2 transition sm:h-14 lg:h-16 ${future ? "cursor-default bg-neutral-100 text-neutral-300 dark:bg-neutral-950 dark:text-neutral-700" : `${heatClass(count)} ${heatTextClass(count)}`} ${selectedDate === date ? "ring-2 ring-red-500" : future ? "" : "hover:ring-2 hover:ring-red-300"}`}
              disabled={future}
              aria-label={`${label}: ${count} ${copy.sessionsUnit}`}
              title={`${label}: ${count} ${copy.sessionsUnit}`}
              onClick={() => onSelectedDateChange(date)}
            >
              <span className="text-xs font-black tabular-nums sm:text-sm">{Number(date.slice(8, 10))}</span>
              <span className="mt-0.5 text-[9px] font-bold tabular-nums opacity-75 sm:text-[10px]">{count}</span>
            </button>
          );
        })}
        {Array.from({ length: trailingBlanks }, (_, index) => <span key={`trailing-${index}`} aria-hidden="true" />)}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] font-bold text-neutral-500 dark:text-neutral-400" aria-label="Activity intensity legend">
        <span>0</span>
        {[0, 1, 2, 3, 4].map((level) => <span key={level} className={`size-3 rounded-[3px] ${heatClass(level)}`} />)}
        <span>4+</span>
      </div>
    </section>
  );
}

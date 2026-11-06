import type { StudyDailyRecord } from "@/lib/studyProgressCore";
import type { Language, TranslationDictionary } from "@/utils/translations";

type StudyCalendarProps = {
  daily: readonly StudyDailyRecord[];
  year: number;
  todayKey: string;
  selectedDate: string;
  onSelectedDateChange: (date: string) => void;
  onPreviousYear: () => void;
  onNextYear: () => void;
  language: Language;
  copy: TranslationDictionary["study"];
};

function daysInYear(year: number): string[] {
  const dates: string[] = [];
  const cursor = new Date(Date.UTC(year, 0, 1));
  while (cursor.getUTCFullYear() === year) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

function heatClass(count: number): string {
  if (count >= 4) return "bg-red-800 dark:bg-red-400";
  if (count === 3) return "bg-red-600 dark:bg-red-600";
  if (count === 2) return "bg-red-400 dark:bg-red-800";
  if (count === 1) return "bg-red-200 dark:bg-red-950";
  return "bg-neutral-200 dark:bg-neutral-800";
}

export function StudyCalendar({
  daily,
  year,
  todayKey,
  selectedDate,
  onSelectedDateChange,
  onPreviousYear,
  onNextYear,
  language,
  copy,
}: StudyCalendarProps) {
  const locale = language === "ja" ? "ja-JP" : "en-US";
  const dailyMap = new Map(daily.map((entry) => [entry.date, entry]));
  const dates = daysInYear(year);
  const leadingBlanks = new Date(`${year}-01-01T00:00:00Z`).getUTCDay();
  const weekdays = language === "ja" ? ["日", "月", "火", "水", "木", "金", "土"] : ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <section className="rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 sm:p-6" aria-labelledby="study-calendar-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="study-calendar-title" className="text-lg font-black text-neutral-950 dark:text-white">{copy.calendar}</h2>
        <div className="flex items-center gap-2">
          <button type="button" className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-bold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800" onClick={onPreviousYear} aria-label={copy.previousYear}>{copy.previousYear}</button>
          <span className="min-w-16 text-center font-black tabular-nums text-neutral-950 dark:text-white">{year}</span>
          <button type="button" className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-bold text-neutral-700 hover:bg-neutral-100 disabled:cursor-default disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800" onClick={onNextYear} disabled={year >= Number(todayKey.slice(0, 4))} aria-label={copy.nextYear}>{copy.nextYear}</button>
        </div>
      </div>
      <div className="mt-5 flex min-w-0 gap-2 overflow-x-auto pb-2">
        <div className="grid shrink-0 grid-rows-7 gap-1 text-[10px] font-bold text-neutral-400" aria-hidden="true">
          {weekdays.map((weekday, index) => <span key={`${weekday}-${index}`} className="grid size-3 place-items-center">{weekday}</span>)}
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1">
          {Array.from({ length: leadingBlanks }, (_, index) => <span key={`blank-${index}`} className="size-3" aria-hidden="true" />)}
          {dates.map((date) => {
            const record = dailyMap.get(date);
            const count = record?.focusSessions ?? 0;
            const future = date > todayKey;
            const label = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
            return (
              <button
                key={date}
                type="button"
                className={`size-3 rounded-[3px] ring-offset-1 transition ${future ? "cursor-default bg-transparent" : heatClass(count)} ${selectedDate === date ? "ring-2 ring-red-500" : "hover:ring-2 hover:ring-red-300"}`}
                disabled={future}
                aria-label={`${label}: ${count} ${copy.sessionsUnit}`}
                title={`${label}: ${count} ${copy.sessionsUnit}`}
                onClick={() => onSelectedDateChange(date)}
              />
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] font-bold text-neutral-500 dark:text-neutral-400" aria-label="Activity intensity legend">
        <span>0</span>
        {[0, 1, 2, 3, 4].map((level) => <span key={level} className={`size-3 rounded-[3px] ${heatClass(level)}`} />)}
        <span>4+</span>
      </div>
    </section>
  );
}

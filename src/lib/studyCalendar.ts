const MONTH_KEY_PATTERN = /^(\d{4})-(\d{2})$/;

function parseMonthKey(monthKey: string): { year: number; month: number } {
  const match = MONTH_KEY_PATTERN.exec(monthKey);
  if (!match) throw new RangeError("Invalid calendar month.");
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1000 || year > 9999 || month < 1 || month > 12) {
    throw new RangeError("Invalid calendar month.");
  }
  return { year, month };
}

export function shiftMonthKey(monthKey: string, months: number): string {
  if (!Number.isInteger(months)) throw new RangeError("Invalid month offset.");
  const { year, month } = parseMonthKey(monthKey);
  const shifted = new Date(Date.UTC(year, month - 1 + months, 1));
  return shifted.toISOString().slice(0, 7);
}

export function daysInMonth(monthKey: string): string[] {
  const { year, month } = parseMonthKey(monthKey);
  const dayCount = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from(
    { length: dayCount },
    (_, index) => `${monthKey}-${String(index + 1).padStart(2, "0")}`,
  );
}

export function monthStartWeekday(monthKey: string): number {
  const { year, month } = parseMonthKey(monthKey);
  return new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
}

export function dateKeyForMonth(
  monthKey: string,
  preferredDay: number,
  maximumDateKey?: string,
): string {
  const dates = daysInMonth(monthKey);
  const day = Number.isInteger(preferredDay)
    ? Math.min(Math.max(preferredDay, 1), dates.length)
    : 1;
  const candidate = dates[day - 1];
  if (maximumDateKey?.startsWith(`${monthKey}-`) && candidate > maximumDateKey) {
    return maximumDateKey;
  }
  return candidate;
}

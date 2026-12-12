import { addDays, fmtDate, isValidDate, monday, monthMondays } from './date';

// An inclusive range of ISO dates. Either end may be '' (open-ended); both '' means "any date".
export type DateRange = { from: string; to: string };
export const EMPTY_RANGE: DateRange = { from: '', to: '' };

export const inRange = (date: string, { from, to }: DateRange) => (!from || date >= from) && (!to || date <= to);

/** Next range after a calendar click: the first click starts a range, the second closes it (in either order). */
export function pickDay(draft: DateRange, day: string): { range: DateRange; done: boolean } {
  if (!draft.from || draft.to) return { range: { from: day, to: '' }, done: false };
  return day < draft.from ? { range: { from: day, to: draft.from }, done: true } : { range: { from: draft.from, to: day }, done: true };
}

export function formatRange({ from, to }: DateRange): string {
  if (!from && !to) return '';
  if (from && to && from === to) return fmtDate(from);
  if (from && to) {
    const sameYear = from.slice(0, 4) === to.slice(0, 4);
    return `${fmtDate(from, sameYear ? { month: 'short', day: 'numeric' } : undefined)} – ${fmtDate(to)}`;
  }
  return from ? `From ${fmtDate(from)}` : `Until ${fmtDate(to)}`;
}

const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;
const monthEnd = (iso: string) => addDays(monthStart(addDays(monthStart(iso), 32)), -1);

/** Quick choices shown beside the calendar, relative to `today`. Weeks start on Monday, matching the reports. */
export function rangePresets(today: string): { label: string; range: DateRange }[] {
  const lastMonth = addDays(monthStart(today), -1);
  return [
    { label: 'Today', range: { from: today, to: today } },
    { label: 'This week', range: { from: monday(today), to: addDays(monday(today), 6) } },
    { label: 'Last week', range: { from: addDays(monday(today), -7), to: addDays(monday(today), -1) } },
    { label: 'Last 30 days', range: { from: addDays(today, -29), to: today } },
    { label: 'This month', range: { from: monthStart(today), to: monthEnd(today) } },
    { label: 'Last month', range: { from: monthStart(lastMonth), to: lastMonth } },
    { label: 'This year', range: { from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` } },
    { label: 'All time', range: EMPTY_RANGE }
  ];
}

/** A problem with a typed range, or null. Either end may be blank (open-ended). */
export function rangeProblem({ from, to }: DateRange): string | null {
  if (from && !isValidDate(from)) return 'Enter a valid start date.';
  if (to && !isValidDate(to)) return 'Enter a valid end date.';
  if (from && to && to < from) return 'The end date is before the start date.';
  return null;
}

export const sameRange = (a: DateRange, b: DateRange) => a.from === b.from && a.to === b.to;

/**
 * A reporting month as dates: the weeks whose Monday falls in the month, Monday to Sunday (the reports' rule). A month
 * whose first Monday is late still starts on that Monday, so totals match the Monthly report exactly.
 */
export function reportMonthRange(month: string): DateRange {
  const mondays = monthMondays(month);
  return { from: mondays[0], to: addDays(mondays[mondays.length - 1], 6) };
}

export type RangeBucket = { id: string; label: string; from: string; to: string; unit: 'day' | 'week' | 'month' };

/**
 * Splits a range into chart buckets: days up to two weeks, Monday-based weeks up to 26 weeks, months beyond. Open ends
 * take the first or last date in `dates` (or `today` when there are none).
 */
export function rangeBuckets(range: DateRange, dates: readonly string[], today: string): RangeBucket[] {
  const sorted = [...dates].sort();
  const from = range.from || sorted[0] || today;
  const to = range.to || (sorted.length ? sorted[sorted.length - 1] : today);
  if (to < from) return [];
  const days = Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000) + 1;
  const buckets: RangeBucket[] = [];
  if (days <= 14) {
    for (let day = from; day <= to; day = addDays(day, 1)) buckets.push({ id: day, label: fmtDate(day, { weekday: 'short', day: 'numeric' }), from: day, to: day, unit: 'day' });
  } else if (days <= 26 * 7) {
    for (let week = monday(from); week <= to; week = addDays(week, 7)) buckets.push({ id: week, label: fmtDate(week, { month: 'short', day: 'numeric' }), from: week < from ? from : week, to: addDays(week, 6) > to ? to : addDays(week, 6), unit: 'week' });
  } else {
    for (let month = from.slice(0, 7); month <= to.slice(0, 7); month = addDays(`${month}-28`, 7).slice(0, 7)) {
      const start = `${month}-01`; const end = addDays(`${addDays(`${month}-28`, 7).slice(0, 7)}-01`, -1);
      buckets.push({ id: month, label: fmtDate(start, { month: 'short', year: '2-digit' }), from: start < from ? from : start, to: end > to ? to : end, unit: 'month' });
    }
  }
  return buckets;
}

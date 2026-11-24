import { addDays, fmtDate, monday } from './date';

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
    { label: 'This year', range: { from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` } }
  ];
}

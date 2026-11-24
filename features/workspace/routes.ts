import { addDays, isValidDate, monday } from './lib/date';

// URL scheme. The page is the first path segment; report periods are a second segment so the server already
// knows the full view (no search params, no client-only state), and Back, refresh and bookmarks restore it.
//   /                      overview
//   /daily                 daily log
//   /weekly[/YYYY-MM-DD]   week (any day; normalised to its Monday)
//   /monthly[/YYYY-MM]     month
//   /yearly[/YYYY]         year
//   /projects /settings /guide
export type Page = 'overview' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'projects' | 'settings' | 'guide';
export type ReportPage = 'weekly' | 'monthly' | 'yearly';
export type Route = { page: Page; period?: string };

export const PAGES: readonly Page[] = ['overview', 'daily', 'weekly', 'monthly', 'yearly', 'projects', 'settings', 'guide'];
export const TITLES: Record<Page, string> = { overview: 'Work overview', daily: 'Daily work log', weekly: 'Weekly report', monthly: 'Monthly report', yearly: 'Year overview', projects: 'Projects', settings: 'Settings & data', guide: 'Getting started' };

const isReportPage = (page: Page): page is ReportPage => page === 'weekly' || page === 'monthly' || page === 'yearly';
const isMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
const isYear = (value: string) => /^\d{4}$/.test(value);

/** Validates and normalises a period for a report page; returns null when it isn't a valid value. */
export function normalizePeriod(page: ReportPage, value: string): string | null {
  if (page === 'weekly') return isValidDate(value) ? monday(value) : null;
  if (page === 'monthly') return isMonth(value) ? value : null;
  return isYear(value) ? value : null;
}

/** Path segments (as Next.js gives them to an optional catch-all) to a route; null means "not found". */
export function parseSegments(segments: readonly string[] | undefined): Route | null {
  const [first, second, ...rest] = segments ?? [];
  if (first === undefined) return { page: 'overview' };
  if (rest.length || first === 'overview' || !(PAGES as readonly string[]).includes(first)) return null;
  const page = first as Page;
  if (second === undefined) return { page };
  if (!isReportPage(page)) return null;
  const period = normalizePeriod(page, decodeURIComponent(second));
  return period ? { page, period } : null;
}

/** A pathname (from usePathname) to a route; null means "not found". */
export const parsePath = (pathname: string): Route | null => parseSegments(pathname.split('/').filter(Boolean));

/** Builds the URL for a page, with an optional report period. Invalid periods are dropped rather than encoded. */
export function hrefFor(page: Page, period?: string): string {
  if (page === 'overview') return '/';
  const normalized = period !== undefined && isReportPage(page) ? normalizePeriod(page, period) : null;
  return normalized ? `/${page}/${normalized}` : `/${page}`;
}

/** Carries the selected period across report tabs: a week becomes its report month, a month its year. */
export function periodForTab(from: Route, to: ReportPage, today: string): string {
  const week = from.page === 'weekly' && from.period ? from.period : monday(today);
  const month = from.page === 'monthly' && from.period ? from.period : monday(week).slice(0, 7);
  const year = from.page === 'yearly' && from.period ? from.period : month.slice(0, 4);
  if (to === 'weekly') return from.page === 'monthly' && from.period ? firstMondayOf(month) : from.page === 'yearly' && from.period ? firstMondayOf(`${year}-01`) : week;
  if (to === 'monthly') return from.page === 'yearly' && from.period ? `${year}-01` : month;
  return year;
}

function firstMondayOf(month: string): string {
  const first = `${month}-01`;
  const start = monday(first);
  // A week belongs to the month of its Monday, so the month's first report week starts on its first Monday.
  return start.slice(0, 7) === month ? start : addDays(start, 7);
}

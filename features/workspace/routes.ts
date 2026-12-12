import { isValidDate, monday } from './lib/date';
import { EMPTY_RANGE, rangeProblem, type DateRange } from './lib/dateRange';

// URL scheme. The path identifies the page and its period or mode, so Back, refresh and bookmarks restore the view.
//   /                         overview
//   /daily[/YYYY-MM-DD]       one day of the daily log (defaults to today)
//   /daily/attention[/YYYY-MM-DD]   open tasks, with an optional day to return to
//   /weekly[/YYYY-MM-DD]      week report (any day; normalised to its Monday)
//   /monthly[/YYYY-MM]        month report
//   /yearly[/YYYY]            year report
//   /week-plan[/YYYY-MM-DD]   week action plan (normalised to its Monday)
//   /month-plan[/YYYY-MM]     month action plan
//   /range[/FROM..TO | /all]  custom date-range report (defaults to this calendar month; either end may be blank)
//   /projects                 project list
//   /projects/<id>            one project's board (milestones and task cards)
//   /trash /settings /guide
export type Page = 'overview' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'range' | 'week-plan' | 'month-plan' | 'projects' | 'project' | 'trash' | 'settings' | 'guide';
export type PeriodPage = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'week-plan' | 'month-plan';
export type ReportPage = 'weekly' | 'monthly' | 'yearly' | 'range';
export type PlanPage = 'week-plan' | 'month-plan';
export type Route = { page: Page; period?: string; attentionOnly?: true; range?: DateRange; projectId?: string };

// First URL segments. A project board lives under /projects/<id>, so 'project' isn't one.
export const PAGES: readonly Page[] = ['overview', 'daily', 'weekly', 'monthly', 'yearly', 'range', 'week-plan', 'month-plan', 'projects', 'trash', 'settings', 'guide'];
export const TITLES: Record<Page, string> = { overview: 'Work overview', daily: 'Daily work log', weekly: 'Weekly report', monthly: 'Monthly report', yearly: 'Year overview', range: 'Custom range report', project: 'Project board', 'week-plan': 'Week action plan', 'month-plan': 'Month action plan', projects: 'Projects', trash: 'Recycle Bin', settings: 'Settings & data', guide: 'How it works' };
/** The header's section label: the sidebar item a page lives under, so the two always read the same. */
export const SECTIONS: Record<Page, string> = { overview: 'Overview', daily: 'Daily log', weekly: 'Reports', monthly: 'Reports', yearly: 'Reports', range: 'Reports', project: 'Projects', 'week-plan': 'Action plans', 'month-plan': 'Action plans', projects: 'Projects', trash: 'Recycle Bin', settings: 'Settings & data', guide: 'How it works' };

const PERIOD_KIND: Record<PeriodPage, 'day' | 'week' | 'month' | 'year'> = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year', 'week-plan': 'week', 'month-plan': 'month' };
export const isPeriodPage = (page: Page): page is PeriodPage => page in PERIOD_KIND;
const isMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
const isYear = (value: string) => /^\d{4}$/.test(value);

/** Validates and normalises a period for a page; returns null when it isn't a valid value. */
export function normalizePeriod(page: PeriodPage, value: string): string | null {
  const kind = PERIOD_KIND[page];
  if (kind === 'day') return isValidDate(value) ? value : null;
  if (kind === 'week') return isValidDate(value) ? monday(value) : null;
  if (kind === 'month') return isMonth(value) ? value : null;
  return isYear(value) ? value : null;
}

/** Path segments (as Next.js gives them to an optional catch-all) to a route; null means "not found". */
export function parseSegments(segments: readonly string[] | undefined): Route | null {
  const [first, second, ...rest] = segments ?? [];
  if (first === undefined) return { page: 'overview' };
  if (first === 'daily' && second === 'attention') {
    const [day] = rest;
    if (rest.length > 1 || (day !== undefined && !isValidDate(day))) return null;
    return day ? { page: 'daily', period: day, attentionOnly: true } : { page: 'daily', attentionOnly: true };
  }
  if (rest.length || first === 'overview' || !(PAGES as readonly string[]).includes(first)) return null;
  if (first === 'projects' && second !== undefined) {
    let id = '';
    try { id = decodeURIComponent(second); } catch { return null; }
    // Ids come from the workspace (generated, or from an older backup), so any non-empty value up to the schema's limit.
    return id.length >= 1 && id.length <= 120 ? { page: 'project', projectId: id } : null;
  }
  if (first === 'range') {
    if (second === undefined) return { page: 'range' };
    const range = parseRangeSegment(decodeURIComponent(second));
    return range ? { page: 'range', range } : null;
  }
  const page = first as Page;
  if (second === undefined) return { page };
  if (!isPeriodPage(page)) return null;
  const period = normalizePeriod(page, decodeURIComponent(second));
  return period ? { page, period } : null;
}

/** A pathname (from usePathname) to a route; null means "not found". */
export const parsePath = (pathname: string): Route | null => parseSegments(pathname.split('/').filter(Boolean));

/** "2026-12-01..2026-12-31", "2026-12-01..", "..2026-12-31" or "all" to a range; null when invalid. */
export function parseRangeSegment(value: string): DateRange | null {
  if (value === 'all') return EMPTY_RANGE;
  const match = value.match(/^(\d{4}-\d{2}-\d{2})?\.\.(\d{4}-\d{2}-\d{2})?$/);
  if (!match || (!match[1] && !match[2])) return null;
  const range = { from: match[1] ?? '', to: match[2] ?? '' };
  return rangeProblem(range) ? null : range;
}

export const rangeHref = (range: DateRange) => (!range.from && !range.to ? '/range/all' : `/range/${range.from}..${range.to}`);
export const projectHref = (id: string) => `/projects/${encodeURIComponent(id)}`;

/** Builds the URL for a page, with an optional report period. Invalid periods are dropped rather than encoded. */
export function hrefFor(page: Page, period?: string): string {
  if (page === 'overview') return '/';
  if (page === 'project') return period ? projectHref(period) : '/projects';
  const normalized = period !== undefined && isPeriodPage(page) ? normalizePeriod(page, period) : null;
  return normalized ? `/${page}/${normalized}` : `/${page}`;
}

export function dailyAttentionHref(day?: string): string {
  return day && isValidDate(day) ? `/daily/attention/${day}` : '/daily/attention';
}

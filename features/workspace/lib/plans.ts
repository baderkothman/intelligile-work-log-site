import type { PlanItem } from '../model';
import { addDays } from './date';

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 } as const;

export const isOverdue = (item: PlanItem, today: string) => item.status !== 'Done' && item.dueDate !== '' && item.dueDate < today;

/** Open work first, then by due date (undated last), then by priority. Finished items sink to the bottom. */
export function sortPlan(items: readonly PlanItem[]): PlanItem[] {
  return [...items].sort((a, b) => Number(a.status === 'Done') - Number(b.status === 'Done')
    || (a.dueDate || '9999').localeCompare(b.dueDate || '9999')
    || PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
}

export function planProgress(items: readonly PlanItem[], today: string) {
  const done = items.filter(item => item.status === 'Done').length;
  return { total: items.length, done, open: items.length - done, overdue: items.filter(item => isOverdue(item, today)).length, percent: items.length ? Math.round(done / items.length * 100) : 0 };
}

/** The period before `period`: a week's Monday minus 7 days, or the previous YYYY-MM. */
export function previousPeriod(kind: 'week' | 'month', period: string): string {
  if (kind === 'week') return addDays(period, -7);
  const [year, month] = period.split('-').map(Number);
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
}
export function nextPeriod(kind: 'week' | 'month', period: string): string {
  if (kind === 'week') return addDays(period, 7);
  const [year, month] = period.split('-').map(Number);
  return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`;
}

/**
 * Unfinished items from the previous plan that aren't already in this one (matched by action text), as new items.
 * Their due dates are dropped: a date from the last period would only make them look overdue.
 */
export function carryOver(previous: readonly PlanItem[], current: readonly PlanItem[], makeId: () => string): PlanItem[] {
  const existing = new Set(current.map(item => item.action.trim().toLowerCase()));
  return previous.filter(item => item.status !== 'Done' && !existing.has(item.action.trim().toLowerCase())).map(item => ({ ...item, id: makeId(), dueDate: '' }));
}

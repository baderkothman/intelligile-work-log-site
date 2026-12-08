import type { MonthlyReport, PlanItem, WeeklyReport, Workspace } from '../model';
import { addDays, fmtDate } from './date';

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

// ---- Plans in the reports ----
// A week's plan is reviewed in that week's meeting (deck slide 2) and is "next week's actions" in the week before
// (slide 8). A month's plan is the "Focus for next month" of the month before. Report inputs typed by hand win.

type ReportAction = WeeklyReport['actions'][number];
type ReportPriority = MonthlyReport['priorities'][number];
const shortDate = (iso: string) => (iso ? fmtDate(iso, { day: 'numeric', month: 'short' }) : '');

/** A plan item's status in the meeting deck's words (Done · In progress · Delayed · Cancelled). */
export function deckStatus(item: PlanItem, today: string) {
  if (item.status === 'Done') return 'Done';
  if (isOverdue(item, today)) return 'Delayed';
  return item.status;
}

/** Plan items as report action rows: `review` carries each status, `next` only open items with their priority. */
export function planToActions(items: readonly PlanItem[], projectName: (id: string) => string, today: string, use: 'review' | 'next'): ReportAction[] {
  return sortPlan(items).filter(item => use === 'review' || item.status !== 'Done').map(item => ({
    id: `plan-${item.id}`, action: item.action, project: item.projectId ? projectName(item.projectId) : '', dueDate: shortDate(item.dueDate),
    status: use === 'review' ? deckStatus(item, today) : '', priority: use === 'next' ? item.priority : '', comment: item.notes, owner: ''
  }));
}

/** Open plan items as the monthly report's "Focus for next month" rows. */
export function planToPriorities(items: readonly PlanItem[], projectName: (id: string) => string): ReportPriority[] {
  return sortPlan(items).filter(item => item.status !== 'Done').map(item => ({ id: `plan-${item.id}`, project: item.projectId ? projectName(item.projectId) : '', priority: item.action, targetDate: shortDate(item.dueDate), estimatedHours: '' }));
}

export type PlanScope = 'weekly' | 'monthly';
export type OrphanPlanProject = { projectId: string; items: { scope: PlanScope; period: string; item: PlanItem }[] };

/**
 * Plan items whose project isn't in the workspace (from an old or hand-edited backup, or a restored action), grouped by
 * the missing project id. The app never drops or unlinks these itself: the person decides (create, link or restore).
 * Recycle Bin entries are left out; they are checked when restored.
 */
export function findOrphanPlanProjects(workspace: Pick<Workspace, 'projects' | 'plans'>): OrphanPlanProject[] {
  const known = new Set(workspace.projects.map(project => project.id));
  const groups = new Map<string, OrphanPlanProject>();
  for (const scope of ['weekly', 'monthly'] as const) {
    for (const [period, items] of Object.entries(workspace.plans[scope])) {
      for (const item of items) {
        if (!item.projectId || known.has(item.projectId)) continue;
        const group = groups.get(item.projectId) ?? { projectId: item.projectId, items: [] };
        group.items.push({ scope, period, item });
        groups.set(item.projectId, group);
      }
    }
  }
  return [...groups.values()];
}

/** Moves every weekly and monthly plan item from one project id to another; everything else is untouched. */
export function relinkPlanProject<T extends Pick<Workspace, 'plans'>>(workspace: T, fromId: string, toId: string): T {
  const relink = (byPeriod: Record<string, PlanItem[]>) => Object.fromEntries(Object.entries(byPeriod).map(([period, items]) => [period, items.map(item => (item.projectId === fromId ? { ...item, projectId: toId } : item))]));
  return { ...workspace, plans: { ...workspace.plans, weekly: relink(workspace.plans.weekly), monthly: relink(workspace.plans.monthly) } };
}

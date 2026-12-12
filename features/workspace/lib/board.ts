import type { Milestone, ProjectTask, TaskStatus, WorkLog, Workspace } from '../model';
import { isDone, loggedMinutes } from './hours';

// Project boards. A project's milestones are its columns, in workspace order, plus a "No milestone" column (id '') for
// cards not yet placed. Cards keep their workspace order within a column, so moving one is a splice of `tasks`.

export const NO_MILESTONE = '';
export type BoardColumn = { id: string; milestone: Milestone | null; tasks: ProjectTask[] };

/** The board for a project: "No milestone" first (only when it holds cards, or the project has no milestones yet). */
export function boardColumns(workspace: Pick<Workspace, 'milestones' | 'tasks'>, projectId: string): BoardColumn[] {
  const milestones = workspace.milestones.filter(item => item.projectId === projectId);
  const tasks = workspace.tasks.filter(task => task.projectId === projectId);
  const known = new Set(milestones.map(item => item.id));
  const loose = tasks.filter(task => !known.has(task.milestoneId));
  const columns = milestones.map(milestone => ({ id: milestone.id, milestone, tasks: tasks.filter(task => task.milestoneId === milestone.id) }));
  return loose.length || !milestones.length ? [{ id: NO_MILESTONE, milestone: null, tasks: loose }, ...columns] : columns;
}

/**
 * Moves a card to a column and position. Only its milestone and its place in the list change: status, title, estimate,
 * project and every logged entry stay exactly as they were. `toIndex` counts cards in the target column.
 */
export function moveTask<T extends Pick<Workspace, 'milestones' | 'tasks'>>(workspace: T, taskId: string, toMilestoneId: string, toIndex: number): T {
  const task = workspace.tasks.find(item => item.id === taskId);
  if (!task) throw new Error('That task no longer exists.');
  if (toMilestoneId !== NO_MILESTONE && !workspace.milestones.some(item => item.id === toMilestoneId && item.projectId === task.projectId)) throw new Error('That milestone no longer exists.');
  const moved = { ...task, milestoneId: toMilestoneId };
  const rest = workspace.tasks.filter(item => item.id !== taskId);
  const knownMilestones = new Set(workspace.milestones.filter(item => item.projectId === task.projectId).map(item => item.id));
  const inColumn = (item: ProjectTask) => item.projectId === task.projectId && (toMilestoneId === NO_MILESTONE ? !knownMilestones.has(item.milestoneId) : item.milestoneId === toMilestoneId);
  const column = rest.filter(inColumn);
  const index = Math.max(0, Math.min(toIndex, column.length));
  // Insert before the card now at that position in the column, or after the column's last card (or at the end).
  const anchor = column[index];
  const at = anchor ? rest.indexOf(anchor) : column.length ? rest.indexOf(column[column.length - 1]) + 1 : rest.length;
  return { ...workspace, tasks: [...rest.slice(0, at), moved, ...rest.slice(at)] };
}

/** Moves a milestone column left (-1) or right (+1) among its project's milestones. */
export function moveMilestone<T extends Pick<Workspace, 'milestones'>>(workspace: T, milestoneId: string, step: -1 | 1): T {
  const milestone = workspace.milestones.find(item => item.id === milestoneId);
  if (!milestone) throw new Error('That milestone no longer exists.');
  const siblings = workspace.milestones.filter(item => item.projectId === milestone.projectId);
  const target = siblings[siblings.indexOf(milestone) + step];
  if (!target) return workspace;
  const milestones = [...workspace.milestones];
  const a = milestones.indexOf(milestone); const b = milestones.indexOf(target);
  [milestones[a], milestones[b]] = [milestones[b], milestones[a]];
  return { ...workspace, milestones };
}

/** Counted minutes logged against a card (Not started entries aren't counted, as everywhere else). */
export const taskLoggedMinutes = (logs: readonly WorkLog[], taskId: string) => logs.reduce((sum, log) => sum + (log.taskId === taskId ? loggedMinutes(log) : 0), 0);

export function boardProgress(tasks: readonly ProjectTask[], logs: readonly WorkLog[]) {
  const ids = new Set(tasks.map(task => task.id));
  const done = tasks.filter(task => task.status === 'Done').length;
  return {
    total: tasks.length, done, percent: tasks.length ? Math.round(done / tasks.length * 100) : 0,
    loggedMinutes: logs.reduce((sum, log) => sum + (log.taskId && ids.has(log.taskId) ? loggedMinutes(log) : 0), 0),
    estimateMinutes: tasks.reduce((sum, task) => sum + task.estimateMinutes, 0)
  };
}

export const isMilestoneOverdue = (milestone: Milestone, tasks: readonly ProjectTask[], today: string) =>
  milestone.dueDate !== '' && milestone.dueDate < today && tasks.some(task => task.milestoneId === milestone.id && task.status !== 'Done');

/**
 * A card's status after it is used. Starting a timer or logging time moves To do to In progress; logging an entry whose
 * status is Done finishes the card. A finished card that gets more time stays Done, and nothing ever moves a card back.
 */
export function statusAfterUse(current: TaskStatus, logStatus?: string): TaskStatus {
  if (logStatus !== undefined && isDone(logStatus)) return 'Done';
  return current === 'To do' ? 'In progress' : current;
}

/** Applies `statusAfterUse` to one card, if it still exists. */
export function markTaskUsed<T extends Pick<Workspace, 'tasks'>>(workspace: T, taskId: string | undefined, logStatus?: string): T {
  if (!taskId || !workspace.tasks.some(task => task.id === taskId)) return workspace;
  return { ...workspace, tasks: workspace.tasks.map(task => (task.id === taskId ? { ...task, status: statusAfterUse(task.status, logStatus) } : task)) };
}

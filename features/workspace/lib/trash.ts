import { MILESTONE_LIMIT, PLAN_LIMIT, TASK_LIMIT, TRASH_LIMIT, TRASH_RETENTION_MS, type Milestone, type Project, type ProjectTask, type TrashItem, type WorkLog, type Workspace } from '../model';

// The Recycle Bin. A deleted record leaves its collection and sits in `workspace.trash` for 72 hours. Because the bin
// is part of the workspace, every total, chart, search and export already ignores it, and it survives restarts.

export type TrashKind = TrashItem['kind'];
export const TRASH_KIND_LABEL: Record<TrashKind, string> = { log: 'Daily log entry', project: 'Project', plan: 'Action plan item', milestone: 'Milestone', task: 'Board task' };

export const expiresAt = (item: Pick<TrashItem, 'deletedAt'>) => item.deletedAt + TRASH_RETENTION_MS;
export const remainingMs = (item: Pick<TrashItem, 'deletedAt'>, now: number) => expiresAt(item) - now;
export const isExpired = (item: Pick<TrashItem, 'deletedAt'>, now: number) => remainingMs(item, now) <= 0;

/** "2 days 5 h left", "3 h 12 min left", "8 min left". */
export function formatRemaining(ms: number) {
  if (ms <= 0) return 'Expired';
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  const days = Math.floor(minutes / 1440); const hours = Math.floor((minutes % 1440) / 60); const mins = minutes % 60;
  if (days) return `${days} day${days === 1 ? '' : 's'} ${hours} h left`;
  if (hours) return `${hours} h ${mins} min left`;
  return `${mins} min left`;
}

/** Permanently drops what has expired. Returns the same object when nothing has, so callers can skip a save. */
export function purgeExpired(workspace: Workspace, now: number): Workspace {
  if (!workspace.trash.some(item => isExpired(item, now))) return workspace;
  return { ...workspace, trash: workspace.trash.filter(item => !isExpired(item, now)) };
}

const addToTrash = (workspace: Workspace, item: TrashItem): Workspace => {
  if (workspace.trash.length >= TRASH_LIMIT) throw new Error('The Recycle Bin is full. Restore or wait for expired items to be removed first.');
  return { ...workspace, trash: [item, ...workspace.trash] };
};

export function trashLog(workspace: Workspace, id: string, now: number, trashId: string): Workspace {
  const log = workspace.logs.find(item => item.id === id);
  if (!log) throw new Error('That entry no longer exists.');
  return addToTrash({ ...workspace, logs: workspace.logs.filter(item => item.id !== id) }, { id: trashId, kind: 'log', label: log.task, deletedAt: now, log });
}

export function trashProject(workspace: Workspace, id: string, now: number, trashId: string): Workspace {
  const project = workspace.projects.find(item => item.id === id);
  if (!project) throw new Error('That project no longer exists.');
  if (workspace.logs.some(log => log.projectId === id)) throw new Error('Cannot delete a project with logged tasks. Reassign them first.');
  const planned = [...Object.values(workspace.plans.weekly), ...Object.values(workspace.plans.monthly)].flat().filter(item => item.projectId === id).length;
  if (planned) throw new Error(`Cannot delete a project used by ${planned} action plan item${planned === 1 ? '' : 's'}. Remove or reassign them first.`);
  // The board goes with the project, and comes back with it.
  const milestones = workspace.milestones.filter(item => item.projectId === id);
  const tasks = workspace.tasks.filter(item => item.projectId === id);
  return addToTrash({ ...workspace, projects: workspace.projects.filter(item => item.id !== id), milestones: workspace.milestones.filter(item => item.projectId !== id), tasks: workspace.tasks.filter(item => item.projectId !== id) },
    { id: trashId, kind: 'project', label: project.name, deletedAt: now, project, milestones, tasks });
}

/** A milestone goes to the bin with the cards in its column; restoring it brings them back. */
export function trashMilestone(workspace: Workspace, id: string, now: number, trashId: string): Workspace {
  const milestone = workspace.milestones.find(item => item.id === id);
  if (!milestone) throw new Error('That milestone no longer exists.');
  const tasks = workspace.tasks.filter(task => task.projectId === milestone.projectId && task.milestoneId === id);
  return addToTrash({ ...workspace, milestones: workspace.milestones.filter(item => item.id !== id), tasks: workspace.tasks.filter(task => !tasks.includes(task)) },
    { id: trashId, kind: 'milestone', label: milestone.name, deletedAt: now, milestone, tasks });
}

/** A card's logged entries stay in the daily log (they are real work); they simply lose the link until it's restored. */
export function trashTask(workspace: Workspace, id: string, now: number, trashId: string): Workspace {
  const task = workspace.tasks.find(item => item.id === id);
  if (!task) throw new Error('That task no longer exists.');
  return addToTrash({ ...workspace, tasks: workspace.tasks.filter(item => item.id !== id) }, { id: trashId, kind: 'task', label: task.title, deletedAt: now, task });
}

export function trashPlanItem(workspace: Workspace, scope: 'weekly' | 'monthly', period: string, itemId: string, now: number, trashId: string): Workspace {
  const items = workspace.plans[scope][period] ?? [];
  const item = items.find(entry => entry.id === itemId);
  if (!item) throw new Error('That action no longer exists.');
  const remaining = items.filter(entry => entry.id !== itemId);
  const plans = { ...workspace.plans, [scope]: { ...workspace.plans[scope] } };
  if (remaining.length) plans[scope][period] = remaining; else delete plans[scope][period];
  return addToTrash({ ...workspace, plans }, { id: trashId, kind: 'plan', label: item.action, deletedAt: now, scope, period, item });
}

/**
 * Puts one item back, or throws a message saying why it can't be (expired, name or code now taken, project or category
 * gone, plan full). Nothing changes when it throws.
 */
export function restoreFromTrash(workspace: Workspace, trashId: string, now: number): { workspace: Workspace; note?: string } {
  const entry = workspace.trash.find(item => item.id === trashId);
  if (!entry) throw new Error('That item is no longer in the Recycle Bin.');
  if (isExpired(entry, now)) throw new Error(`"${entry.label}" has been in the Recycle Bin for more than 72 hours and can't be restored.`);
  const rest = { ...workspace, trash: workspace.trash.filter(item => item.id !== trashId) };

  if (entry.kind === 'log') return { workspace: restoreLog(rest, entry.log, workspace.trash) };
  if (entry.kind === 'project') return { workspace: restoreBoard(restoreProject(rest, entry.project), entry.milestones, entry.tasks, entry.project.name) };
  if (entry.kind === 'milestone') return restoreMilestone(rest, entry, workspace.trash);
  if (entry.kind === 'task') return restoreTask(rest, entry.task, workspace.trash);
  return restorePlanItem(rest, entry);
}

function restoreLog(workspace: Workspace, log: WorkLog, trash: readonly TrashItem[]): Workspace {
  if (workspace.logs.some(item => item.id === log.id)) throw new Error('That entry is already back.');
  if (!workspace.projects.some(project => project.id === log.projectId)) {
    const inBin = trash.find(item => item.kind === 'project' && item.project.id === log.projectId);
    throw new Error(inBin ? `Can't restore "${log.task}": its project "${inBin.label}" is in the Recycle Bin. Restore the project first.` : `Can't restore "${log.task}": its project was deleted.`);
  }
  if (!workspace.categories.includes(log.category)) throw new Error(`Can't restore "${log.task}": the category "${log.category}" was removed. Add it again in Settings first.`);
  if (!workspace.statuses.includes(log.status)) throw new Error(`Can't restore "${log.task}": the status "${log.status}" was removed. Add it again in Settings first.`);
  return { ...workspace, logs: [...workspace.logs, log] };
}

function restoreProject(workspace: Workspace, project: Project): Workspace {
  if (workspace.projects.some(item => item.id === project.id)) throw new Error('That project is already back.');
  if (workspace.projects.some(item => item.name.trim().toLowerCase() === project.name.trim().toLowerCase())) throw new Error(`Can't restore "${project.name}": another project now has that name. Rename that project first.`);
  if (project.code && workspace.projects.some(item => item.code.trim().toUpperCase() === project.code.trim().toUpperCase())) throw new Error(`Can't restore "${project.name}": another project now uses the code ${project.code}. Change that code first.`);
  return { ...workspace, projects: [...workspace.projects, project] };
}

const projectMissing = (workspace: Workspace, projectId: string, trash: readonly TrashItem[], what: string) => {
  if (workspace.projects.some(project => project.id === projectId)) return null;
  const inBin = trash.find(item => item.kind === 'project' && item.project.id === projectId);
  return inBin ? `Can't restore "${what}": its project "${inBin.label}" is in the Recycle Bin. Restore the project first.` : `Can't restore "${what}": its project was deleted.`;
};

function checkTasks(workspace: Workspace, tasks: readonly ProjectTask[]) {
  for (const task of tasks) {
    if (workspace.tasks.some(item => item.id === task.id)) throw new Error(`"${task.title}" is already back.`);
    if (!workspace.categories.includes(task.category)) throw new Error(`Can't restore "${task.title}": the category "${task.category}" was removed. Add it again in Settings first.`);
  }
  if (workspace.tasks.length + tasks.length > TASK_LIMIT) throw new Error(`Can't restore: a workspace holds up to ${TASK_LIMIT} board tasks.`);
}

function restoreBoard(workspace: Workspace, milestones: readonly Milestone[], tasks: readonly ProjectTask[], what: string): Workspace {
  if (!milestones.length && !tasks.length) return workspace;
  if (milestones.some(item => workspace.milestones.some(existing => existing.id === item.id))) throw new Error(`Part of "${what}"'s board is already back.`);
  if (workspace.milestones.length + milestones.length > MILESTONE_LIMIT) throw new Error(`Can't restore "${what}": a workspace holds up to ${MILESTONE_LIMIT} milestones.`);
  checkTasks(workspace, tasks);
  return { ...workspace, milestones: [...workspace.milestones, ...milestones], tasks: [...workspace.tasks, ...tasks] };
}

function restoreMilestone(workspace: Workspace, entry: Extract<TrashItem, { kind: 'milestone' }>, trash: readonly TrashItem[]): { workspace: Workspace } {
  const problem = projectMissing(workspace, entry.milestone.projectId, trash, entry.milestone.name); if (problem) throw new Error(problem);
  if (workspace.milestones.some(item => item.id === entry.milestone.id)) throw new Error('That milestone is already back.');
  return { workspace: restoreBoard(workspace, [entry.milestone], entry.tasks, entry.milestone.name) };
}

function restoreTask(workspace: Workspace, task: ProjectTask, trash: readonly TrashItem[]): { workspace: Workspace; note?: string } {
  const problem = projectMissing(workspace, task.projectId, trash, task.title); if (problem) throw new Error(problem);
  checkTasks(workspace, [task]);
  // A card whose milestone has gone comes back to "No milestone" rather than not at all.
  const lost = task.milestoneId !== '' && !workspace.milestones.some(item => item.id === task.milestoneId);
  return { workspace: { ...workspace, tasks: [...workspace.tasks, lost ? { ...task, milestoneId: '' } : task] }, note: lost ? 'Its milestone was deleted, so it is under "No milestone".' : undefined };
}

function restorePlanItem(workspace: Workspace, entry: Extract<TrashItem, { kind: 'plan' }>): { workspace: Workspace; note?: string } {
  const items = workspace.plans[entry.scope][entry.period] ?? [];
  if (items.some(item => item.id === entry.item.id)) throw new Error('That action is already back.');
  if (items.length >= PLAN_LIMIT) throw new Error(`Can't restore "${entry.label}": that plan already holds ${PLAN_LIMIT} actions.`);
  // An action comes back exactly as it was. If its project is gone, the app asks the person what to do with it
  // (create, link or restore a project) instead of unlinking it here.
  const plans = { ...workspace.plans, [entry.scope]: { ...workspace.plans[entry.scope], [entry.period]: [...items, entry.item] } };
  return { workspace: { ...workspace, plans } };
}

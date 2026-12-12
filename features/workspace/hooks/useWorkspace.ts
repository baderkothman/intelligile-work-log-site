'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_WORKSPACE, MILESTONE_LIMIT, TASK_LIMIT, type Milestone, type ProjectTask, type MonthlyReport, type PersonalAttendance, type PlanItem, type Project, type ReportProfile, type WeeklyReport, type WorkLog, type Workspace } from '../model';
import { readWorkspace, writeWorkspace } from '../lib/storage';
import { cloneWorkspace, validateWorkspace } from '../lib/validation';
import { monday, today } from '../lib/date';
import { emptyWeeklyReport } from '../lib/reports';
import { STORAGE_KEY } from '../lib/storage';
import { nextProjectCode, normalizeProjectCode, projectCodeProblem, projectNameProblem } from '../lib/projectCode';
import { purgeExpired, restoreFromTrash, trashLog, trashMilestone, trashPlanItem, trashProject, trashTask } from '../lib/trash';
import { markTaskUsed, moveMilestone as moveMilestoneIn, moveTask as moveTaskIn } from '../lib/board';
import { addSessionToLog } from '../lib/timers';
import { toMinutes } from '../lib/duration';
import { relinkPlanProject } from '../lib/plans';

// `undo` turns the notice into an undo toast for the action that produced it.
type Notice = { message: string; error?: boolean; undo?: () => void } | null;

function makeId(prefix: string) {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return `${prefix}-${crypto.randomUUID()}`;
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

const PURGE_INTERVAL_MS = 60_000;

export function useWorkspace() {
  const [workspace, setWorkspace] = useState<Workspace>(() => cloneWorkspace(DEFAULT_WORKSPACE));
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  // The latest committed workspace. Mutations read and write it synchronously, so two actions in the same tick (a double
  // click, two tabs' worth of rapid saves) compose instead of both starting from the same stale copy. That makes every
  // uniqueness check (project names and codes, duplicate entries) atomic with the write that follows it.
  const latestRef = useRef(workspace);
  const commit = useCallback((next: Workspace) => { latestRef.current = next; setWorkspace(next); }, []);

  useEffect(() => { commit(purgeExpired(readWorkspace(DEFAULT_WORKSPACE), Date.now())); setHydrated(true); }, [commit]);
  useEffect(() => { if (hydrated) { try { writeWorkspace(workspace); } catch (error) { setNotice({ message: error instanceof Error ? error.message : 'Could not save workspace.', error: true }); } } }, [workspace, hydrated]);
  // Another tab saved a newer workspace: adopt it, so this tab never writes its stale copy back over it.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_KEY && event.newValue !== null) commit(purgeExpired(readWorkspace(DEFAULT_WORKSPACE), Date.now())); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [commit]);
  // Expired Recycle Bin items are removed for good: on load, once a minute, and when the tab becomes visible again
  // (timers are throttled in background tabs). The deletion time is stored, so a restart never resets the countdown.
  useEffect(() => {
    if (!hydrated) return;
    const purge = () => { const next = purgeExpired(latestRef.current, Date.now()); if (next !== latestRef.current) commit(next); };
    const interval = window.setInterval(purge, PURGE_INTERVAL_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') purge(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
  }, [hydrated, commit]);

  /** Applies a change and saves it. Throws (nothing is changed) when the result would be invalid: callers show the message. */
  const update = useCallback((mutator: (current: Workspace) => Workspace) => commit(validateWorkspace(mutator(cloneWorkspace(latestRef.current)))), [commit]);
  // Returns the new entry's id so callers can offer Undo.
  // Logging against a board card also moves the card along (To do → In progress, or Done when the entry is Done).
  const addLog = useCallback((input: Omit<WorkLog, 'id'>) => { const id = makeId('log'); update(state => markTaskUsed({ ...state, logs: [...state.logs, { ...input, id }] }, input.taskId, input.status)); return id; }, [update]);
  const editLog = useCallback((id: string, input: Omit<WorkLog, 'id'>) => { update(state => markTaskUsed({ ...state, logs: state.logs.map(log => log.id === id ? { ...input, id, trackedMs: toMinutes(input.hours) === toMinutes(log.hours) ? log.trackedMs : undefined } : log) }, input.taskId, input.status)); }, [update]);
  const setLogStatus = useCallback((id: string, status: string) => update(state => ({ ...state, logs: state.logs.map(log => { if (log.id !== id) return log; return { ...log, status }; }) })), [update]);
  /** Soft delete: the entry moves to the Recycle Bin. Returns the bin item's id. */
  const deleteLog = useCallback((id: string) => { const trashId = makeId('trash'); update(state => trashLog(state, id, Date.now(), trashId)); return trashId; }, [update]);
  /** Adds one finished timer session to an entry (hours and tracked time only). */
  const addTrackedTime = useCallback((id: string, sessionMs: number) => { let result: ReturnType<typeof addSessionToLog> | undefined; update(state => ({ ...state, logs: state.logs.map(log => { if (log.id !== id) return log; result = addSessionToLog(log, sessionMs); return result.log; }) })); if (!result) throw new Error('That entry no longer exists.'); return result as ReturnType<typeof addSessionToLog>; }, [update]);
  /** Creates a project. A blank code is generated; a given one must be valid and unused. Returns the new id. */
  // `id` is given only when recreating a project that plan items still point to, so they resolve without being edited.
  const addProject = useCallback((input: Omit<Project, 'id'>, id: string = makeId('project')) => {
    update(state => {
      const nameProblem = projectNameProblem(input.name, state.projects); if (nameProblem) throw new Error(nameProblem);
      const typed = normalizeProjectCode(input.code);
      const code = typed || nextProjectCode(input.type, [...state.projects, ...state.trash.flatMap(item => item.kind === 'project' ? [item.project] : [])].map(project => project.code));
      const codeProblem = projectCodeProblem(code, state.projects); if (codeProblem) throw new Error(codeProblem);
      return { ...state, projects: [...state.projects, { ...input, name: input.name.trim(), code, id }] };
    });
    return id;
  }, [update]);
  // A project's existing code is left alone unless it is the thing being changed.
  const editProject = useCallback((id: string, input: Omit<Project, 'id'>) => update(state => {
    const existing = state.projects.find(project => project.id === id); if (!existing) throw new Error('That project no longer exists.');
    const nameProblem = projectNameProblem(input.name, state.projects, id); if (nameProblem) throw new Error(nameProblem);
    const code = normalizeProjectCode(input.code);
    if (code !== existing.code) { const codeProblem = code === '' && existing.code === '' ? null : projectCodeProblem(code, state.projects, id); if (codeProblem) throw new Error(codeProblem); }
    return { ...state, projects: state.projects.map(project => project.id === id ? { ...input, name: input.name.trim(), code: code === normalizeProjectCode(existing.code) ? existing.code : code, id } : project) };
  }), [update]);
  /** Soft delete; refused while the project still has logged tasks. Returns the bin item's id. */
  const deleteProject = useCallback((id: string) => { const trashId = makeId('trash'); update(state => trashProject(state, id, Date.now(), trashId)); return trashId; }, [update]);
  const trashPlanEntry = useCallback((scope: 'weekly' | 'monthly', period: string, itemId: string) => { const trashId = makeId('trash'); update(state => trashPlanItem(state, scope, period, itemId, Date.now(), trashId)); return trashId; }, [update]);
  /** Puts a Recycle Bin item back. Throws a readable message when it can't be restored. Returns an optional note to show. */
  const restoreTrash = useCallback((trashId: string) => { let note: string | undefined; update(state => { const restored = restoreFromTrash(state, trashId, Date.now()); note = restored.note; return restored.workspace; }); return note; }, [update]);
  // ---- Project boards: milestones (columns) and predefined task cards. ----
  const taskProblem = (state: Workspace, input: Omit<ProjectTask, 'id'>) => {
    if (!state.projects.some(project => project.id === input.projectId)) return 'That project no longer exists.';
    if (input.milestoneId && !state.milestones.some(item => item.id === input.milestoneId && item.projectId === input.projectId)) return 'Choose a milestone of this project.';
    if (!state.categories.includes(input.category)) return 'Choose a task category.';
    return null;
  };
  const addMilestone = useCallback((input: Omit<Milestone, 'id'>) => { const id = makeId('milestone'); update(state => {
    if (!state.projects.some(project => project.id === input.projectId)) throw new Error('That project no longer exists.');
    if (state.milestones.length >= MILESTONE_LIMIT) throw new Error(`A workspace holds up to ${MILESTONE_LIMIT} milestones.`);
    return { ...state, milestones: [...state.milestones, { ...input, name: input.name.trim(), id }] };
  }); return id; }, [update]);
  const editMilestone = useCallback((id: string, change: Pick<Milestone, 'name' | 'dueDate'>) => update(state => {
    if (!state.milestones.some(item => item.id === id)) throw new Error('That milestone no longer exists.');
    return { ...state, milestones: state.milestones.map(item => (item.id === id ? { ...item, name: change.name.trim(), dueDate: change.dueDate } : item)) };
  }), [update]);
  const deleteMilestone = useCallback((id: string) => { const trashId = makeId('trash'); update(state => trashMilestone(state, id, Date.now(), trashId)); return trashId; }, [update]);
  const moveMilestone = useCallback((id: string, step: -1 | 1) => update(state => moveMilestoneIn(state, id, step)), [update]);
  const addTask = useCallback((input: Omit<ProjectTask, 'id'>) => { const id = makeId('task'); update(state => {
    const problem = taskProblem(state, input); if (problem) throw new Error(problem);
    if (state.tasks.length >= TASK_LIMIT) throw new Error(`A workspace holds up to ${TASK_LIMIT} board tasks.`);
    return { ...state, tasks: [...state.tasks, { ...input, title: input.title.trim(), notes: input.notes.trim(), id }] };
  }); return id; }, [update]);
  // Editing keeps the card's place unless its milestone changes, in which case it goes to the end of the new column.
  const editTask = useCallback((id: string, input: Omit<ProjectTask, 'id'>) => update(state => {
    const existing = state.tasks.find(task => task.id === id); if (!existing) throw new Error('That task no longer exists.');
    const problem = taskProblem(state, input); if (problem) throw new Error(problem);
    const next = { ...state, tasks: state.tasks.map(task => (task.id === id ? { ...input, title: input.title.trim(), notes: input.notes.trim(), id } : task)) };
    return existing.milestoneId === input.milestoneId ? next : moveTaskIn(next, id, input.milestoneId, Number.MAX_SAFE_INTEGER);
  }), [update]);
  const setTaskStatus = useCallback((id: string, status: ProjectTask['status']) => update(state => ({ ...state, tasks: state.tasks.map(task => (task.id === id ? { ...task, status } : task)) })), [update]);
  const deleteTask = useCallback((id: string) => { const trashId = makeId('trash'); update(state => trashTask(state, id, Date.now(), trashId)); return trashId; }, [update]);
  /** Drag-and-drop and the Move actions: changes only the card's milestone and position. */
  const moveTask = useCallback((id: string, milestoneId: string, index: number) => update(state => moveTaskIn(state, id, milestoneId, index)), [update]);
  /** A timer was started on a card. */
  const markTaskStarted = useCallback((id: string) => update(state => markTaskUsed(state, id)), [update]);
  const replaceWorkspace = useCallback((next: Workspace) => update(() => next), [update]);
  const linkPlanProject = useCallback((fromId: string, toId: string) => update(state => { if (!state.projects.some(project => project.id === toId)) throw new Error('Choose a project to link these actions to.'); return relinkPlanProject(state, fromId, toId); }), [update]);
  const reset = useCallback(() => commit(cloneWorkspace(DEFAULT_WORKSPACE)), [commit]);
  const renameSetting = useCallback((kind: 'category' | 'status', index: number, value: string) => update(current => { const values = kind === 'category' ? [...current.categories] : [...current.statuses]; const previous = values[index]; values[index] = value; return { ...current, ...(kind === 'category' ? { categories: values, logs: current.logs.map(log => log.category === previous ? { ...log, category: value } : log), tasks: current.tasks.map(task => task.category === previous ? { ...task, category: value } : task) } : { statuses: values, logs: current.logs.map(log => log.status === previous ? { ...log, status: value } : log) }) }; }), [update]);
  const addSetting = useCallback((kind: 'category' | 'status', value: string) => update(current => ({ ...current, ...(kind === 'category' ? { categories: [...current.categories, value] } : { statuses: [...current.statuses, value] }) })), [update]);
  const deleteSetting = useCallback((kind: 'category' | 'status', index: number) => update(current => ({ ...current, ...(kind === 'category' ? { categories: current.categories.filter((_, itemIndex) => itemIndex !== index) } : { statuses: current.statuses.filter((_, itemIndex) => itemIndex !== index) }) })), [update]);
  const saveReportProfile = useCallback((profile: ReportProfile) => update(current => ({ ...current, reports: { ...current.reports, profile } })), [update]);
  const saveWeeklyReport = useCallback((week: string, report: WeeklyReport) => update(current => ({ ...current, reports: { ...current.reports, weekly: { ...current.reports.weekly, [week]: report } } })), [update]);
  const saveAttendance = useCallback((week: string, personalAttendance: PersonalAttendance | null) => update(current => {
    const report = current.reports.weekly[week] ?? emptyWeeklyReport();
    return { ...current, reports: { ...current.reports, weekly: { ...current.reports.weekly, [week]: { ...report, personalAttendance } } } };
  }), [update]);
  // Replaces one week's or month's action plan; an empty list removes the key so storage doesn't collect empty plans.
  const savePlan = useCallback((kind: 'weekly' | 'monthly', period: string, items: PlanItem[]) => update(current => { const plans = { ...current.plans, [kind]: { ...current.plans[kind] } }; if (items.length) plans[kind][period] = items; else delete plans[kind][period]; return { ...current, plans }; }), [update]);
  const saveMonthlyReport = useCallback((month: string, report: MonthlyReport) => update(current => ({ ...current, reports: { ...current.reports, monthly: { ...current.reports.monthly, [month]: report } } })), [update]);

  const projectById = useMemo(() => new Map(workspace.projects.map(project => [project.id, project])), [workspace.projects]);
  const getProject = useCallback((id: string) => projectById.get(id), [projectById]);
  const projectName = useCallback((id: string) => getProject(id)?.name ?? 'Unknown project', [getProject]);
  const projectType = useCallback((id: string) => getProject(id)?.type ?? 'Internal', [getProject]);

  return { workspace, hydrated, notice, setNotice, update, addLog, editLog, setLogStatus, deleteLog, addTrackedTime, addProject, editProject, deleteProject, trashPlanEntry, restoreTrash, replaceWorkspace, addMilestone, editMilestone, deleteMilestone, moveMilestone, addTask, editTask, setTaskStatus, deleteTask, moveTask, markTaskStarted, linkPlanProject, reset, renameSetting, addSetting, deleteSetting, saveReportProfile, saveWeeklyReport, saveMonthlyReport, saveAttendance, savePlan, getProject, projectName, projectType, currentDate: today(), currentWeek: monday(today()) };
}

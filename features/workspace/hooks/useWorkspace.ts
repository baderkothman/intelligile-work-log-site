'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { EXAMPLE_WORKSPACE, type MonthlyReport, type PersonalAttendance, type PlanItem, type Project, type ReportProfile, type WeeklyReport, type WorkLog, type Workspace } from '../model';
import { readWorkspace, writeWorkspace } from '../lib/storage';
import { cloneWorkspace, validateWorkspace } from '../lib/validation';
import { monday, today } from '../lib/date';
import { emptyWeeklyReport } from '../lib/reports';

// `undo` turns the notice into an undo toast for the action that produced it.
type Notice = { message: string; error?: boolean; undo?: () => void } | null;

function makeId(prefix: string) {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return `${prefix}-${crypto.randomUUID()}`;
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useWorkspace() {
  const [workspace, setWorkspace] = useState<Workspace>(() => cloneWorkspace(EXAMPLE_WORKSPACE));
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => { setWorkspace(readWorkspace(EXAMPLE_WORKSPACE)); setHydrated(true); }, []);
  useEffect(() => { if (hydrated) { try { writeWorkspace(workspace); } catch (error) { setNotice({ message: error instanceof Error ? error.message : 'Could not save workspace.', error: true }); } } }, [workspace, hydrated]);

  const update = useCallback((mutator: (current: Workspace) => Workspace) => setWorkspace(current => validateWorkspace(mutator(cloneWorkspace(current)))), []);
  // Returns the new entry's id so callers can offer Undo.
  const addLog = useCallback((input: Omit<WorkLog, 'id'>) => { const id = makeId('log'); update(current => ({ ...current, logs: [...current.logs, { ...input, id }] })); return id; }, [update]);
  const editLog = useCallback((id: string, input: Omit<WorkLog, 'id'>) => update(current => ({ ...current, logs: current.logs.map(log => log.id === id ? { ...input, id } : log) })), [update]);
  const setLogStatus = useCallback((id: string, status: string) => update(current => ({ ...current, logs: current.logs.map(log => log.id === id ? { ...log, status } : log) })), [update]);
  const deleteLog = useCallback((id: string) => update(current => ({ ...current, logs: current.logs.filter(log => log.id !== id) })), [update]);
  const addProject = useCallback((input: Omit<Project, 'id'>) => update(current => ({ ...current, projects: [...current.projects, { ...input, id: makeId('project') }] })), [update]);
  const editProject = useCallback((id: string, input: Omit<Project, 'id'>) => update(current => ({ ...current, projects: current.projects.map(project => project.id === id ? { ...input, id } : project) })), [update]);
  const deleteProject = useCallback((id: string) => update(current => ({ ...current, projects: current.projects.filter(project => project.id !== id) })), [update]);
  const replaceWorkspace = useCallback((next: Workspace) => update(() => next), [update]);
  const clearExamples = useCallback(() => update(current => ({ ...current, logs: current.logs.filter(log => !log.id.startsWith('example-')) })), [update]);
  const reset = useCallback(() => setWorkspace(cloneWorkspace(EXAMPLE_WORKSPACE)), []);
  const renameSetting = useCallback((kind: 'category' | 'status', index: number, value: string) => update(current => { const values = kind === 'category' ? [...current.categories] : [...current.statuses]; const previous = values[index]; values[index] = value; return { ...current, ...(kind === 'category' ? { categories: values, logs: current.logs.map(log => log.category === previous ? { ...log, category: value } : log) } : { statuses: values, logs: current.logs.map(log => log.status === previous ? { ...log, status: value } : log) }) }; }), [update]);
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

  return { workspace, hydrated, notice, setNotice, update, addLog, editLog, setLogStatus, deleteLog, addProject, editProject, deleteProject, replaceWorkspace, clearExamples, reset, renameSetting, addSetting, deleteSetting, saveReportProfile, saveWeeklyReport, saveMonthlyReport, saveAttendance, savePlan, getProject, projectName, projectType, currentDate: today(), currentWeek: monday(today()) };
}

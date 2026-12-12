import { DEFAULT_WORKSPACE, WorkspaceSchema, type Workspace } from '../model';
import { getPersonalAttendance } from './reports';
import { isFiveMinuteHours } from './timers';
import { toMinutes } from './duration';

export const cloneWorkspace = (value: Workspace): Workspace => structuredClone(value);

export function validateWorkspace(input: unknown): Workspace {
  const result = WorkspaceSchema.safeParse(input);
  if (!result.success) throw new Error('The workspace data is invalid or has been tampered with.');
  const projectIds = new Set(result.data.projects.map(project => project.id));
  if (new Set(result.data.projects.map(project => project.name.toLowerCase())).size !== result.data.projects.length) throw new Error('Workspace contains duplicate project names.');
  if (result.data.categories.length === 0 || result.data.statuses.length === 0) throw new Error('Workspace must contain at least one category and one status.');
  if (result.data.logs.some(log => !projectIds.has(log.projectId) || !result.data.categories.includes(log.category) || !result.data.statuses.includes(log.status) || !isFiveMinuteHours(log.hours))) throw new Error('Workspace contains an invalid work entry.');
  // Stored hours are snapped to the exact minute they stand for (0.6667 → 40/60), so sums never drift. Lossless: only
  // values already within the 5-minute tolerance above get here.
  for (const log of result.data.logs) log.hours = toMinutes(log.hours) / 60;
  const unique = (values: string[]) => new Set(values).size === values.length;
  if (!unique(result.data.projects.map(project => project.id)) || !unique(result.data.logs.map(log => log.id))) throw new Error('Workspace contains duplicate identifiers.');
  const codes = result.data.projects.map(project => project.code.trim().toUpperCase()).filter(Boolean);
  if (!unique(codes)) throw new Error('Workspace contains duplicate project codes.');
  const trashIds = result.data.trash.map(item => item.id);
  if (new Set(trashIds).size !== trashIds.length) throw new Error('Recycle Bin contains duplicate items.');
  // Once recovered, a personal record follows the workspace even if the report profile is renamed.
  const { profile, weekly } = result.data.reports;
  for (const report of Object.values(weekly)) {
    if (report.personalAttendance === undefined) {
      const attendance = getPersonalAttendance(report, profile.employeeName);
      if (attendance) report.personalAttendance = attendance;
    }
  }
  return result.data;
}

export const safeWorkspace = (input: unknown) => { try { return validateWorkspace(input); } catch { return cloneWorkspace(DEFAULT_WORKSPACE); } };

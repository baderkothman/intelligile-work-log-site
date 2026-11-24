import { EXAMPLE_WORKSPACE, WorkspaceSchema, type Workspace } from '../model';

export const cloneWorkspace = (value: Workspace): Workspace => structuredClone(value);

export function validateWorkspace(input: unknown): Workspace {
  const result = WorkspaceSchema.safeParse(input);
  if (!result.success) throw new Error('The workspace data is invalid or has been tampered with.');
  const projectIds = new Set(result.data.projects.map(project => project.id));
  if (new Set(result.data.projects.map(project => project.name.toLowerCase())).size !== result.data.projects.length) throw new Error('Workspace contains duplicate project names.');
  if (result.data.categories.length === 0 || result.data.statuses.length === 0) throw new Error('Workspace must contain at least one category and one status.');
  if (result.data.logs.some(log => !projectIds.has(log.projectId) || !result.data.categories.includes(log.category) || !result.data.statuses.includes(log.status) || !Number.isInteger(log.hours * 2))) throw new Error('Workspace contains an invalid work entry.');
  return result.data;
}

export const safeWorkspace = (input: unknown) => { try { return validateWorkspace(input); } catch { return cloneWorkspace(EXAMPLE_WORKSPACE); } };

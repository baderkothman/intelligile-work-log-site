import { PROJECT_TYPES, type PlanItem, type WorkLog, type Workspace } from '../model';

export const FILTER_LABELS = { project: 'Project', category: 'Category', status: 'Status', type: 'Project type' } as const;
export type WorkFacet = keyof typeof FILTER_LABELS;
export type WorkFilters = Partial<Record<WorkFacet, string>>;

export function filterWorkspace(workspace: Workspace, filters: WorkFilters): Workspace {
  if (!Object.values(filters).some(Boolean)) return workspace;

  const projects = workspace.projects.filter(project => matchesProject(project, filters));
  const projectIds = new Set(projects.map(project => project.id));
  const logs = workspace.logs.filter(log => projectIds.has(log.projectId) && matchesLog(log, filters));
  const loggedProjects = new Set(logs.map(log => log.projectId));

  return {
    ...workspace,
    logs,
    projects: filters.category || filters.status ? projects.filter(project => loggedProjects.has(project.id)) : projects
  };
}

function matchesProject(project: { id: string; type: string }, filters: WorkFilters) {
  return (!filters.project || project.id === filters.project) && (!filters.type || project.type === filters.type);
}

export function filterPlan(items: PlanItem[], filters: WorkFilters, projectType: (id: string) => string) {
  if (!filters.project && !filters.type) return items;
  return items.filter(item => item.projectId && matchesProject({ id: item.projectId, type: projectType(item.projectId) }, filters));
}

function matchesLog(log: WorkLog, filters: WorkFilters) {
  return (!filters.category || log.category === filters.category) && (!filters.status || log.status === filters.status);
}

export function workFilterOptions(workspace: Workspace) {
  const options = (values: readonly string[]) => values.map(value => ({ value, label: value }));
  return {
    project: workspace.projects.map(project => ({ value: project.id, label: project.name })),
    category: options(workspace.categories),
    status: options(workspace.statuses),
    type: options(PROJECT_TYPES)
  };
}

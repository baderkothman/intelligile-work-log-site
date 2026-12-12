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

// ---- Which filters a page offers, and which of their values are worth offering ----

/**
 * The filters each page shows. Pages not listed have none. Every page keeps its own selections (see WorkspaceApp).
 *  - Reports and the overview leave out Status: Not started time is never counted there, and "needs attention" already
 *    covers open work on the overview.
 *  - The Projects page lists projects, so only their type is a useful filter.
 */
export const PAGE_FACETS: Record<string, readonly WorkFacet[]> = {
  overview: ['project', 'category', 'type'],
  daily: ['project', 'category', 'status', 'type'],
  weekly: ['project', 'category', 'type'], monthly: ['project', 'category', 'type'], yearly: ['project', 'category', 'type'], range: ['project', 'category', 'type'],
  'week-plan': ['project', 'type'], 'month-plan': ['project', 'type'],
  projects: ['type']
};
export const facetsFor = (page: string): readonly WorkFacet[] => PAGE_FACETS[page] ?? [];

/** Keeps only the facets a page offers. */
export const scopeFilters = (filters: WorkFilters, facets: readonly WorkFacet[]): WorkFilters => Object.fromEntries(facets.filter(facet => filters[facet]).map(facet => [facet, filters[facet]]));

export type FacetOption = { value: string; label: string; count: number };
export type FacetOptions = Partial<Record<WorkFacet, FacetOption[]>>;

/**
 * The values worth offering for each of a page's filters: only those found in the page's own records (the entries of
 * its period, its plan, or its projects), each with how many records it would show given the page's other active
 * filters. A value that is selected stays listed even at 0 so it can always be cleared. Order follows the workspace
 * lists, so it doesn't jump around as counts change.
 */
export function facetOptions<T>(records: readonly T[], facets: readonly WorkFacet[], filters: WorkFilters, valueOf: (record: T, facet: WorkFacet) => string, labels: ReturnType<typeof workFilterOptions>): FacetOptions {
  const result: FacetOptions = {};
  for (const facet of facets) {
    const others = facets.filter(other => other !== facet && filters[other]);
    const counts = new Map<string, number>();
    for (const record of records) {
      if (!others.every(other => valueOf(record, other) === filters[other])) continue;
      const value = valueOf(record, facet);
      if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    result[facet] = labels[facet].filter(option => counts.has(option.value) || option.value === filters[facet]).map(option => ({ ...option, count: counts.get(option.value) ?? 0 }));
  }
  return result;
}

/** How a work entry answers each filter. */
export const logFacetValue = (projectType: (id: string) => string) => (log: WorkLog, facet: WorkFacet) =>
  facet === 'project' ? log.projectId : facet === 'category' ? log.category : facet === 'status' ? log.status : projectType(log.projectId);
/** How a plan action answers each filter (an action without a project answers none). */
export const planFacetValue = (projectType: (id: string) => string) => (item: PlanItem, facet: WorkFacet) =>
  !item.projectId ? '' : facet === 'project' ? item.projectId : facet === 'type' ? projectType(item.projectId) : '';
/** How a project answers each filter. */
export const projectFacetValue = (project: { id: string; type: string }, facet: WorkFacet) => (facet === 'project' ? project.id : facet === 'type' ? project.type : '');

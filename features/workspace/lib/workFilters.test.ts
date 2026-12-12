import { describe, expect, it } from 'vitest';
import { TEST_WORKSPACE } from '../test-fixtures';
import { facetOptions, facetsFor, filterWorkspace, logFacetValue, planFacetValue, projectFacetValue, scopeFilters, workFilterOptions } from './workFilters';

it('intersects work filters and only keeps projects with matching category and status entries', () => {
  const scope = filterWorkspace(TEST_WORKSPACE, { type: 'External', category: '5. Develop Content', status: 'In progress' });
  expect(scope.logs.map(log => log.id)).toEqual(['log-2']);
  expect(scope.projects.map(project => project.id)).toEqual(['p3']);
  expect(filterWorkspace(TEST_WORKSPACE, { project: 'p1', type: 'External' }).logs).toEqual([]);
  expect(filterWorkspace(TEST_WORKSPACE, {})).toBe(TEST_WORKSPACE);
});

describe('page filters', () => {
  const labels = workFilterOptions(TEST_WORKSPACE);
  const type = (id: string) => TEST_WORKSPACE.projects.find(project => project.id === id)?.type ?? 'Internal';
  const value = logFacetValue(type);

  it('offers only the filters that make sense on each page', () => {
    expect(facetsFor('projects')).toEqual(['type']);
    expect(facetsFor('weekly')).not.toContain('status');
    expect(facetsFor('overview')).not.toContain('status');
    expect(facetsFor('daily')).toEqual(['project', 'category', 'status', 'type']);
    expect(facetsFor('week-plan')).toEqual(['project', 'type']);
    expect(facetsFor('trash')).toEqual([]);
    expect(scopeFilters({ status: 'Done', type: 'Internal' }, facetsFor('weekly'))).toEqual({ type: 'Internal' });
  });

  it('lists only values present in the records, with counts that respect the other filters', () => {
    const logs = TEST_WORKSPACE.logs.filter(log => log.date === '2026-11-02'); // p3 twice, p5 once
    const options = facetOptions(logs, ['project', 'status', 'type'], {}, value, labels);
    expect(options.project?.map(option => [option.value, option.count])).toEqual([['p3', 2], ['p5', 1]]);
    expect(options.status?.map(option => [option.value, option.count])).toEqual([['Done', 2], ['In progress', 1]]);
    const narrowed = facetOptions(logs, ['project', 'status'], { status: 'In progress' }, value, labels);
    expect(narrowed.project?.map(option => [option.value, option.count])).toEqual([['p3', 1]]);
    // The selected status still counts every status available under the other filters, so it can be changed.
    expect(narrowed.status?.map(option => option.value)).toEqual(['Done', 'In progress']);
  });

  it('keeps a selected value listed at 0 so it can be cleared', () => {
    const options = facetOptions([], ['project'], { project: 'p1' }, value, labels);
    expect(options.project).toEqual([{ value: 'p1', label: 'Internal project 1', count: 0 }]);
  });

  it('answers for plan actions and projects', () => {
    const plan = planFacetValue(type);
    expect(plan({ id: 'a', action: 'x', projectId: '', dueDate: '', priority: 'Low', status: 'Done', notes: '' }, 'project')).toBe('');
    expect(plan({ id: 'a', action: 'x', projectId: 'p3', dueDate: '', priority: 'Low', status: 'Done', notes: '' }, 'type')).toBe('External');
    const byType = facetOptions(TEST_WORKSPACE.projects, ['type'], {}, projectFacetValue, labels);
    expect(byType.type?.every(option => option.count > 0)).toBe(true);
  });
});

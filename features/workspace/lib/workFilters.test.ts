import { expect, it } from 'vitest';
import { EXAMPLE_WORKSPACE } from '../model';
import { filterWorkspace } from './workFilters';

it('intersects work filters and only keeps projects with matching category and status entries', () => {
  const scope = filterWorkspace(EXAMPLE_WORKSPACE, { type: 'External', category: '5. Develop Content', status: 'In progress' });
  expect(scope.logs.map(log => log.id)).toEqual(['example-2']);
  expect(scope.projects.map(project => project.id)).toEqual(['p3']);
  expect(filterWorkspace(EXAMPLE_WORKSPACE, { project: 'p1', type: 'External' }).logs).toEqual([]);
  expect(filterWorkspace(EXAMPLE_WORKSPACE, {})).toBe(EXAMPLE_WORKSPACE);
});

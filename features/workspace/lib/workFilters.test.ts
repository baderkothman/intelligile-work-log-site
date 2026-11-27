import { expect, it } from 'vitest';
import { TEST_WORKSPACE } from '../test-fixtures';
import { filterWorkspace } from './workFilters';

it('intersects work filters and only keeps projects with matching category and status entries', () => {
  const scope = filterWorkspace(TEST_WORKSPACE, { type: 'External', category: '5. Develop Content', status: 'In progress' });
  expect(scope.logs.map(log => log.id)).toEqual(['log-2']);
  expect(scope.projects.map(project => project.id)).toEqual(['p3']);
  expect(filterWorkspace(TEST_WORKSPACE, { project: 'p1', type: 'External' }).logs).toEqual([]);
  expect(filterWorkspace(TEST_WORKSPACE, {})).toBe(TEST_WORKSPACE);
});

import { describe, expect, it } from 'vitest';
import { EXAMPLE_WORKSPACE, type Workspace } from '../model';
import { cloneWorkspace, safeWorkspace, validateWorkspace } from './validation';

const base = () => cloneWorkspace(EXAMPLE_WORKSPACE);
const firstLog = (workspace: Workspace) => workspace.logs[0]!;

// These invariants are why undo checks before restoring: validateWorkspace runs inside the state updater.
describe('validateWorkspace', () => {
  it('accepts the example workspace', () => {
    expect(() => validateWorkspace(base())).not.toThrow();
  });
  it('rejects a task whose project no longer exists', () => {
    const workspace = base(); firstLog(workspace).projectId = 'missing';
    expect(() => validateWorkspace(workspace)).toThrow('invalid work entry');
  });
  it('rejects a task whose category or status is not in the lists', () => {
    const category = base(); firstLog(category).category = 'Not a category';
    const status = base(); firstLog(status).status = 'Not a status';
    expect(() => validateWorkspace(category)).toThrow('invalid work entry');
    expect(() => validateWorkspace(status)).toThrow('invalid work entry');
  });
  it('rejects hours that are not in half-hour steps', () => {
    const workspace = base(); firstLog(workspace).hours = 1.25;
    expect(() => validateWorkspace(workspace)).toThrow();
  });
  it('rejects project names that differ only by case', () => {
    const workspace = base(); const [project] = workspace.projects;
    workspace.projects.push({ ...project!, id: 'duplicate', name: project!.name.toUpperCase() });
    expect(() => validateWorkspace(workspace)).toThrow('duplicate project names');
  });
  it('requires at least one category and one status', () => {
    expect(() => validateWorkspace({ ...base(), logs: [], categories: [] })).toThrow('at least one category');
  });
});

describe('safeWorkspace', () => {
  it('falls back to the example workspace instead of throwing on corrupt data', () => {
    expect(safeWorkspace({ nonsense: true })).toEqual(EXAMPLE_WORKSPACE);
  });
});

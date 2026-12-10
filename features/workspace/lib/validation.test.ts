import { describe, expect, it } from 'vitest';
import { DEFAULT_WORKSPACE, type Workspace } from '../model';
import { TEST_WORKSPACE } from '../test-fixtures';
import { emptyWeeklyReport } from './reports';
import { cloneWorkspace, safeWorkspace, validateWorkspace } from './validation';

const base = () => cloneWorkspace(TEST_WORKSPACE);
const firstLog = (workspace: Workspace) => workspace.logs[0]!;

// These invariants are why undo checks before restoring: validateWorkspace runs inside the state updater.
describe('validateWorkspace', () => {
  it('accepts a valid workspace', () => {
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
  it('accepts 5-minute steps and rejects other fractions', () => {
    const valid = base(); firstLog(valid).hours = 1 + 5 / 60;
    expect(() => validateWorkspace(valid)).not.toThrow();
    const workspace = base(); firstLog(workspace).hours = 1.1;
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
  it('carries over the profile owner’s legacy attendance and preserves an explicit clear', () => {
    const old = base();
    const week = '2026-11-02';
    const attendance = [
      { id: 'a1', name: ' test user ', attendedDays: 5, comment: '' },
      { id: 'a2', name: 'Sara', attendedDays: 6, comment: '' }
    ];
    old.reports.weekly[week] = { ...emptyWeeklyReport(), attendance };

    const migrated = validateWorkspace(old);
    expect(migrated.reports.weekly[week].personalAttendance).toMatchObject({ attendedDays: 5, comment: '' });
    expect(migrated.reports.weekly[week].attendance).toEqual(attendance);
    migrated.reports.profile.employeeName = 'New profile name';
    expect(validateWorkspace(migrated).reports.weekly[week].personalAttendance?.attendedDays).toBe(5);
    old.reports.weekly[week].personalAttendance = null;
    expect(validateWorkspace(old).reports.weekly[week].personalAttendance).toBeNull();
  });
});

describe('safeWorkspace', () => {
  it('falls back to a clean workspace instead of throwing on corrupt data', () => {
    expect(safeWorkspace({ nonsense: true })).toEqual(DEFAULT_WORKSPACE);
  });
});

describe('project codes', () => {
  it('loads saved projects from before codes existed, with an empty code', () => {
    const old = structuredClone(TEST_WORKSPACE) as unknown as { projects: Record<string, unknown>[] };
    old.projects.forEach(project => delete project.code);
    expect(validateWorkspace(old).projects.every(project => project.code === '')).toBe(true);
  });
  it('rejects a code longer than 12 characters', () => {
    const workspace = structuredClone(TEST_WORKSPACE);
    workspace.projects[0].code = 'X'.repeat(13);
    expect(() => validateWorkspace(workspace)).toThrow();
  });
});

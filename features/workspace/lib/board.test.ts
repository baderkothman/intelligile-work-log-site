import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES, type Milestone, type ProjectTask, type Workspace } from '../model';
import { TEST_WORKSPACE } from '../test-fixtures';
import { boardColumns, boardProgress, isMilestoneOverdue, markTaskUsed, moveMilestone, moveTask, statusAfterUse, taskLoggedMinutes } from './board';
import { parseJsonBackup } from './export';
import { restoreFromTrash, trashMilestone, trashProject, trashTask } from './trash';
import { cloneWorkspace, validateWorkspace } from './validation';

const milestone = (id: string, projectId = 'p1', dueDate = ''): Milestone => ({ id, projectId, name: `Milestone ${id}`, dueDate });
const task = (id: string, milestoneId: string, change: Partial<ProjectTask> = {}): ProjectTask => ({ id, projectId: 'p1', milestoneId, title: `Task ${id}`, category: DEFAULT_CATEGORIES[3], estimateMinutes: 0, status: 'To do', notes: '', ...change });

function board(): Workspace {
  const workspace = cloneWorkspace(TEST_WORKSPACE);
  // p1 has no logs in the fixture's projects-with-logs check? It does (log-4), so deleting p1 is refused; use p2 for that.
  workspace.milestones = [milestone('m1'), milestone('m2'), milestone('mx', 'p2')];
  workspace.tasks = [task('a', 'm1'), task('b', 'm1'), task('c', 'm2'), task('d', ''), task('x', 'mx', { projectId: 'p2' })];
  return validateWorkspace(workspace);
}
const ids = (workspace: Pick<Workspace, 'milestones' | 'tasks'>, projectId = 'p1') => boardColumns(workspace, projectId).map(column => [column.id, column.tasks.map(item => item.id)]);

describe('boardColumns', () => {
  it('lists milestones in order, with loose cards in "No milestone" first', () => {
    expect(ids(board())).toEqual([['', ['d']], ['m1', ['a', 'b']], ['m2', ['c']]]);
  });
  it('treats a card whose milestone is gone as loose, and shows an empty "No milestone" only for a project without milestones', () => {
    const workspace = board();
    workspace.tasks.push(task('e', 'missing'));
    expect(ids(workspace)[0]).toEqual(['', ['d', 'e']]);
    expect(ids({ milestones: [], tasks: [] }, 'p9')).toEqual([['', []]]);
    expect(ids({ milestones: [milestone('m1')], tasks: [] })).toEqual([['m1', []]]);
  });
});

describe('moveTask', () => {
  it('reorders within a column and moves between columns, changing nothing else', () => {
    const start = board();
    const reordered = moveTask(start, 'b', 'm1', 0);
    expect(ids(reordered)).toEqual([['', ['d']], ['m1', ['b', 'a']], ['m2', ['c']]]);
    const moved = moveTask(start, 'a', 'm2', 1);
    expect(ids(moved)).toEqual([['', ['d']], ['m1', ['b']], ['m2', ['c', 'a']]]);
    const before = start.tasks.find(item => item.id === 'a')!;
    const after = moved.tasks.find(item => item.id === 'a')!;
    expect({ ...after, milestoneId: before.milestoneId }).toEqual(before);
    expect(moved.logs).toBe(start.logs);
    expect(ids(moveTask(start, 'd', 'm1', 99))).toEqual([['m1', ['a', 'b', 'd']], ['m2', ['c']]]);
    expect(ids(moveTask(start, 'c', '', 0))).toEqual([['', ['c', 'd']], ['m1', ['a', 'b']], ['m2', []]]);
    expect(() => validateWorkspace(moved)).not.toThrow();
  });
  it('refuses another project\'s milestone or a missing card', () => {
    expect(() => moveTask(board(), 'a', 'mx', 0)).toThrow(/milestone/);
    expect(() => moveTask(board(), 'zz', 'm1', 0)).toThrow(/task/);
  });
  it('moves milestone columns left and right', () => {
    expect(boardColumns(moveMilestone(board(), 'm2', -1), 'p1').map(column => column.id)).toEqual(['', 'm2', 'm1']);
    expect(moveMilestone(board(), 'm1', -1).milestones.map(item => item.id)).toEqual(['m1', 'm2', 'mx']);
  });
});

describe('logged time and status from use', () => {
  it('adds the counted minutes of linked entries', () => {
    const workspace = board();
    workspace.tasks[0].estimateMinutes = 240;
    workspace.logs.push({ ...workspace.logs[0], id: 'l1', taskId: 'a', hours: 1.25, status: 'Done' }, { ...workspace.logs[0], id: 'l2', taskId: 'a', hours: 1, status: 'Not started' }, { ...workspace.logs[0], id: 'l3', taskId: 'c', hours: 0.5, status: 'In progress' });
    expect(taskLoggedMinutes(workspace.logs, 'a')).toBe(75);
    const progress = boardProgress(workspace.tasks.filter(item => item.projectId === 'p1'), workspace.logs);
    expect(progress).toMatchObject({ total: 4, done: 0, loggedMinutes: 105, estimateMinutes: 240 });
  });
  it('moves cards forward only', () => {
    expect(statusAfterUse('To do')).toBe('In progress');
    expect(statusAfterUse('To do', 'In progress')).toBe('In progress');
    expect(statusAfterUse('In progress', 'Done')).toBe('Done');
    expect(statusAfterUse('Done', 'In progress')).toBe('Done');
    expect(markTaskUsed(board(), 'a', ' done ').tasks.find(item => item.id === 'a')?.status).toBe('Done');
    expect(markTaskUsed(board(), 'gone', 'Done').tasks).toEqual(board().tasks);
  });
  it('flags a milestone overdue only while it has open cards', () => {
    const tasks = board().tasks;
    expect(isMilestoneOverdue(milestone('m1', 'p1', '2026-01-01'), tasks, '2026-02-01')).toBe(true);
    expect(isMilestoneOverdue(milestone('m1', 'p1', '2026-01-01'), tasks.map(item => ({ ...item, status: 'Done' as const })), '2026-02-01')).toBe(false);
    expect(isMilestoneOverdue(milestone('m1'), tasks, '2026-02-01')).toBe(false);
  });
});

describe('board items in the Recycle Bin', () => {
  it('bins a milestone with its cards and restores both', () => {
    const binned = trashMilestone(board(), 'm1', 0, 't1');
    expect(ids(binned)).toEqual([['', ['d']], ['m2', ['c']]]);
    const restored = restoreFromTrash(binned, 't1', 1).workspace;
    expect(ids(restored)).toEqual([['', ['d']], ['m2', ['c']], ['m1', ['a', 'b']]]);
  });
  it('restores a card whose milestone is gone to "No milestone", with a note', () => {
    let workspace = trashTask(board(), 'a', 0, 't1');
    workspace = { ...workspace, milestones: workspace.milestones.filter(item => item.id !== 'm1'), tasks: workspace.tasks.filter(item => item.milestoneId !== 'm1') };
    const result = restoreFromTrash(workspace, 't1', 1);
    expect(result.note).toMatch(/No milestone/);
    expect(result.workspace.tasks.find(item => item.id === 'a')?.milestoneId).toBe('');
  });
  it('refuses to restore a card whose category was removed', () => {
    const workspace = trashTask(board(), 'a', 0, 't1');
    workspace.categories = workspace.categories.filter(item => item !== DEFAULT_CATEGORIES[3]);
    workspace.logs = workspace.logs.filter(log => log.category !== DEFAULT_CATEGORIES[3]);
    expect(() => restoreFromTrash(workspace, 't1', 1)).toThrow(/category/);
  });
  it('takes a project\'s board with it and brings it back', () => {
    const start = board();
    start.logs = start.logs.filter(log => log.projectId !== 'p2');
    start.plans = { weekly: {}, monthly: {} };
    const binned = trashProject(start, 'p2', 0, 't1');
    expect(binned.milestones.some(item => item.projectId === 'p2')).toBe(false);
    expect(binned.tasks.some(item => item.projectId === 'p2')).toBe(false);
    const restored = restoreFromTrash(binned, 't1', 1).workspace;
    expect(ids(restored, 'p2')).toEqual([['mx', ['x']]]);
  });
  it('refuses a milestone whose project is in the bin', () => {
    const start = board();
    start.logs = start.logs.filter(log => log.projectId !== 'p2');
    start.plans = { weekly: {}, monthly: {} };
    const binned = trashProject(trashMilestone(start, 'mx', 0, 't1'), 'p2', 0, 't2');
    expect(() => restoreFromTrash(binned, 't1', 1)).toThrow(/Restore the project first/);
  });
});

describe('compatibility', () => {
  it('loads a 2.2.0 backup (no boards, old project bin items) without dropping anything', () => {
    const legacy = structuredClone(TEST_WORKSPACE) as Partial<Workspace>;
    delete legacy.milestones; delete legacy.tasks;
    legacy.trash = [{ id: 'old', kind: 'project', label: 'Old', deletedAt: Date.now(), project: { id: 'old-p', code: 'INT-77', name: 'Old', type: 'Internal' } } as never];
    const loaded = parseJsonBackup(JSON.stringify(legacy));
    expect(loaded.milestones).toEqual([]);
    expect(loaded.tasks).toEqual([]);
    expect(loaded.logs).toHaveLength(TEST_WORKSPACE.logs.length);
    expect(loaded.trash[0]).toMatchObject({ kind: 'project', milestones: [], tasks: [] });
  });
  it('tolerates dangling board references on load instead of resetting the workspace', () => {
    const workspace = board() as Workspace;
    workspace.tasks.push(task('orphan', 'missing-milestone', { projectId: 'missing-project', category: 'Removed category' }));
    workspace.logs.push({ ...workspace.logs[0], id: 'linked', taskId: 'deleted-task' });
    const loaded = validateWorkspace(workspace);
    expect(loaded.tasks).toHaveLength(6);
    expect(loaded.logs.find(log => log.id === 'linked')?.taskId).toBe('deleted-task');
  });
});

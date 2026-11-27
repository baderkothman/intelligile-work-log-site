import { describe, expect, it } from 'vitest';
import { type PlanItem } from '../model';
import { TEST_WORKSPACE } from '../test-fixtures';
import { validateWorkspace } from './validation';
import { carryOver, deckStatus, isOverdue, nextPeriod, planProgress, planToActions, planToPriorities, previousPeriod, sortPlan } from './plans';

const item = (id: string, patch: Partial<PlanItem> = {}): PlanItem => ({ id, action: id, projectId: '', dueDate: '', priority: 'Medium', status: 'Not started', notes: '', ...patch });

describe('sortPlan', () => {
  it('puts open items first, then by due date, then priority', () => {
    const sorted = sortPlan([item('done', { status: 'Done', dueDate: '2026-11-01' }), item('undated-high', { priority: 'High' }), item('late', { dueDate: '2026-11-20' }), item('early-low', { dueDate: '2026-11-02', priority: 'Low' }), item('early-high', { dueDate: '2026-11-02', priority: 'High' })]);
    expect(sorted.map(entry => entry.id)).toEqual(['early-high', 'early-low', 'late', 'undated-high', 'done']);
  });
});

describe('planProgress / isOverdue', () => {
  it('counts done and overdue', () => {
    const items = [item('a', { status: 'Done', dueDate: '2026-11-01' }), item('b', { dueDate: '2026-11-10' }), item('c', { dueDate: '2026-11-30' }), item('d')];
    expect(planProgress(items, '2026-11-24')).toEqual({ total: 4, done: 1, open: 3, overdue: 1, percent: 25 });
    expect(isOverdue(items[0], '2026-11-24')).toBe(false); // done is never overdue
  });
  it('handles an empty plan', () => expect(planProgress([], '2026-11-24').percent).toBe(0));
});

describe('periods', () => {
  it('steps weeks and months across year ends', () => {
    expect(previousPeriod('week', '2026-01-05')).toBe('2025-12-29');
    expect(nextPeriod('week', '2025-12-29')).toBe('2026-01-05');
    expect(previousPeriod('month', '2026-01')).toBe('2025-12');
    expect(nextPeriod('month', '2025-12')).toBe('2026-01');
  });
});

describe('carryOver', () => {
  it('copies unfinished items not already planned, without their old due dates', () => {
    let n = 0;
    const copied = carryOver([item('Ship v2', { dueDate: '2026-11-20', status: 'In progress' }), item('Done thing', { status: 'Done' }), item('Already here')], [item('already here')], () => `new-${++n}`);
    expect(copied).toEqual([item('Ship v2', { id: 'new-1', dueDate: '', status: 'In progress' })]);
  });
});

describe('workspace compatibility', () => {
  it('loads saved data from before action plans existed', () => {
    const { plans: _plans, ...old } = structuredClone(TEST_WORKSPACE);
    expect(validateWorkspace(old).plans).toEqual({ weekly: {}, monthly: {} });
  });
  it('rejects a malformed plan item', () => {
    expect(() => validateWorkspace({ ...structuredClone(TEST_WORKSPACE), plans: { weekly: { '2026-11-23': [{ id: 'x', action: '' }] }, monthly: {} } })).toThrow();
  });
});

describe('plans in the reports', () => {
  const name = (id: string) => (id === 'p1' ? 'Client A' : '');
  const items = [item('Ship', { projectId: 'p1', dueDate: '2026-11-20', priority: 'High', status: 'In progress', notes: 'Waiting' }), item('Done thing', { status: 'Done' })];
  it('marks overdue open items as Delayed, the deck\'s word', () => {
    expect(deckStatus(items[0], '2026-11-24')).toBe('Delayed');
    expect(deckStatus(items[1], '2026-11-24')).toBe('Done');
  });
  it('turns a week plan into review rows (all items, with status) and next-week rows (open items, with priority)', () => {
    expect(planToActions(items, name, '2026-11-24', 'review').map(row => [row.action, row.project, row.dueDate, row.status, row.comment])).toEqual([['Ship', 'Client A', 'Nov 20', 'Delayed', 'Waiting'], ['Done thing', '', '', 'Done', '']]);
    expect(planToActions(items, name, '2026-11-24', 'next').map(row => [row.action, row.priority])).toEqual([['Ship', 'High']]);
  });
  it("turns a month plan's open items into Focus for next month rows", () => {
    expect(planToPriorities(items, name)).toEqual([{ id: 'plan-Ship', project: 'Client A', priority: 'Ship', targetDate: 'Nov 20', estimatedHours: '' }]);
  });
});

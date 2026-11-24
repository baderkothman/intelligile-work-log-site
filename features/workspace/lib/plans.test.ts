import { describe, expect, it } from 'vitest';
import { EXAMPLE_WORKSPACE, type PlanItem } from '../model';
import { validateWorkspace } from './validation';
import { carryOver, isOverdue, nextPeriod, planProgress, previousPeriod, sortPlan } from './plans';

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
    const { plans: _plans, ...old } = structuredClone(EXAMPLE_WORKSPACE);
    expect(validateWorkspace(old).plans).toEqual({ weekly: {}, monthly: {} });
  });
  it('rejects a malformed plan item', () => {
    expect(() => validateWorkspace({ ...structuredClone(EXAMPLE_WORKSPACE), plans: { weekly: { '2026-11-23': [{ id: 'x', action: '' }] }, monthly: {} } })).toThrow();
  });
});

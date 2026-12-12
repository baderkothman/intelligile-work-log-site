import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CATEGORIES, DEFAULT_STATUSES, TRASH_RETENTION_MS, type TrashItem, type WorkLog, type Workspace } from '../model';
import { TEST_WORKSPACE } from '../test-fixtures';
import { parseJsonBackup } from './export';
import { loggedHours, sumHours } from './hours';
import { isOnboardingComplete, markOnboardingComplete, ONBOARDING_KEY, resetOnboarding } from './onboarding';
import { nextProjectCode, normalizeProjectCode, projectCodeProblem } from './projectCode';
import { addSessionToLog } from './timers';
import { findOrphanPlanProjects, relinkPlanProject } from './plans';
import { isExpired, purgeExpired, restoreFromTrash, trashLog, trashPlanItem, trashProject } from './trash';
import { cloneWorkspace, validateWorkspace } from './validation';

const base = (): Workspace => cloneWorkspace(TEST_WORKSPACE);

afterEach(() => vi.unstubAllGlobals());

function validLog(change: Partial<WorkLog> = {}): WorkLog {
  return {
    id: 'release-log',
    date: '2026-12-02',
    projectId: 'p1',
    task: 'Release verification',
    category: DEFAULT_CATEGORIES[0],
    hours: 2,
    status: 'In progress',
    output: '',
    notes: 'Synthetic test data',
    ...change
  };
}

describe('release requirements: counted hours and Done rules', () => {
  it('excludes Not started hours and preserves recorded hours for later status changes', () => {
    const waiting = validLog({ hours: 7.5, status: ' Not Started ' });
    const active = validLog({ id: 'active', hours: 2.5, status: 'In progress' });
    expect(loggedHours(waiting)).toBe(0);
    expect(sumHours([waiting, active])).toBe(2.5);
    expect(waiting.hours).toBe(7.5);
    expect(sumHours([{ ...waiting, status: 'On hold' }, active])).toBe(10);
  });

});

describe('release requirements: onboarding persistence', () => {
  it('persists completion per browser profile and can reset it for replay', () => {
    const values = new Map<string, string>();
    vi.stubGlobal('window', { localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key)
    } });
    expect(isOnboardingComplete()).toBe(false);
    markOnboardingComplete(new Date('2026-12-02T10:00:00.000Z'));
    expect(JSON.parse(values.get(ONBOARDING_KEY)!)).toEqual({ version: 1, completedAt: '2026-12-02T10:00:00.000Z' });
    expect(isOnboardingComplete()).toBe(true);
    resetOnboarding();
    expect(isOnboardingComplete()).toBe(false);
  });
});

describe('release requirements: project codes', () => {
  it('generates type-specific, normalized unique codes', () => {
    expect(nextProjectCode('Internal', ['INT-01', 'int-02', 'EXT-99'])).toBe('INT-03');
    expect(nextProjectCode('External', ['EXT-01', 'EXT-03'])).toBe('EXT-04');
    expect(nextProjectCode('Admin', [])).toBe('ADM-01');
    expect(normalizeProjectCode(' ext-07 ')).toBe('EXT-07');
  });

  it('detects edited duplicate codes case-insensitively with a clear message', () => {
    const projects = [{ id: 'one', code: 'EXT-01' }, { id: 'two', code: 'INT-01' }];
    expect(projectCodeProblem(' ext-01 ', projects)).toMatch(/already used/i);
    expect(projectCodeProblem('ext-02', projects)).toBeNull();
  });

  it('rejects duplicate codes at the workspace data boundary', () => {
    const workspace = base();
    workspace.projects[1].code = workspace.projects[0].code.toLowerCase();
    expect(() => validateWorkspace(workspace)).toThrow(/duplicate project codes/i);
  });
});

describe('release requirements: existing-entry timers', () => {
  it('accumulates multiple sessions into one log while preserving all non-time fields', () => {
    const original = validLog({ hours: 1, status: 'Not started', trackedMs: undefined });
    const first = addSessionToLog(original, 20 * 60_000).log;
    const second = addSessionToLog(first, 20 * 60_000).log;
    expect(first.hours).toBeCloseTo(1 + 20 / 60);
    expect(second.hours).toBeCloseTo(1 + 40 / 60);
    expect(second.trackedMs).toBe(40 * 60_000);
    expect({ ...second, hours: original.hours, trackedMs: original.trackedMs }).toEqual(original);
  });

  it('preserves a manually-entered base while timer time crosses rounding boundaries', () => {
    let log = validLog({ hours: 2 });
    log = addSessionToLog(log, 10 * 60_000).log;
    log = addSessionToLog(log, 40 * 60_000).log;
    expect(log.hours).toBeCloseTo(2 + 50 / 60);
    expect(log.trackedMs).toBe(50 * 60_000);
  });
});

describe('release requirements: Recycle Bin retention and integrity', () => {
  it('expires at exactly 72 hours and purges only at/after the boundary', () => {
    const deletedAt = 1_000_000;
    const item: TrashItem = { id: 'trash-exact', kind: 'log', label: 'Expired test', deletedAt, log: validLog() };
    expect(isExpired(item, deletedAt + TRASH_RETENTION_MS - 1)).toBe(false);
    expect(isExpired(item, deletedAt + TRASH_RETENTION_MS)).toBe(true);
    const workspace = { ...base(), trash: [item] };
    expect(purgeExpired(workspace, deletedAt + TRASH_RETENTION_MS - 1)).toBe(workspace);
    expect(purgeExpired(workspace, deletedAt + TRASH_RETENTION_MS).trash).toEqual([]);
  });

  it('soft-deletes a log, excludes it from active totals, and restores it intact', () => {
    const workspace = base();
    const before = workspace.logs.find(log => log.id === 'log-4')!;
    const beforeTotal = sumHours(workspace.logs);
    const deleted = trashLog(workspace, before.id, 10_000, 'trash-log-4');
    expect(deleted.logs).not.toContainEqual(before);
    expect(sumHours(deleted.logs)).toBe(beforeTotal - loggedHours(before));
    expect(deleted.trash[0]).toMatchObject({ kind: 'log', label: before.task, log: before });
    const restored = restoreFromTrash(deleted, 'trash-log-4', 10_001).workspace;
    expect(restored.logs).toContainEqual(before);
    expect(restored.trash).toHaveLength(0);
  });

  it('blocks restoring a log whose project is missing or still in the bin', () => {
    const log = validLog({ projectId: 'deleted-project' });
    const project = { id: 'deleted-project', code: 'INT-99', name: 'Deleted project', type: 'Internal' as const };
    const workspace = base();
    workspace.trash = [
      { id: 'trash-log', kind: 'log', label: log.task, deletedAt: 0, log },
      { id: 'trash-project', kind: 'project', label: project.name, deletedAt: 0, project, milestones: [], tasks: [] }
    ];
    expect(() => restoreFromTrash(workspace, 'trash-log', 1)).toThrow(/restore the project first/i);
    workspace.trash = workspace.trash.filter(item => item.kind !== 'project');
    expect(() => restoreFromTrash(workspace, 'trash-log', 1)).toThrow(/project was deleted/i);
  });

  it('restores a plan exactly as it was, keeping a missing project for the person to resolve', () => {
    const workspace = base();
    workspace.plans.weekly['2026-12-07'] = [{ id: 'plan-release', action: 'Verify release', projectId: 'missing', dueDate: '', priority: 'High', status: 'Not started', notes: '' }];
    const deleted = trashPlanItem(workspace, 'weekly', '2026-12-07', 'plan-release', 0, 'trash-plan');
    const restored = restoreFromTrash(deleted, 'trash-plan', 1);
    expect(restored.workspace.plans.weekly['2026-12-07'][0].projectId).toBe('missing');
    expect(findOrphanPlanProjects(restored.workspace).map(group => group.projectId)).toEqual(['missing']);
  });

  it('blocks deleting a project that is still used by an action plan', () => {
    const workspace = base();
    workspace.plans.weekly['2026-12-07'] = [{ id: 'planned-project', action: 'Keep relationship', projectId: 'p2', dueDate: '', priority: 'Medium', status: 'Not started', notes: '' }];
    expect(() => trashProject(workspace, 'p2', 0, 'trash-project')).toThrow(/used by 1 action plan item/i);
  });

  it('does not require an output for Done entries, including when restoring them', () => {
    const workspace = base();
    workspace.logs.push(validLog({ id: 'done-no-output', status: 'Done', output: '' }));
    expect(() => validateWorkspace(workspace)).not.toThrow();
    const log = validLog({ id: 'done-in-trash', status: 'Done', output: ' ' });
    workspace.trash = [{ id: 'trash-done', kind: 'log', label: log.task, deletedAt: 0, log }];
    expect(() => restoreFromTrash(workspace, 'trash-done', 1)).not.toThrow();
  });
});

describe('release requirements: backup compatibility and tampering', () => {
  it('loads an old backup with neither trash nor trackedMs', () => {
    const old = structuredClone(base()) as unknown as Record<string, unknown>;
    delete old.trash;
    for (const log of old.logs as Record<string, unknown>[]) delete log.trackedMs;
    const restored = parseJsonBackup(JSON.stringify(old));
    expect(restored.trash).toEqual([]);
    expect(restored.logs.every(log => log.trackedMs === undefined)).toBe(true);
  });

  it('rejects malformed relationships and preserves required defaults', () => {
    const tampered = base();
    tampered.logs[0].projectId = 'not-present';
    expect(() => parseJsonBackup(JSON.stringify(tampered))).toThrow(/invalid work entry/i);
    expect(DEFAULT_STATUSES).toContain('In progress');
  });

  it('rejects duplicate entity identifiers that make edits and deletes ambiguous', () => {
    const duplicateLog = base();
    duplicateLog.logs.push({ ...duplicateLog.logs[0] });
    expect(() => validateWorkspace(duplicateLog)).toThrow(/duplicate identifiers/i);

    const duplicateProject = base();
    duplicateProject.projects[1].id = duplicateProject.projects[0].id;
    duplicateProject.projects[1].name = 'Different name';
    expect(() => validateWorkspace(duplicateProject)).toThrow(/duplicate identifiers/i);
  });

  it('keeps action-plan items whose project is missing and reports them for the person to resolve', () => {
    const workspace = base();
    const orphan = { id: 'orphan', action: 'Orphan action', projectId: 'missing', dueDate: '', priority: 'Medium' as const, status: 'Not started' as const, notes: '' };
    workspace.plans.monthly['2026-12'] = [orphan, { ...orphan, id: 'unassigned', projectId: '' }];
    workspace.plans.weekly['2026-12-07'] = [{ ...orphan, id: 'orphan-2' }, { ...orphan, id: 'linked', projectId: 'p1' }];
    const loaded = validateWorkspace(workspace);
    expect(loaded.plans.monthly['2026-12']).toHaveLength(2);
    const groups = findOrphanPlanProjects(loaded);
    expect(groups).toHaveLength(1);
    expect(groups[0].projectId).toBe('missing');
    expect(groups[0].items.map(entry => entry.item.id).sort()).toEqual(['orphan', 'orphan-2']);
  });

  it('relinks only the items of the missing project, in weekly and monthly plans', () => {
    const workspace = base();
    const orphan = { id: 'a', action: 'A', projectId: 'missing', dueDate: '', priority: 'Medium' as const, status: 'Not started' as const, notes: '' };
    workspace.plans.monthly['2026-12'] = [orphan, { ...orphan, id: 'b', projectId: 'p2' }];
    workspace.plans.weekly['2026-12-07'] = [{ ...orphan, id: 'c' }];
    const relinked = relinkPlanProject(workspace, 'missing', 'p1');
    expect(relinked.plans.monthly['2026-12'].map(item => item.projectId)).toEqual(['p1', 'p2']);
    expect(relinked.plans.weekly['2026-12-07'][0].projectId).toBe('p1');
    expect(findOrphanPlanProjects(relinked)).toEqual([]);
    // Recreating a project with the missing id resolves its actions without editing them.
    expect(findOrphanPlanProjects({ ...workspace, projects: [...workspace.projects, { id: 'missing', code: 'NEW-01', name: 'Recreated', type: 'Internal' }] })).toEqual([]);
  });

  it('accepts a legacy imported workspace without In progress for timer-finish repair', () => {
    const workspace = base();
    workspace.statuses = workspace.statuses.filter(status => status !== 'In progress');
    workspace.logs = workspace.logs.map(log => log.status === 'In progress' ? { ...log, status: 'Not started' } : log);
    expect(validateWorkspace(workspace).statuses).not.toContain('In progress');
  });
});

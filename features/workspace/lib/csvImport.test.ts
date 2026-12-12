import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_WORKSPACE } from '../model';
import { importCsvEntries, importedMinutes } from './csvImport';
import { toCsv } from './export';
import { toMinutes } from './duration';
import { cloneWorkspace, validateWorkspace } from './validation';

let counter = 0;
const makeId = () => `id-${++counter}`;

describe('importedMinutes', () => {
  it.each([
    ['3.5', '', 210], ['0.6667', '', 40], ['0.3333', '', 20], ['1h 30m', '', 90], ['', '45m', 45], ['0.0833', '', 5]
  ])('Hours %j / Time spent %j → %i', (hours, spent, minutes) => expect(importedMinutes(hours, spent)).toBe(minutes));
  it.each([['0.1', ''], ['0', ''], ['25', ''], ['', ''], ['abc', '']])('refuses %j', (hours, spent) => expect(importedMinutes(hours, spent)).toBeNull());
});

describe('importCsvEntries', () => {
  it('imports every row of the workbook import template, rounding thirds to the minute', () => {
    const text = readFileSync(new URL('../../../public/templates/work-log-import-template.csv', import.meta.url), 'utf8');
    const dataRows = text.trim().split(/\r?\n/).length - 1;
    const { workspace, added, skipped } = importCsvEntries(cloneWorkspace(DEFAULT_WORKSPACE), text, makeId);
    expect(skipped).toBe(0);
    expect(added).toBe(dataRows);
    expect(() => validateWorkspace(workspace)).not.toThrow();
    const reported = workspace.logs.find(log => log.task === 'Documenting and reporting identified issues');
    expect(reported && toMinutes(reported.hours)).toBe(40);
  });
  it('round-trips its own CSV export, including the Time spent column', () => {
    const start = importCsvEntries(cloneWorkspace(DEFAULT_WORKSPACE), 'Date,Project,Task description,Hours\n2026-12-01,Alpha,Write spec,1.5\n2026-12-02,Alpha,Review,0.0833\n', makeId).workspace;
    const name = (id: string) => start.projects.find(project => project.id === id)?.name ?? '';
    const csv = toCsv(start, name, () => 'Internal', date => date, date => date);
    expect(csv).toContain('"1.5","1h 30m"');
    const again = importCsvEntries(cloneWorkspace(DEFAULT_WORKSPACE), csv, makeId);
    expect(again.added).toBe(2);
    expect(again.workspace.logs.map(log => toMinutes(log.hours)).sort((a, b) => a - b)).toEqual([5, 90]);
  });
  it('accepts a file with only a Time spent column', () => {
    const { added } = importCsvEntries(cloneWorkspace(DEFAULT_WORKSPACE), 'Date,Project,Task description,Time spent\n2026-12-01,Alpha,Write spec,2h 15m\n', makeId);
    expect(added).toBe(1);
  });
  it('rejects a file without a duration column', () => {
    expect(() => importCsvEntries(cloneWorkspace(DEFAULT_WORKSPACE), 'Date,Project,Task description\n2026-12-01,Alpha,Spec\n', makeId)).toThrow(/Hours/);
  });
});

describe('stored hours are snapped to minutes on load', () => {
  it('keeps legacy 4-decimal values and makes them exact', () => {
    const workspace = cloneWorkspace(DEFAULT_WORKSPACE);
    workspace.projects.push({ id: 'p', code: 'INT-01', name: 'P', type: 'Internal' });
    workspace.logs.push({ id: 'l', date: '2026-12-01', projectId: 'p', task: 't', category: workspace.categories[0], hours: 0.6667, status: 'Done', output: '', notes: '' });
    expect(validateWorkspace(workspace).logs[0].hours).toBe(40 / 60);
  });
});

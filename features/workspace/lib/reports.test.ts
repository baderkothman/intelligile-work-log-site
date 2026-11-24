import { describe, expect, it } from 'vitest';
import { MonthlyReportSchema, WeeklyReportSchema } from '../model';
import { REPORT_LIMITS, cleanReportRows, newReportRow } from './reports';

describe('cleanReportRows', () => {
  it('trims text and drops rows that were added but never filled in', () => {
    const rows = [{ ...newReportRow.action(), action: '  Ship v2  ', status: ' Done ' }, newReportRow.action()];
    const [only, ...rest] = cleanReportRows(rows);
    expect(rest).toEqual([]);
    expect(only).toMatchObject({ action: 'Ship v2', status: 'Done' });
  });
  it('keeps the row id and non-text values untouched', () => {
    const row = { ...newReportRow.attendance(), name: ' Sara ', attendedDays: 5 };
    expect(cleanReportRows([row])).toEqual([{ ...row, name: 'Sara' }]);
  });
  it('drops a row whose only value is a number (no name to report it under)', () => {
    expect(cleanReportRows([{ ...newReportRow.attendance(), attendedDays: 4 }])).toEqual([]);
  });
});

describe('newReportRow', () => {
  it('creates unique ids', () => {
    expect(newReportRow.action().id).not.toBe(newReportRow.action().id);
  });
});

// The editor's limits must match the schema, or users could add rows that then fail to save.
describe('REPORT_LIMITS', () => {
  const filled = <T,>(count: number, make: () => T) => Array.from({ length: count }, make);
  it('weekly limits are exactly what the schema accepts', () => {
    const atLimit = { actions: filled(REPORT_LIMITS.actions, newReportRow.action), attendance: filled(REPORT_LIMITS.attendance, newReportRow.attendance), highlights: filled(REPORT_LIMITS.highlights, newReportRow.highlight), challenges: filled(REPORT_LIMITS.weeklyChallenges, newReportRow.challenge), nextActions: filled(REPORT_LIMITS.nextActions, newReportRow.action) };
    expect(WeeklyReportSchema.safeParse(atLimit).success).toBe(true);
    expect(WeeklyReportSchema.safeParse({ ...atLimit, actions: [...atLimit.actions, newReportRow.action()] }).success).toBe(false);
  });
  it('monthly limits are exactly what the schema accepts', () => {
    const atLimit = { challenges: filled(REPORT_LIMITS.monthlyChallenges, newReportRow.challenge), priorities: filled(REPORT_LIMITS.priorities, newReportRow.priority) };
    expect(MonthlyReportSchema.safeParse(atLimit).success).toBe(true);
    expect(MonthlyReportSchema.safeParse({ ...atLimit, priorities: [...atLimit.priorities, newReportRow.priority()] }).success).toBe(false);
  });
});

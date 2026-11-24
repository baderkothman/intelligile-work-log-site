import type { MonthlyReport, ReportAction, ReportChallenge, ReportHighlight, ReportPriority, ReportProfile, ReportAttendance, WeeklyReport } from '../model';

export const emptyWeeklyReport = (): WeeklyReport => ({ actions: [], attendance: [], highlights: [], challenges: [], nextActions: [] });
export const emptyMonthlyReport = (): MonthlyReport => ({ challenges: [], priorities: [] });

// Row limits mirror the schema in model.ts (and the slots available in the report templates).
export const REPORT_LIMITS = { actions: 8, attendance: 8, highlights: 8, weeklyChallenges: 6, nextActions: 10, monthlyChallenges: 3, priorities: 4 } as const;

// randomUUID exists only in secure contexts (https, localhost); fall back when the app is opened over plain http.
const rowId = (prefix: string) => typeof crypto !== 'undefined' && 'randomUUID' in crypto ? `${prefix}-${crypto.randomUUID()}` : `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
export const newReportRow = {
  action: (): ReportAction => ({ id: rowId('action'), action: '', project: '', dueDate: '', status: '', comment: '', priority: '', owner: '' }),
  attendance: (): ReportAttendance => ({ id: rowId('attendance'), name: '', attendedDays: 0, comment: '' }),
  highlight: (): ReportHighlight => ({ id: rowId('highlight'), code: '', highlight: '', owner: '' }),
  challenge: (): ReportChallenge => ({ id: rowId('challenge'), challenge: '', project: '', impact: '', support: '', byWhen: '' }),
  priority: (): ReportPriority => ({ id: rowId('priority'), project: '', priority: '', targetDate: '', estimatedHours: '' })
};

/** Trims text fields and drops rows whose text fields are all empty (an "Add" pressed but never filled in). */
export function cleanReportRows<T extends { id: string }>(rows: T[]): T[] {
  return rows
    .map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, typeof value === 'string' && key !== 'id' ? value.trim() : value])) as T)
    .filter(row => Object.entries(row).some(([key, value]) => key !== 'id' && typeof value === 'string' && value !== ''));
}

export const profileDefaults: ReportProfile = { employeeName: 'Omar', role: 'Intern', reportsTo: 'Fadila Al Yassin', facilitator: '', preparedFor: 'Intelligile', weeklyStatus: 'Final', monthlyStatus: 'Final' };

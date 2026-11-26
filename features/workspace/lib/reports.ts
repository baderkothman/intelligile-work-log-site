import { STANDUP_DAYS, type MonthlyReport, type PersonalAttendance, type ReportAction, type ReportChallenge, type ReportHighlight, type ReportPriority, type ReportProfile, type WeeklyReport } from '../model';

export const emptyWeeklyReport = (): WeeklyReport => ({ actions: [], attendance: [], highlights: [], challenges: [], nextActions: [] });
export const emptyMonthlyReport = (): MonthlyReport => ({ challenges: [], priorities: [] });

// Row limits mirror the schema in model.ts (and the slots available in the report templates).
export const REPORT_LIMITS = { actions: 8, highlights: 8, weeklyChallenges: 6, nextActions: 10, monthlyChallenges: 3, priorities: 4 } as const;

export const blankStandupDays = (): NonNullable<PersonalAttendance['days']> => Array.from({ length: STANDUP_DAYS }, () => '');
export const newPersonalAttendance = (): PersonalAttendance => ({ attendedDays: 0, comment: '', days: blankStandupDays() });
export const attendanceCount = (row: PersonalAttendance) => row.days?.filter(day => day === 'Present').length ?? row.attendedDays;

export function getPersonalAttendance(report: WeeklyReport | undefined, employeeName: string): PersonalAttendance | null {
  if (!report) return null;
  if (report.personalAttendance !== undefined) return report.personalAttendance;

  const name = employeeName.trim().toLowerCase();
  const legacy = name && report.attendance.find(row => row.name.trim().toLowerCase() === name);
  return legacy ? { attendedDays: legacy.attendedDays, comment: legacy.comment, days: legacy.days } : null;
}

export function cleanPersonalAttendance(draft: PersonalAttendance): PersonalAttendance | null {
  const comment = draft.comment.trim();
  if (!comment && draft.days?.every(day => !day)) return null;
  return { ...draft, comment, attendedDays: attendanceCount(draft) };
}

// randomUUID exists only in secure contexts (https, localhost); fall back when the app is opened over plain http.
const rowId = (prefix: string) => typeof crypto !== 'undefined' && 'randomUUID' in crypto ? `${prefix}-${crypto.randomUUID()}` : `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
export const newReportRow = {
  action: (): ReportAction => ({ id: rowId('action'), action: '', project: '', dueDate: '', status: '', comment: '', priority: '', owner: '' }),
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

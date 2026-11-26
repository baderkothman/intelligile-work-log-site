import { z } from 'zod';

export const PROJECT_TYPES = ['Internal', 'External', 'Admin'] as const;
export const DEFAULT_CATEGORIES = [
  '1. Client Meeting & Communication', '2. Internal Meeting & Discussion', '3. R&D (learning)',
  '4. Modeling', '5. Develop Content', '6. Project Management', '7. Admin & Other'
] as const;
export const DEFAULT_STATUSES = ['Done', 'In progress', 'Not started', 'On hold'] as const;

// `code` is an optional short reference (e.g. "EXT-01") used where a name won't fit, such as the report decks. Older data has none.
export const PROJECT_CODE_MAX = 12;
export const ProjectSchema = z.object({ id: z.string().min(1).max(120), code: z.string().trim().max(PROJECT_CODE_MAX).default(''), name: z.string().trim().min(1).max(120), type: z.enum(PROJECT_TYPES) });
export const LogSchema = z.object({
  id: z.string().min(1).max(120), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), projectId: z.string().min(1).max(120),
  task: z.string().trim().min(1).max(300), category: z.string().trim().min(1).max(120),
  hours: z.number().finite().min(0.5).max(24), status: z.string().trim().min(1).max(60),
  output: z.string().max(300), notes: z.string().max(2000)
});
const ReportId = z.string().min(1).max(120);
export const ReportProfileSchema = z.object({ employeeName: z.string().max(120), role: z.string().max(120), reportsTo: z.string().max(120), facilitator: z.string().max(120), preparedFor: z.string().max(120), weeklyStatus: z.string().max(40), monthlyStatus: z.string().max(40) });
export const ReportActionSchema = z.object({ id: ReportId, action: z.string().max(300), project: z.string().max(120), dueDate: z.string().max(80), status: z.string().max(60), comment: z.string().max(300), priority: z.string().max(40), owner: z.string().max(120) });
export const STANDUP_DAYS = 6;
export const STANDUP_STATUSES = ['Present', 'Absent', 'Excused'] as const;
const PersonalAttendanceSchema = z.object({
  attendedDays: z.number().int().min(0).max(STANDUP_DAYS),
  comment: z.string().max(300),
  // Older weekly reports store only the total. A blank day has no recorded status.
  days: z.array(z.union([z.enum(STANDUP_STATUSES), z.literal('')])).length(STANDUP_DAYS).optional()
});
const ReportAttendanceSchema = PersonalAttendanceSchema.extend({ id: ReportId, name: z.string().max(120) });
export const ReportHighlightSchema = z.object({ id: ReportId, code: z.string().max(80), highlight: z.string().max(300), owner: z.string().max(120) });
export const ReportChallengeSchema = z.object({ id: ReportId, challenge: z.string().max(300), project: z.string().max(120), impact: z.string().max(300), support: z.string().max(300), byWhen: z.string().max(80) });
export const ReportPrioritySchema = z.object({ id: ReportId, project: z.string().max(120), priority: z.string().max(300), targetDate: z.string().max(80), estimatedHours: z.string().max(30) });
export const WeeklyReportSchema = z.object({
  actions: z.array(ReportActionSchema).max(8),
  attendance: z.array(ReportAttendanceSchema).max(8), // Legacy records kept for backup compatibility.
  personalAttendance: PersonalAttendanceSchema.nullable().optional(),
  highlights: z.array(ReportHighlightSchema).max(8),
  challenges: z.array(ReportChallengeSchema).max(6),
  nextActions: z.array(ReportActionSchema).max(10)
});
export const MonthlyReportSchema = z.object({ challenges: z.array(ReportChallengeSchema).max(3), priorities: z.array(ReportPrioritySchema).max(4) });
export const ReportsSchema = z.object({ profile: ReportProfileSchema, weekly: z.record(z.string(), WeeklyReportSchema), monthly: z.record(z.string(), MonthlyReportSchema) });
export const DEFAULT_REPORTS: z.infer<typeof ReportsSchema> = { profile: { employeeName: 'Omar', role: 'Intern', reportsTo: 'Fadila Al Yassin', facilitator: '', preparedFor: 'Intelligile', weeklyStatus: 'Final', monthlyStatus: 'Final' }, weekly: {}, monthly: {} };
// Action plans: what you intend to do in a week or a month, tracked to done. Keyed by the week's Monday (YYYY-MM-DD)
// or the month (YYYY-MM). Statuses are fixed (not the editable log statuses) so removing a log status can't break a plan.
export const PLAN_STATUSES = ['Not started', 'In progress', 'On hold', 'Done'] as const;
export const PLAN_PRIORITIES = ['High', 'Medium', 'Low'] as const;
export const PlanItemSchema = z.object({
  id: z.string().min(1).max(120), action: z.string().trim().min(1).max(300), projectId: z.string().max(120), // '' = no project
  dueDate: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]), priority: z.enum(PLAN_PRIORITIES),
  status: z.enum(PLAN_STATUSES), notes: z.string().max(1000)
});
export const PLAN_LIMIT = 50;
const PlanListSchema = z.array(PlanItemSchema).max(PLAN_LIMIT);
export const PlansSchema = z.object({ weekly: z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), PlanListSchema), monthly: z.record(z.string().regex(/^\d{4}-\d{2}$/), PlanListSchema) });
export const EMPTY_PLANS: z.infer<typeof PlansSchema> = { weekly: {}, monthly: {} };
export const WorkspaceSchema = z.object({ version: z.literal(1), projects: z.array(ProjectSchema).max(500), categories: z.array(z.string().trim().min(1).max(120)).max(200), statuses: z.array(z.string().trim().min(1).max(60)).max(100), logs: z.array(LogSchema).max(10000), reports: ReportsSchema.default(DEFAULT_REPORTS), plans: PlansSchema.default(EMPTY_PLANS) });

export type Project = z.infer<typeof ProjectSchema>;
export type WorkLog = z.infer<typeof LogSchema>;
export type Workspace = z.infer<typeof WorkspaceSchema>;
export type ProjectType = Project['type'];
export type ReportProfile = z.infer<typeof ReportProfileSchema>;
export type ReportAction = z.infer<typeof ReportActionSchema>;
export type PersonalAttendance = z.infer<typeof PersonalAttendanceSchema>;
export type ReportHighlight = z.infer<typeof ReportHighlightSchema>;
export type ReportChallenge = z.infer<typeof ReportChallengeSchema>;
export type ReportPriority = z.infer<typeof ReportPrioritySchema>;
export type WeeklyReport = z.infer<typeof WeeklyReportSchema>;
export type MonthlyReport = z.infer<typeof MonthlyReportSchema>;
export type PlanItem = z.infer<typeof PlanItemSchema>;
export type PlanStatus = PlanItem['status'];
export type PlanPriority = PlanItem['priority'];
export type Plans = z.infer<typeof PlansSchema>;

export const EXAMPLE_WORKSPACE: Workspace = {
  version: 1,
  reports: DEFAULT_REPORTS,
  plans: EMPTY_PLANS,
  projects: [
    { id: 'p1', code: 'INT-01', name: 'Example – Internal project 1', type: 'Internal' },
    { id: 'p2', code: 'INT-02', name: 'Example – Internal project 2', type: 'Internal' },
    { id: 'p3', code: 'EXT-01', name: 'Example – Client project 1', type: 'External' },
    { id: 'p4', code: 'EXT-02', name: 'Example – Client project 2', type: 'External' },
    { id: 'p5', code: 'ADM', name: 'Administrative & other', type: 'Admin' }
  ],
  categories: [...DEFAULT_CATEGORIES],
  statuses: [...DEFAULT_STATUSES],
  logs: [
    { id: 'example-1', date: '2026-11-02', projectId: 'p3', task: 'Client meeting to review deliverable', category: DEFAULT_CATEGORIES[0], hours: 2, status: 'Done', output: '', notes: '' },
    { id: 'example-2', date: '2026-11-02', projectId: 'p3', task: 'Update deliverable after client comments', category: DEFAULT_CATEGORIES[4], hours: 4, status: 'In progress', output: '', notes: 'Waiting for client data' },
    { id: 'example-3', date: '2026-11-02', projectId: 'p5', task: 'Weekly team meeting', category: DEFAULT_CATEGORIES[1], hours: 1, status: 'Done', output: '', notes: '' },
    { id: 'example-4', date: '2026-11-03', projectId: 'p1', task: 'Develop model, iteration 2', category: DEFAULT_CATEGORIES[3], hours: 5, status: 'Done', output: 'Model v2', notes: '' },
    { id: 'example-5', date: '2026-11-03', projectId: 'p4', task: 'Prepare project plan and follow up with team', category: DEFAULT_CATEGORIES[5], hours: 2, status: 'Done', output: 'Project plan', notes: '' }
  ]
};

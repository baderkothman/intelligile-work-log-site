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
  // Hours may be 0 for work that hasn't started or has only just begun. `trackedMs` is the time recorded by timers (see lib/timers.ts),
  // kept so repeated timer sessions add up without rounding drift. Older entries have neither concern and stay valid.
  hours: z.number().finite().min(0).max(24), status: z.string().trim().min(1).max(60),
  output: z.string().max(300), notes: z.string().max(2000), trackedMs: z.number().finite().min(0).optional(),
  // The project-board task card this entry was logged against (see TASK_STATUSES below). Older entries have none, and
  // the card may since have been deleted: the entry stays valid either way.
  taskId: z.string().min(1).max(120).optional()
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
export const DEFAULT_REPORTS: z.infer<typeof ReportsSchema> = {
  profile: { employeeName: '', role: '', reportsTo: '', facilitator: '', preparedFor: '', weeklyStatus: 'Final', monthlyStatus: 'Final' },
  weekly: {},
  monthly: {}
};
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
// Project boards: each project can be split into milestones (the board's columns, in array order) holding predefined task
// cards (also in array order). A card isn't in the daily log until the person starts a timer on it or logs time for it.
export const TASK_STATUSES = ['To do', 'In progress', 'Done'] as const;
export const ESTIMATE_MAX_MINUTES = 99_999;
export const MilestoneSchema = z.object({
  id: z.string().min(1).max(120), projectId: z.string().min(1).max(120), name: z.string().trim().min(1).max(120),
  dueDate: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
});
export const ProjectTaskSchema = z.object({
  id: z.string().min(1).max(120), projectId: z.string().min(1).max(120), milestoneId: z.string().max(120), // '' = no milestone
  title: z.string().trim().min(1).max(300), category: z.string().trim().min(1).max(120),
  estimateMinutes: z.number().int().min(0).max(ESTIMATE_MAX_MINUTES), // 0 = no estimate
  status: z.enum(TASK_STATUSES), notes: z.string().max(2000)
});
export const MILESTONE_LIMIT = 2000;
export const TASK_LIMIT = 5000;

// Recycle Bin: deleted records are moved here (not erased) and purged once RETENTION has passed since `deletedAt`.
// `deletedAt` is epoch milliseconds so the countdown survives reloads and restarts.
export const TRASH_RETENTION_HOURS = 72;
export const TRASH_RETENTION_MS = TRASH_RETENTION_HOURS * 60 * 60 * 1000;
const TrashBase = { id: z.string().min(1).max(120), label: z.string().max(300), deletedAt: z.number().int().min(0) };
export const TrashItemSchema = z.discriminatedUnion('kind', [
  z.object({ ...TrashBase, kind: z.literal('log'), log: LogSchema }),
  // A project takes its board with it, and gets it back when restored. Older bin items have no board.
  z.object({ ...TrashBase, kind: z.literal('project'), project: ProjectSchema, milestones: z.array(MilestoneSchema).default([]), tasks: z.array(ProjectTaskSchema).default([]) }),
  z.object({ ...TrashBase, kind: z.literal('milestone'), milestone: MilestoneSchema, tasks: z.array(ProjectTaskSchema).default([]) }),
  z.object({ ...TrashBase, kind: z.literal('task'), task: ProjectTaskSchema }),
  z.object({ ...TrashBase, kind: z.literal('plan'), scope: z.enum(['weekly', 'monthly']), period: z.string().max(10), item: PlanItemSchema })
]);
export const TRASH_LIMIT = 1000;
export const WorkspaceSchema = z.object({ version: z.literal(1), projects: z.array(ProjectSchema).max(500), categories: z.array(z.string().trim().min(1).max(120)).max(200), statuses: z.array(z.string().trim().min(1).max(60)).max(100), logs: z.array(LogSchema).max(10000), reports: ReportsSchema.default(DEFAULT_REPORTS), plans: PlansSchema.default(EMPTY_PLANS), milestones: z.array(MilestoneSchema).max(MILESTONE_LIMIT).default([]), tasks: z.array(ProjectTaskSchema).max(TASK_LIMIT).default([]), trash: z.array(TrashItemSchema).max(TRASH_LIMIT).default([]) });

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
export type TrashItem = z.infer<typeof TrashItemSchema>;
export type Milestone = z.infer<typeof MilestoneSchema>;
export type ProjectTask = z.infer<typeof ProjectTaskSchema>;
export type TaskStatus = ProjectTask['status'];

export const DEFAULT_WORKSPACE: Workspace = {
  version: 1,
  reports: DEFAULT_REPORTS,
  plans: EMPTY_PLANS,
  trash: [],
  milestones: [],
  tasks: [],
  projects: [],
  categories: [...DEFAULT_CATEGORIES],
  statuses: [...DEFAULT_STATUSES],
  logs: []
};

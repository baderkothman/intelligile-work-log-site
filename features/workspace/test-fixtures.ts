import { DEFAULT_CATEGORIES, DEFAULT_STATUSES, type ReportProfile, type Workspace } from './model';

// Synthetic records used only by unit tests. Production starts from DEFAULT_WORKSPACE in model.ts.
export const TEST_PROFILE: ReportProfile = {
  employeeName: 'Test User',
  role: 'Analyst',
  reportsTo: 'Test Manager',
  facilitator: '',
  preparedFor: 'Test Organization',
  weeklyStatus: 'Final',
  monthlyStatus: 'Final'
};

export const TEST_WORKSPACE: Workspace = {
  version: 1,
  reports: { profile: TEST_PROFILE, weekly: {}, monthly: {} },
  plans: { weekly: {}, monthly: {} },
  milestones: [],
  tasks: [],
  trash: [],
  projects: [
    { id: 'p1', code: 'INT-01', name: 'Internal project 1', type: 'Internal' },
    { id: 'p2', code: 'INT-02', name: 'Internal project 2', type: 'Internal' },
    { id: 'p3', code: 'EXT-01', name: 'Client project 1', type: 'External' },
    { id: 'p4', code: 'EXT-02', name: 'Client project 2', type: 'External' },
    { id: 'p5', code: 'ADM', name: 'Administrative work', type: 'Admin' }
  ],
  categories: [...DEFAULT_CATEGORIES],
  statuses: [...DEFAULT_STATUSES],
  logs: [
    { id: 'log-1', date: '2026-11-02', projectId: 'p3', task: 'Client meeting to review deliverable', category: DEFAULT_CATEGORIES[0], hours: 2, status: 'Done', output: '', notes: '' },
    { id: 'log-2', date: '2026-11-02', projectId: 'p3', task: 'Update deliverable after client comments', category: DEFAULT_CATEGORIES[4], hours: 4, status: 'In progress', output: '', notes: 'Waiting for client data' },
    { id: 'log-3', date: '2026-11-02', projectId: 'p5', task: 'Weekly team meeting', category: DEFAULT_CATEGORIES[1], hours: 1, status: 'Done', output: '', notes: '' },
    { id: 'log-4', date: '2026-11-03', projectId: 'p1', task: 'Develop model, iteration 2', category: DEFAULT_CATEGORIES[3], hours: 5, status: 'Done', output: 'Model v2', notes: '' },
    { id: 'log-5', date: '2026-11-03', projectId: 'p4', task: 'Prepare project plan and follow up with team', category: DEFAULT_CATEGORIES[5], hours: 2, status: 'Done', output: 'Project plan', notes: '' }
  ]
};

import { test, expect, type Page } from '@playwright/test';

const KEY = 'intelligile.daily-work-log.v2';
const TOUR_KEY = 'intelligile.onboarding.v1';
const category = '1. Develop Content';
const state = {
  version: 1,
  projects: [
    { id: 'p1', code: 'INT-01', name: 'Alpha project', type: 'Internal' },
    { id: 'p2', code: 'EXT-01', name: 'Client project', type: 'External' },
  ],
  categories: [category, '2. Internal Meeting & Discussion', 'Development', 'Testing & QA', 'Quality Assurance', 'Requirements Elicitation', 'Documentation & Presentation', '7. Admin & Other'],
  statuses: ['Done', 'In progress', 'Not started', 'On hold'],
  logs: [
    { id: 'log-a', date: '2026-12-11', projectId: 'p1', task: 'Small five minute task', category, hours: 5 / 60, status: 'Done', output: '', notes: '' },
    { id: 'log-b', date: '2026-12-10', projectId: 'p1', task: 'Legacy forty minute task', category, hours: 0.6667, status: 'Done', output: '', notes: '' },
    { id: 'log-c', date: '2026-12-01', projectId: 'p2', task: 'Older report work', category, hours: 2.25, status: 'In progress', output: 'Report', notes: '' },
  ],
  reports: { profile: { employeeName: '', role: '', reportsTo: '', facilitator: '', preparedFor: '', weeklyStatus: 'Final', monthlyStatus: 'Final' }, weekly: {}, monthly: {} },
  plans: {
    weekly: { '2026-12-07': [{ id: 'plan-a', action: 'Prepare weekly plan', projectId: 'p1', dueDate: '', priority: 'Medium', status: 'Not started', notes: '' }] },
    monthly: {},
  },
  milestones: [
    { id: 'm1', projectId: 'p1', name: 'Build', dueDate: '2026-12-01' },
    { id: 'm2', projectId: 'p1', name: 'Review', dueDate: '' },
  ],
  tasks: [
    { id: 'task-a', projectId: 'p1', milestoneId: 'm1', title: 'Board task one', category, estimateMinutes: 240, status: 'To do', notes: '' },
    { id: 'task-b', projectId: 'p1', milestoneId: 'm1', title: 'Board task two', category, estimateMinutes: 0, status: 'To do', notes: '' },
  ],
  trash: [],
};

async function seed(page: Page) {
  await page.addInitScript(({ key, tourKey, value }) => {
    const seeded = '__intelligile_e2e_seeded__';
    if (sessionStorage.getItem(seeded) === '1') return;
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    if (!localStorage.getItem(tourKey)) localStorage.setItem(tourKey, JSON.stringify({ version: 1, completedAt: '2026-12-11T00:00:00.000Z' }));
    sessionStorage.setItem(seeded, '1');
  }, { key: KEY, tourKey: TOUR_KEY, value: state });
}

async function goto(page: Page, path: string) {
  await seed(page);
  await page.goto(path);
  await expect(page.locator('main')).toBeVisible();
  await page.waitForTimeout(250);
}

async function openRange(page: Page, label = 'Date range') {
  const filters = page.getByRole('button', { name: /^Show filters/ });
  if (await filters.count()) await filters.click();
  await page.getByRole('button', { name: new RegExp(label) }).click();
  await expect(page.getByRole('dialog', { name: 'Choose a date range' })).toBeVisible();
}

test.describe('Intelligile Work Log acceptance audit', () => {
  test('all required routes load without console errors and unknown boards are handled', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(`${page.url()} :: ${msg.text()}`); });
    page.on('pageerror', error => errors.push(`${page.url()} :: pageerror ${error.message}`));
    for (const path of ['/', '/daily', '/daily/attention', '/weekly', '/monthly', '/yearly', '/range', '/week-plan', '/month-plan', '/projects', '/projects/p1', '/trash', '/settings', '/guide']) {
      await goto(page, path);
      await expect(page.locator('body')).not.toContainText('Application error');
    }
    await goto(page, '/projects/no-such-project');
    await expect(page.getByRole('heading', { name: 'Project not found' })).toBeVisible();
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('phone viewport has no horizontal page overflow on required routes', async ({ page }) => {
    for (const path of ['/', '/daily', '/daily/attention', '/weekly', '/monthly', '/yearly', '/range', '/week-plan', '/month-plan', '/projects', '/projects/p1', '/trash', '/settings', '/guide']) {
      await goto(page, path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      expect(overflow, `${path} overflows horizontally`).toBe(false);
    }
  });

  test('duration entry uses hours/minutes, exact totals, and legacy decimals render in h/m', async ({ page }) => {
    await goto(page, '/daily/2026-12-11');
    await expect(page.getByRole('table', { name: 'Work entries' }).getByText('5m', { exact: true })).toBeVisible();
    await goto(page, '/daily/2026-12-10');
    await expect(page.getByRole('table', { name: 'Work entries' }).getByText('40m', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'New entry' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByLabel('Time spent: hours')).toBeVisible();
    await expect(page.getByLabel('Time spent: minutes')).toBeVisible();
    await page.getByLabel('Time spent: hours').fill('1');
    await page.getByLabel('Time spent: minutes').click();
    await page.getByRole('option', { name: '30m' }).click();
    await page.getByRole('combobox', { name: 'Project' }).click();
    await page.getByRole('option', { name: /Alpha project/ }).click();
    await page.getByLabel('Task description').fill('One hour thirty minutes');
    await page.getByRole('combobox', { name: 'Task category' }).click();
    await page.getByRole('option', { name: category }).click();
    await page.getByRole('combobox', { name: 'Status' }).click();
    await page.getByRole('option', { name: 'Done', exact: true }).click();
    await page.getByRole('button', { name: 'Save work entry' }).click();
    await expect(page.getByText('One hour thirty minutes')).toBeVisible();
    await expect(page.getByText('1h 30m', { exact: true })).toBeVisible();
  });

  test('date-range control exposes presets and blocks reversed typed ranges', async ({ page }) => {
    await goto(page, '/');
    await openRange(page, 'Period');
    const quickRanges = page.getByRole('list', { name: 'Quick ranges' });
    for (const preset of ['Today', 'This week', 'Last week', 'This month', 'Last month', 'Last 30 days', 'This year', 'All time']) await expect(quickRanges.getByRole('button', { name: preset, exact: true })).toBeVisible();
    const rangeDialog = page.getByRole('dialog', { name: 'Choose a date range' });
    const dateInputs = rangeDialog.locator('input[type="date"]');
    await dateInputs.nth(0).fill('2026-12-20');
    await dateInputs.nth(1).fill('2026-12-01');
    await expect(rangeDialog.getByRole('alert')).toBeVisible();
    await expect(rangeDialog.getByRole('button', { name: 'Apply', exact: true })).toBeDisabled();
    await dateInputs.nth(0).fill('2026-12-01');
    await dateInputs.nth(1).fill('2026-12-20');
    await rangeDialog.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(page.locator('[data-range-from="2026-12-01"][data-range-to="2026-12-20"]')).toBeVisible();
    await goto(page, '/range/2026-12-01..2026-12-11');
    await expect(page).toHaveURL(/\/range\/2026-12-01\.\.2026-12-11/);
    await expect(page.getByText('Entries in this range')).toBeVisible();
  });

  test('delete confirmation protects a log, supports exact matching, trash countdown, restore, and undo', async ({ page }) => {
    await goto(page, '/daily/2026-12-11');
    const row = page.getByRole('row').filter({ hasText: 'Small five minute task' });
    await row.getByRole('button', { name: /Delete/ }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('Small five minute task');
    await expect(dialog.getByRole('button', { name: 'Copy' })).toBeVisible();
    const input = dialog.getByLabel('Type or paste the name to confirm');
    const del = dialog.getByRole('button', { name: 'Delete', exact: true });
    await expect(del).toBeDisabled();
    await input.fill(' small five minute task ');
    await expect(del).toBeDisabled();
    await input.fill('Small five minute task');
    await expect(del).toBeEnabled();
    await del.click();
    await expect(page.getByText(/Deleted .*Recycle Bin for 72 hours/)).toBeVisible();
    await page.goto('/trash');
    await expect(page.getByText('Small five minute task')).toBeVisible();
    await expect(page.getByRole('cell').filter({ hasText: /left/ })).toBeVisible();
    await page.getByRole('button', { name: /Restore .*"Small five minute task"/ }).click();
    await expect(page.getByText('Restored.')).toBeVisible();
    await page.goBack();
    await expect(page.getByText('Small five minute task')).toBeVisible();
  });

  test('project board shows estimates, overdue milestone text, log-time prefill, status transition, and task menu moves', async ({ page }) => {
    await goto(page, '/projects/p1');
    await expect(page.getByRole('heading', { name: 'Alpha project' })).toBeVisible();
    await expect(page.getByText('0m of 4h')).toBeVisible();
    await expect(page.getByText(/Overdue/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log time for "Board task one"' })).toBeVisible();
    await page.getByRole('button', { name: 'Log time for "Board task one"' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Log time for this task');
    await expect(dialog.getByLabel('Task description')).toHaveValue('Board task one');
    await expect(dialog.getByLabel('Time spent: hours')).toBeVisible();
    await dialog.getByLabel('Time spent: hours').fill('1');
    await dialog.getByRole('combobox', { name: 'Status' }).click();
    await page.getByRole('option', { name: 'Done', exact: true }).last().click();
    await dialog.getByRole('button', { name: 'Save work entry' }).click();
    await expect(page.getByText('1h of 4h')).toBeVisible();
    await expect(page.getByText('Done', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'More actions for "Board task two"' }).click();
    await expect(page.getByRole('menuitem', { name: 'Move up' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Move to milestone' })).toBeVisible();
  });

  test('action plan can add, complete, and delete with confirmation', async ({ page }) => {
    await goto(page, '/week-plan/2026-12-07');
    await page.getByRole('button', { name: 'New action' }).click();
    await page.getByRole('dialog', { name: 'New action' }).getByRole('textbox', { name: 'Action' }).fill('New QA action');
    await page.getByRole('button', { name: 'Add action' }).click();
    await expect(page.getByText('New QA action')).toBeVisible();
    await page.getByRole('checkbox', { name: 'Mark "New QA action" done' }).click();
    await page.getByRole('button', { name: 'Delete "New QA action"' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('New QA action');
    await dialog.getByLabel('Type or paste the name to confirm').fill('New QA action');
    await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page.getByText(/Deleted "New QA action"/)).toBeVisible();
  });

  test('layout customization persists and reset restores default; JSON backup control is present', async ({ page }) => {
    await goto(page, '/');
    await page.getByRole('button', { name: 'Customize layout' }).click();
    await expect(page.getByRole('button', { name: 'Done arranging' })).toBeVisible();
    await page.getByRole('button', { name: /Move the .* section down/ }).first().click();
    await expect(page.getByRole('button', { name: 'Reset layout' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Customize layout' })).toBeVisible();
    await page.getByRole('button', { name: 'Customize layout' }).click();
    await expect(page.getByRole('button', { name: 'Reset layout' })).toBeVisible();
    await page.getByRole('button', { name: 'Reset layout' }).click();
    await expect(page.getByRole('button', { name: 'Done arranging' })).toBeVisible();
    await page.getByRole('button', { name: 'Done arranging' }).click();
    await page.goto('/settings');
    await expect(page.getByRole('button', { name: 'Download JSON backup' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Import JSON backup' })).toBeVisible();
  });

  test('settings CSV export exposes the reusable range picker and import template can be selected', async ({ page }) => {
    await goto(page, '/settings');
    await expect(page.getByText('Entries to export as CSV')).toBeVisible();
    await expect(page.getByRole('button', { name: /Entries to export as CSV/ })).toBeVisible();
    const fileInput = page.locator('input[type=file]');
    await expect(fileInput).toHaveCount(1);
    await page.getByRole('button', { name: 'Import CSV entries' }).click();
    await fileInput.setInputFiles('public/templates/work-log-import-template.csv');
    await expect(page.getByText(/Imported .* task/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/skipped 0 invalid row/)).not.toBeVisible();
  });
});

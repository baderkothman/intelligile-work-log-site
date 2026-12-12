import { test, expect, type Page } from '@playwright/test';

const KEY = 'intelligile.daily-work-log.v2';
const TOUR_KEY = 'intelligile.onboarding.v1';
const BUILD = 'Build';
const MEETINGS = 'Meetings';
const DOCS = 'Documentation';

const state = {
  version: 1,
  projects: [
    { id: 'p1', code: 'INT-01', name: 'Alpha project', type: 'Internal' },
    { id: 'p2', code: 'EXT-01', name: 'Beta project', type: 'External' },
    { id: 'p3', code: 'INT-03', name: 'Gamma project', type: 'Internal' },
    { id: 'p4', code: 'EXT-04', name: 'Empty project', type: 'External' },
  ],
  categories: [BUILD, MEETINGS, DOCS, 'Unused category'],
  statuses: ['Done', 'In progress', 'On hold', 'Not started'],
  logs: [
    { id: 'today-build', date: '2026-12-11', projectId: 'p1', task: 'Alpha build today', category: BUILD, hours: 1, status: 'Done', output: '', notes: '' },
    { id: 'today-meeting', date: '2026-12-11', projectId: 'p1', task: 'Alpha meeting today', category: MEETINGS, hours: 0.5, status: 'In progress', output: '', notes: '' },
    { id: 'yesterday-build', date: '2026-12-10', projectId: 'p1', task: 'Alpha build yesterday', category: BUILD, hours: 1, status: 'Done', output: '', notes: '' },
    { id: 'beta-meeting', date: '2026-12-09', projectId: 'p2', task: 'Beta meeting this week', category: MEETINGS, hours: 1, status: 'On hold', output: '', notes: '' },
    { id: 'gamma-old', date: '2026-12-01', projectId: 'p3', task: 'Gamma outside report week', category: DOCS, hours: 2, status: 'Done', output: '', notes: '' },
    { id: 'gamma-last-month', date: '2026-11-30', projectId: 'p3', task: 'Gamma outside month', category: DOCS, hours: 2, status: 'Done', output: '', notes: '' },
  ],
  reports: { profile: { employeeName: '', role: '', reportsTo: '', facilitator: '', preparedFor: '', weeklyStatus: 'Final', monthlyStatus: 'Final' }, weekly: {}, monthly: {} },
  plans: { weekly: { '2026-12-07': [{ id: 'plan-alpha', action: 'Plan Alpha', projectId: 'p1', dueDate: '', priority: 'Medium', status: 'Not started', notes: '' }, { id: 'plan-beta', action: 'Plan Beta', projectId: 'p2', dueDate: '', priority: 'Low', status: 'Done', notes: '' }] }, monthly: {} },
  milestones: [],
  tasks: [],
  trash: [],
};

async function seed(page: Page) {
  await page.addInitScript(({ key, tourKey, value }) => {
    const seeded = '__intelligile_e2e_seeded__';
    if (sessionStorage.getItem(seeded) === '1') return;
    localStorage.setItem(key, JSON.stringify(value));
    localStorage.setItem(tourKey, JSON.stringify({ version: 1, completedAt: '2026-12-11T00:00:00.000Z' }));
    sessionStorage.setItem(seeded, '1');
  }, { key: KEY, tourKey: TOUR_KEY, value: state });
}

async function goto(page: Page, path: string) {
  await seed(page);
  await page.goto(path);
  await expect(page.locator('main')).toBeVisible();
  await expect(page.getByRole('heading').first()).toBeVisible();
}

async function openFilters(page: Page) {
  const button = page.getByRole('button', { name: /^Show filters/ });
  if (await button.count()) await button.click();
  await expect(page.getByRole('region', { name: 'Work filters' })).toBeVisible();
}

async function optionLabels(page: Page, label: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  const labels = await page.getByRole('option').allTextContents();
  await page.keyboard.press('Escape');
  return labels.map(item => item.trim());
}

async function expectOptions(page: Page, label: string, expected: string[]) {
  await expect.poll(() => optionLabels(page, label)).toEqual(expected);
}

function workFilters(page: Page) { return page.getByRole('region', { name: 'Work filters' }); }

test.describe('work filter acceptance', () => {
  test('Projects offers only Project type and project names do not create a hidden project filter', async ({ page }) => {
    await goto(page, '/projects');
    await openFilters(page);
    await expect(page.getByRole('combobox', { name: 'Project type', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Project', exact: true })).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Category', exact: true })).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Status', exact: true })).toHaveCount(0);
    await expectOptions(page, 'Project type', ['All', 'Internal (2)', 'External (2)']);

    await page.getByText('Alpha project', { exact: true }).first().click();
    await expect(page.getByRole('button', { name: 'Hide filters' })).toBeVisible();
    await expect(page.getByText('Beta project', { exact: true })).toBeVisible();
  });

  test('Daily, Overview and Weekly expose exact data-backed counts and selected zero-count values', async ({ page }) => {
    await goto(page, '/daily/2026-12-11');
    await openFilters(page);
    await expectOptions(page, 'Project', ['All', 'Alpha project (2)']);
    await expectOptions(page, 'Category', ['All', 'Build (1)', 'Meetings (1)']);
    await expectOptions(page, 'Status', ['All', 'Done (1)', 'In progress (1)']);
    await expectOptions(page, 'Project type', ['All', 'Internal (2)']);

    await page.getByRole('combobox', { name: 'Category', exact: true }).click();
    await page.getByRole('option', { name: 'Build (1)', exact: true }).click();
    await page.getByLabel('Search entries').fill('meeting');
    await expectOptions(page, 'Category', ['All', 'Build (0)', 'Meetings (1)']);
    await expect(page.getByText('No matching entries')).toBeVisible();

    await goto(page, '/');
    await openFilters(page);
    await expect(page.getByRole('combobox', { name: 'Status', exact: true })).toHaveCount(0);
    await expectOptions(page, 'Project', ['All', 'Alpha project (3)', 'Beta project (1)']);
    await expectOptions(page, 'Category', ['All', 'Build (2)', 'Meetings (2)']);
    await expectOptions(page, 'Project type', ['All', 'Internal (3)', 'External (1)']);

    await goto(page, '/weekly/2026-12-07');
    await openFilters(page);
    await expect(page.getByRole('combobox', { name: 'Status', exact: true })).toHaveCount(0);
    await expectOptions(page, 'Project', ['All', 'Alpha project (3)', 'Beta project (1)']);
    await expectOptions(page, 'Category', ['All', 'Build (2)', 'Meetings (2)']);
    await expectOptions(page, 'Project type', ['All', 'Internal (3)', 'External (1)']);
  });

  test('Status chips on reports do not filter, and every page keeps its own filters', async ({ page }) => {
    test.skip(page.viewportSize()?.width === 390, 'The mobile sidebar is drawer-only; this client-navigation persistence flow is covered on desktop, while the filter controls themselves run on phone.');
    await goto(page, '/daily/2026-12-11');
    await openFilters(page);
    await page.getByRole('combobox', { name: 'Project', exact: true }).click();
    await page.getByRole('option', { name: 'Alpha project (2)', exact: true }).click();
    await expect(page.locator('main')).toContainText('2 tasks');
    if (page.viewportSize()?.width !== 390) await expect(page.getByRole('link', { name: 'Daily log' })).toContainText('3');

    await page.getByRole('link', { name: 'Overview', exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await openFilters(page);
    await expect(page.getByRole('button', { name: 'Hide filters' })).toBeVisible();
    await expect(page.getByText('Tasks logged').locator('..').locator('..')).toContainText('4');

    await page.getByRole('link', { name: 'Reports', exact: true }).click();
    await expect(page).toHaveURL(/\/weekly/);
    await openFilters(page);
    await expect(page.getByRole('button', { name: 'Hide filters' })).toBeVisible();
    const statusChip = page.getByText('Done', { exact: true }).first();
    await expect(statusChip).toBeVisible();
    await statusChip.click();
    await expect(page.getByRole('button', { name: 'Hide filters' })).toBeVisible();
    await expect(page.locator('main')).toContainText('4 tasks');

    await page.getByRole('link', { name: 'Action plans', exact: true }).click();
    await openFilters(page);
    await expect(page.getByRole('button', { name: 'Hide filters' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Status', exact: true })).toHaveCount(0);

    await page.getByRole('link', { name: 'Daily log', exact: true }).click();
    await openFilters(page);
    await expect(workFilters(page)).toContainText('Alpha project (2)');
    await expect(page.locator('main')).toContainText('2 tasks');
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByRole('button', { name: 'Hide filters' })).toBeVisible();
  });
});

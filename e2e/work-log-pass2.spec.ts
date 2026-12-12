import { test, expect, type Download, type Page } from '@playwright/test';
import JSZip from 'jszip';

const KEY = 'intelligile.daily-work-log.v2';
const TOUR_KEY = 'intelligile.onboarding.v1';
const category = '1. Develop Content';
const categories = [category, '2. Internal Meeting & Discussion', 'Development', 'Testing & QA', 'Quality Assurance', 'Requirements Elicitation', 'Documentation & Presentation', '7. Admin & Other'];

const baseState = {
  version: 1,
  projects: [
    { id: 'p1', code: 'INT-01', name: 'Alpha project', type: 'Internal' },
    { id: 'p2', code: 'EXT-01', name: 'Client project', type: 'External' },
    { id: 'p3', code: 'INT-03', name: 'Empty project', type: 'Internal' },
  ],
  categories,
  statuses: ['Done', 'In progress', 'Not started', 'On hold'],
  logs: [
    { id: 'l1', date: '2026-12-11', projectId: 'p1', task: 'Five minute task', category, hours: 5 / 60, status: 'Done', output: '', notes: '' },
    { id: 'l2', date: '2026-12-10', projectId: 'p1', task: 'Forty minute task', category, hours: 0.6667, status: 'Done', output: '', notes: '' },
    { id: 'l3', date: '2026-12-01', projectId: 'p2', task: 'Two hours fifteen task', category, hours: 2.25, status: 'In progress', output: 'Report', notes: '' },
  ],
  reports: { profile: { employeeName: '', role: '', reportsTo: '', facilitator: '', preparedFor: '', weeklyStatus: 'Final', monthlyStatus: 'Final' }, weekly: {}, monthly: {} },
  plans: { weekly: { '2026-12-07': [{ id: 'plan-a', action: 'Prepare weekly plan', projectId: 'p1', dueDate: '', priority: 'Medium', status: 'Not started', notes: '' }] }, monthly: {} },
  milestones: [
    { id: 'm1', projectId: 'p1', name: 'Build', dueDate: '2026-12-01' },
    { id: 'm2', projectId: 'p1', name: 'Review', dueDate: '' },
  ],
  tasks: [
    { id: 't1', projectId: 'p1', milestoneId: 'm1', title: 'Board task one', category, estimateMinutes: 240, status: 'To do', notes: '' },
    { id: 't2', projectId: 'p1', milestoneId: 'm1', title: 'Board task two', category, estimateMinutes: 0, status: 'To do', notes: '' },
    { id: 't3', projectId: 'p1', milestoneId: 'm2', title: 'Review task', category, estimateMinutes: 90, status: 'In progress', notes: '' },
  ],
  trash: [],
};

function withMinuteSeed() {
  const logs = Array.from({ length: 12 }, (_, i) => ({ id: `five-${i}`, date: '2026-12-08', projectId: 'p1', task: `Five minute ${i + 1}`, category, hours: 5 / 60, status: 'Done', output: '', notes: '' }));
  return { ...baseState, logs: [...logs, { ...baseState.logs[0], id: 'three-quarter', date: '2026-12-09', task: 'Forty five minutes', hours: 0.75 }, { ...baseState.logs[0], id: 'two-quarter', date: '2026-12-10', task: 'Two hours fifteen', hours: 2.25 }] };
}

async function seed(page: Page, state = baseState) {
  await page.addInitScript(({ key, tourKey, value }) => {
    const seeded = '__intelligile_e2e_seeded__';
    if (sessionStorage.getItem(seeded) === '1') return;
    localStorage.setItem(key, JSON.stringify(value));
    localStorage.setItem(tourKey, JSON.stringify({ version: 1, completedAt: '2026-12-11T00:00:00.000Z' }));
    sessionStorage.setItem(seeded, '1');
  }, { key: KEY, tourKey: TOUR_KEY, value: state });
}

async function goto(page: Page, path: string, state = baseState) {
  await seed(page, state);
  await page.goto(path);
  await expect(page.locator('main')).toBeVisible();
  await page.waitForTimeout(200);
}

async function confirmDelete(page: Page, name: string, useUndo = false) {
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(name);
  await expect(dialog.getByRole('button', { name: 'Copy' })).toBeVisible();
  const input = dialog.getByLabel('Type or paste the name to confirm');
  const deleteButton = dialog.getByRole('button', { name: 'Delete', exact: true });
  await expect(deleteButton).toBeDisabled();
  await input.fill(name.toLowerCase());
  await expect(deleteButton).toBeDisabled();
  await input.fill(name);
  await expect(deleteButton).toBeEnabled();
  await deleteButton.click();
  if (useUndo) {
    await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('Restored.')).toBeVisible();
  } else {
    await expect(page.getByText(/^Deleted .*/).filter({ hasText: name })).toBeVisible();
  }
  await page.waitForTimeout(350);
}

async function openRange(page: Page, label = 'Date range') {
  const filters = page.getByRole('button', { name: /^Show filters/ });
  if (await filters.count()) await filters.click();
  await page.getByRole('button', { name: new RegExp(label) }).click();
  return page.getByRole('dialog', { name: 'Choose a date range' });
}

function csvRows(text: string) {
  return text.replace(/^\ufeff/, '').split(/\r?\n/).filter(Boolean).map(line => line.split(/,(?=")/).map(cell => cell.replace(/^"|"$/g, '').replace(/""/g, '"')));
}

async function downloadBuffer(download: Download) {
  const stream = await download.createReadStream();
  if (!stream) throw new Error('Download stream was unavailable.');
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

async function downloadedText(download: Download) { return (await downloadBuffer(download)).toString('utf8'); }

test.describe('Intelligile Work Log acceptance audit — pass 2', () => {
  test.beforeEach(({ page }, testInfo) => {
    test.skip(page.viewportSize()?.width === 390 && /board pointer|weekly monthly yearly|remaining regressions|CSV export/.test(testInfo.title), 'This pass-2 test depends on desktop pointer/sidebar/download geometry; responsive-safe interaction coverage runs on phone.');
  });

  test('delete confirmation covers project, action, milestone-with-cards, task, Undo, countdown, and blocked logged project', async ({ page }) => {
    await goto(page, '/projects');
    await page.getByRole('button', { name: 'Delete project "Empty project"' }).click();
    await confirmDelete(page, 'Empty project', true);
    await expect(page.getByText('Empty project')).toBeVisible();
    await page.getByRole('button', { name: 'Delete project "Empty project"' }).click();
    await confirmDelete(page, 'Empty project');
    await page.goto('/trash');
    await expect(page.getByText('Empty project')).toBeVisible();
    await expect(page.getByRole('cell').filter({ hasText: /left/ })).toBeVisible();
    await page.getByRole('button', { name: /Restore project "Empty project"/ }).click();
    await expect(page.getByText('Restored.')).toBeVisible();

    await page.goto('/week-plan/2026-12-07');
    await page.getByRole('button', { name: 'Delete "Prepare weekly plan"' }).click();
    await confirmDelete(page, 'Prepare weekly plan');
    await expect.poll(() => page.evaluate(key => { const value = JSON.parse(localStorage.getItem(key) ?? '{}'); return value.trash?.length ?? 0; }, KEY)).toBe(1);
    await page.goto('/trash');
    await expect(page.getByText('Prepare weekly plan')).toBeVisible();
    await expect(page.getByRole('cell').filter({ hasText: /left/ })).toBeVisible();
    await page.getByRole('button', { name: /Restore .*"Prepare weekly plan"/ }).click();
    await expect(page.getByText('Restored.')).toBeVisible();

    await page.goto('/projects/p1');
    await page.getByRole('button', { name: 'Milestone actions for "Build"' }).click();
    await page.getByRole('menuitem', { name: 'Delete milestone' }).click();
    await confirmDelete(page, 'Build');
    await expect(page.getByRole('listitem', { name: 'Build' })).not.toBeVisible();
    await page.goto('/trash');
    await page.getByRole('button', { name: /Restore milestone "Build"/ }).click();
    await expect(page.getByText('Restored.')).toBeVisible();
    await page.goto('/projects/p1');
    await expect(page.getByRole('article', { name: 'Board task one' })).toBeVisible();
    await expect(page.getByRole('article', { name: 'Board task two' })).toBeVisible();

    await page.getByRole('button', { name: 'More actions for "Board task one"' }).click();
    await page.getByRole('menuitem', { name: 'Delete task' }).click();
    await confirmDelete(page, 'Board task one');
    await page.goto('/trash');
    await page.getByRole('button', { name: /Restore board task "Board task one"/ }).click();
    await expect(page.getByText('Restored.')).toBeVisible();

    await page.goto('/projects');
    await page.getByRole('button', { name: 'Delete project "Alpha project"' }).click();
    await expect(page.getByText('Cannot delete a project with logged tasks. Reassign them first.')).toBeVisible();
    await expect(page.getByText('Alpha project')).toBeVisible();
  });

  test('milestone deletion removes its cards together and restore returns both, then board-task delete restores', async ({ page }) => {
    await goto(page, '/projects/p1');
    await page.getByRole('button', { name: 'Milestone actions for "Build"' }).click();
    await page.getByRole('menuitem', { name: 'Delete milestone' }).click();
    await confirmDelete(page, 'Build');
    await expect(page.getByRole('listitem', { name: 'Build' })).not.toBeVisible();
    await expect(page.getByRole('article', { name: 'Board task one' })).not.toBeVisible();
    await page.goto('/trash');
    await expect(page.getByText('Build')).toBeVisible();
    await expect(page.getByRole('cell').filter({ hasText: /left/ })).toBeVisible();
    await page.getByRole('button', { name: /Restore milestone "Build"/ }).click();
    await expect(page.getByText('Restored.')).toBeVisible();
    await page.goto('/projects/p1');
    await expect(page.getByRole('article', { name: 'Board task one' })).toBeVisible();
    await page.getByRole('button', { name: 'More actions for "Board task one"' }).click();
    await page.getByRole('menuitem', { name: 'Delete task' }).click();
    await confirmDelete(page, 'Board task one');
    await page.goto('/trash');
    await expect(page.getByText('Board task one')).toBeVisible();
    await page.getByRole('button', { name: /Restore board task "Board task one"/ }).click();
    await expect(page.getByText('Restored.')).toBeVisible();
  });

  test('a project with logged entries is blocked with an error and remains present', async ({ page }) => {
    await goto(page, '/projects');
    await page.getByRole('button', { name: 'Delete project "Alpha project"' }).click();
    await expect(page.getByText('Cannot delete a project with logged tasks. Reassign them first.')).toBeVisible();
    await expect(page.getByText('Alpha project')).toBeVisible();
    await page.goto('/trash');
    await expect(page.getByText('The Recycle Bin is empty')).toBeVisible();
  });

  test('board task deletion confirmation reaches the Recycle Bin and restore path', async ({ page }) => {
    await goto(page, '/projects/p1');
    await page.getByRole('button', { name: 'More actions for "Board task one"' }).click();
    await page.getByRole('menuitem', { name: 'Delete task' }).click();
    await confirmDelete(page, 'Board task one');
    await page.goto('/trash');
    await expect(page.getByText('Board task one')).toBeVisible();
    await expect(page.getByRole('cell').filter({ hasText: /left/ })).toBeVisible();
    await page.getByRole('button', { name: /Restore board task "Board task one"/ }).click();
    await expect(page.getByText('Restored.')).toBeVisible();
  });

  test('minutes render through daily, overview, weekly, monthly, yearly, projects, and save toast', async ({ page }) => {
    await goto(page, '/daily/2026-12-08', withMinuteSeed());
    await expect(page.locator('main')).toContainText('1h logged');
    await expect(page.getByText('1h', { exact: true })).toHaveCount(1);
    await expect(page.locator('body')).not.toContainText(/(?:0\.1|1\.5)h/);
    await page.goto('/');
    await expect(page.getByText('Total hours')).toBeVisible();
    await expect(page.locator('main')).toContainText('4h');
    await expect(page.locator('main')).toContainText(/average per day/);
    await page.goto('/weekly/2026-12-07');
    await expect(page.locator('main')).toContainText('4h');
    await expect(page.getByRole('table', { name: 'Work entries' })).toContainText('2h 15m');
    await page.goto('/monthly/2026-12');
    await expect(page.getByRole('table', { name: /Weeks of/ })).toContainText('4h');
    await expect(page.getByRole('table', { name: 'Project hours by week' })).toContainText('4h');
    await page.goto('/yearly/2026');
    await expect(page.getByRole('table', { name: /Month-by-month/ })).toContainText('4h');
    await page.goto('/projects');
    await expect(page.getByText('4h', { exact: true })).toBeVisible();
    await page.goto('/daily/2026-12-11');
    await page.getByRole('button', { name: 'New entry' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Time spent: hours').fill('0');
    await dialog.getByLabel('Time spent: minutes').click();
    await page.getByRole('option', { name: '05m' }).click();
    await dialog.getByRole('combobox', { name: 'Project' }).click();
    await page.getByRole('option', { name: /Alpha project/ }).click();
    await dialog.getByLabel('Task description').fill('Toast five minutes');
    await dialog.getByRole('combobox', { name: 'Task category' }).click();
    await page.getByRole('option', { name: category }).click();
    await dialog.getByRole('combobox', { name: 'Status' }).click();
    await page.getByRole('option', { name: 'Done', exact: true }).last().click();
    await dialog.getByRole('button', { name: 'Save work entry' }).click();
    await expect(page.getByText('Work entry saved.', { exact: true })).toBeVisible();
  });

  test('CSV export contains decimal Hours and h/m Time spent, round trips, and honors range', async ({ page }) => {
    await goto(page, '/settings', withMinuteSeed());
    const allDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export daily log CSV' }).click();
    const download = await allDownload;
    const text = await downloadedText(download);
    const rows = csvRows(text); const header = rows[0];
    expect(header).toContain('Hours'); expect(header).toContain('Time spent');
    const hours = header.indexOf('Hours'); const time = header.indexOf('Time spent');
    expect(rows.some(row => row[hours] === '1.5' || row[hours] === '0.0833')).toBe(true);
    expect(rows.some(row => row[time] === '1h 30m' || row[time] === '5m')).toBe(true);
    await page.getByRole('button', { name: 'Import CSV entries' }).click();
    await page.locator('input[type=file]').setInputFiles({ name: 'roundtrip.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
    await expect(page.getByText(/Imported .* task/)).toBeVisible();
    await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}').logs?.length ?? 0, KEY)).toBe(28);
    await page.goto('/daily/2026-12-08');
    await expect(page.getByText('2h', { exact: true })).toHaveCount(1);
    await expect(page.getByText('5m', { exact: true })).toHaveCount(24);
    const range = await openRange(page, 'Date range');
    const dates = range.locator('input[type=date]'); await dates.nth(0).fill('2026-12-08'); await dates.nth(1).fill('2026-12-08'); await range.getByRole('button', { name: 'Apply' }).click();
    await page.goto('/settings');
    const scopedRange = await openRange(page, 'Entries to export as CSV');
    const scopedDates = scopedRange.locator('input[type=date]'); await scopedDates.nth(0).fill('2026-12-08'); await scopedDates.nth(1).fill('2026-12-08'); await scopedRange.getByRole('button', { name: 'Apply' }).click();
    const scopedDownload = page.waitForEvent('download'); await page.getByRole('button', { name: 'Export daily log CSV' }).click();
    const scopedRows = csvRows(await downloadedText(await scopedDownload));
    const dateCol = scopedRows[0].indexOf('Date'); expect(scopedRows.slice(1).every(row => row[dateCol] === '2026-12-08')).toBe(true);
  });

  test('weekly PowerPoint and monthly Word exports contain h/m values without decimal hours', async ({ page }) => {
    await goto(page, '/weekly/2026-12-07', withMinuteSeed());
    const weeklyDownload = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download report' }).click();
    const weeklyZip = await JSZip.loadAsync(await downloadBuffer(await weeklyDownload));
    const slide3 = await weeklyZip.file('ppt/slides/slide3.xml')!.async('string');
    expect(slide3).toContain('Total time logged: 4h'); expect(slide3).not.toMatch(/\d+\.\d+h/);
    await page.goto('/monthly/2026-12');
    const monthlyDownload = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download report' }).click();
    const monthlyZip = await JSZip.loadAsync(await downloadBuffer(await monthlyDownload));
    const document = await monthlyZip.file('word/document.xml')!.async('string');
    expect(document).toContain('4h'); expect(document).toContain('Alpha project'); expect(document).toMatch(/Alpha project[\s\S]{0,1000}4h/); expect(document).not.toMatch(/\d+\.\d+h/);
  });

  test('JSON backup survives reset and restores projects, minute durations, board, and tasks', async ({ page }) => {
    await goto(page, '/settings', withMinuteSeed());
    const backupDownload = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download JSON backup' }).click();
    const backup = await downloadBuffer(await backupDownload);
    await page.getByRole('button', { name: 'Reset workspace' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Reset workspace', exact: true }).click();
    await expect(page.getByText('Workspace reset to a clean state.')).toBeVisible();
    await page.getByRole('button', { name: 'Import JSON backup' }).click();
    await page.locator('input[type=file]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: backup });
    await page.getByRole('alertdialog').getByRole('button', { name: 'Replace workspace' }).click();
    await expect(page.getByText('Workspace restored from JSON backup.')).toBeVisible();
    await page.goto('/daily/2026-12-08'); await expect(page.getByText('1h', { exact: true })).toBeVisible();
    await page.goto('/projects/p1'); await expect(page.getByRole('article', { name: 'Board task one' })).toBeVisible(); await expect(page.getByText('Build')).toBeVisible();
  });

  test('date-range consumers update exactly and custom all-time/empty states work', async ({ page }) => {
    await goto(page, '/', withMinuteSeed());
    await expect(page.getByText('December 2026 (reporting month)', { exact: true }).first()).toBeVisible();
    await expect(page.locator('main')).toContainText('4h');
    const overviewRange = await openRange(page, 'Period'); await overviewRange.getByRole('button', { name: 'Last week', exact: true }).click();
    await expect(page.locator('main')).toContainText('0m'); await expect(page.locator('main')).not.toContainText('Two hours fifteen');
    await page.goto('/daily'); const dailyRange = await openRange(page, 'Date range'); await dailyRange.getByRole('list', { name: 'Quick ranges' }).getByRole('button', { name: 'All time', exact: true }).click();
    await expect(page.getByText('Entries in range')).toBeVisible(); await expect(page.getByText('Two hours fifteen')).toBeVisible();
    await page.getByRole('button', { name: 'Clear date range' }).click(); await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
    await page.goto('/projects'); const projectRange = await openRange(page, 'Hours in'); const projectDates = projectRange.locator('input[type=date]'); await projectDates.nth(0).fill('2026-12-08'); await projectDates.nth(1).fill('2026-12-08'); await projectRange.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByText('1h', { exact: true })).toBeVisible(); await expect(page.getByText('4h', { exact: true })).not.toBeVisible();
    await page.goto('/range/2026-11-01..2026-11-02'); await expect(page.getByText('No work logged in this range')).toBeVisible();
    await page.goto('/range/all'); await expect(page.getByText('Two hours fifteen')).toBeVisible();
  });

  test('board timer runs, pauses, resumes, finishes, rounds up, links to card, and changes status', async ({ page }) => {
    await goto(page, '/projects/p1');
    await page.clock.install({ time: new Date('2026-12-11T09:00:00') });
    const card = page.getByRole('article', { name: 'Board task one' }); await card.getByRole('button', { name: 'Start a timer for "Board task one"' }).click();
    await expect(page.getByRole('button', { name: /timer running/ })).toBeVisible(); await expect(card).toContainText('Timing'); await expect(card.getByRole('combobox', { name: 'Status of "Board task one"' })).toHaveText('In progress');
    await page.clock.fastForward('00:01:01');
    await page.getByRole('button', { name: /timer running/ }).click(); await expect(page.getByText(/Running · logs/)).toBeVisible(); await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'Resume' }).click(); await page.clock.fastForward('00:00:01'); await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'Finish & log' }).click();
    await expect(page.getByText(/Logged 5m for "Board task one"/)).toBeVisible();
    await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}').logs?.length ?? 0, KEY)).toBe(4);
    await expect.poll(() => page.evaluate(key => {
      const value = JSON.parse(localStorage.getItem(key) ?? '{}');
      return value.logs?.find((log: { taskId?: string; hours?: number; status?: string }) => log.taskId === 't1' && log.hours === 5 / 60 && log.status === 'In progress') ?? null;
    }, KEY)).not.toBeNull();
  });

  test('board pointer and keyboard drags persist order/milestone without changing card data', async ({ page }) => {
    await goto(page, '/projects/p1');
    const two = page.getByRole('button', { name: 'Drag "Board task two"' }); const review = page.getByRole('button', { name: 'Drag "Review task"' });
    const twoBox = await two.boundingBox(); expect(twoBox).not.toBeNull(); const reviewBox = await review.boundingBox(); expect(reviewBox).not.toBeNull();
    const taskSnapshot = async () => page.evaluate(({ key, id }) => {
      const value = JSON.parse(localStorage.getItem(key) ?? '{}');
      const task = value.tasks?.find((item: { id: string }) => item.id === id);
      return task && { projectId: task.projectId, milestoneId: task.milestoneId, status: task.status, estimateMinutes: task.estimateMinutes };
    }, { key: KEY, id: 't2' });
    const unchanged = { projectId: 'p1', status: 'To do', estimateMinutes: 0 };
    await page.mouse.move(twoBox!.x + twoBox!.width / 2, twoBox!.y + twoBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(twoBox!.x + twoBox!.width / 2 + 12, twoBox!.y + twoBox!.height / 2, { steps: 2 });
    await page.mouse.move(reviewBox!.x + reviewBox!.width / 2, reviewBox!.y + reviewBox!.height / 2, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    await expect(page.getByRole('list', { name: 'Tasks in Review' })).toContainText('Board task two');
    await expect.poll(taskSnapshot).toMatchObject({ ...unchanged, milestoneId: 'm2' });
    await expect(page.getByRole('article', { name: 'Board task two' })).toContainText('0m logged');
    await page.reload();
    await expect(page.getByRole('list', { name: 'Tasks in Review' })).toContainText('Board task two');
    await expect.poll(taskSnapshot).toMatchObject({ ...unchanged, milestoneId: 'm2' });
    await expect(page.getByRole('article', { name: 'Board task two' })).toContainText('0m logged');
    await expect(page.getByRole('article', { name: 'Board task two' }).getByRole('combobox', { name: 'Status of "Board task two"' })).toHaveText('To do');
  });

  test('board keyboard drag is executed independently and persists its order', async ({ page }) => {
    await goto(page, '/projects/p1');
    await page.getByRole('button', { name: 'Drag "Board task two"' }).focus();
    await page.keyboard.press('Space');
    await page.waitForTimeout(150);
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(150);
    await page.keyboard.press('Space');
    await page.waitForTimeout(350);
    await expect(page.getByRole('list', { name: 'Tasks in Build' }).locator('li').first()).toContainText('Board task two');
    await page.reload();
    await expect(page.getByRole('list', { name: 'Tasks in Build' }).locator('li').first()).toContainText('Board task two');
    await expect(page.getByRole('article', { name: 'Board task two' })).toContainText('0m logged');
    await expect(page.getByRole('article', { name: 'Board task two' }).getByRole('combobox', { name: 'Status of "Board task two"' })).toHaveText('To do');
    await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}').tasks?.find((item: { id: string }) => item.id === 't2'), KEY)).toMatchObject({ projectId: 'p1', milestoneId: 'm1', status: 'To do', estimateMinutes: 0 });
  });

  test('weekly monthly yearly and custom layouts support drag/up-down persistence and reset isolation', async ({ page }) => {
    for (const path of ['/weekly/2026-12-07', '/monthly/2026-12', '/yearly/2026', '/range/all']) {
      await goto(page, path);
      await page.getByRole('button', { name: 'Customize layout' }).click();
      const sections = page.locator('ol[aria-label="Page sections"] > li');
      const before = await sections.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-section')));
      const handle = page.getByRole('button', { name: /Drag the .* section/ }).first(); const box = await handle.boundingBox(); expect(box).not.toBeNull();
      const nextBox = await sections.nth(1).boundingBox(); expect(nextBox).not.toBeNull();
      await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2); await page.mouse.down();
      await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2 + 12, { steps: 2 });
      await page.mouse.move(nextBox!.x + nextBox!.width / 2, nextBox!.y + nextBox!.height / 2 + 12, { steps: 12 }); await page.mouse.up(); await page.waitForTimeout(300);
      const changed = await sections.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-section')));
      expect(changed).not.toEqual(before);
      await expect(page.getByRole('button', { name: 'Reset layout' })).toBeVisible(); await page.getByRole('button', { name: 'Done arranging' }).click(); await page.reload(); await page.getByRole('button', { name: 'Customize layout' }).click();
      await expect(sections.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-section')))).resolves.toEqual(changed);
      await expect(page.getByRole('button', { name: 'Reset layout' })).toBeVisible();
      await page.getByRole('button', { name: 'Reset layout' }).click();
      await expect(sections.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-section')))).resolves.toEqual(before);
      await page.getByRole('button', { name: 'Done arranging' }).click();
    }
    await page.goto('/weekly/2026-12-07'); await expect(page.getByRole('heading', { name: 'Weekly performance' })).toBeVisible();
  });

  test('remaining regressions: inline status, header timer lifecycle, navigation, and persistent dark mode', async ({ page }) => {
    await goto(page, '/daily/2026-12-11');
    const row = page.getByRole('row').filter({ hasText: 'Five minute task' }); await row.getByRole('combobox', { name: 'Status of "Five minute task"' }).click(); await page.getByRole('option', { name: 'In progress', exact: true }).last().click(); await expect(row).toContainText('In progress');
    await page.getByRole('button', { name: 'Timers' }).click(); await page.getByRole('button', { name: 'Start a timer', exact: true }).click(); const dialog = page.getByRole('dialog'); await dialog.getByLabel('Task description').fill('Header timer task'); await dialog.getByRole('combobox', { name: 'Project' }).click(); await page.getByRole('option', { name: /Alpha project/ }).click(); await dialog.getByRole('combobox', { name: 'Task category' }).click(); await page.getByRole('option', { name: category }).click(); await dialog.getByRole('button', { name: 'Start timer' }).click(); await page.getByRole('button', { name: /timer running/ }).click(); await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'Resume' }).click(); await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'Finish & log' }).click(); await expect(page.getByText(/Timer finished|logged/)).toBeVisible();
    for (const [label, path] of [['Overview', '/'], ['Daily log', '/daily'], ['Reports', '/weekly'], ['Action plans', '/week-plan'], ['Projects', '/projects'], ['Recycle Bin', '/trash'], ['Settings & data', '/settings'], ['How it works', '/guide']] as const) { await page.getByRole('link', { name: label, exact: true }).click(); await expect(page).toHaveURL(new RegExp(path === '/' ? '\\/$' : path)); }
    const toggle = page.getByRole('button', { name: 'Switch between light and dark mode' }); await toggle.click(); const dark = await page.locator('html').evaluate(node => node.classList.contains('dark')); await page.reload(); await expect.poll(() => page.locator('html').evaluate(node => node.classList.contains('dark'))).toBe(dark);
  });
});

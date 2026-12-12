import { test, expect, type Browser, type Page } from '@playwright/test';

const KEY = 'intelligile.daily-work-log.v2';
const TOUR_KEY = 'intelligile.onboarding.v1';
const SCALE_KEY = 'intelligile.ui-scale.v1';
const COLLAPSED_KEY = 'intelligile.filters-collapsed.v1';
const category = 'Development';
const projects = Array.from({ length: 5 }, (_, i) => ({ id: `p${i + 1}`, code: `PRJ-${i + 1}`, name: `Project ${i + 1}`, type: i % 2 ? 'External' : 'Internal' }));
const logs = Array.from({ length: 60 }, (_, i) => ({
  id: `log-${i + 1}`, date: `2026-12-${String((i % 10) + 1).padStart(2, '0')}`, projectId: projects[i % projects.length].id,
  task: `Work entry ${i + 1}`, category, hours: ((i % 6) + 1) / 4, status: i % 3 ? 'In progress' : 'Done', output: '', notes: '',
}));
const state = {
  version: 1, projects, categories: [category, 'Meetings', 'Documentation'], statuses: ['Done', 'In progress', 'Not started', 'On hold'], logs,
  reports: { profile: { employeeName: 'QA', role: 'Engineer', reportsTo: '', facilitator: '', preparedFor: '', weeklyStatus: 'Final', monthlyStatus: 'Final' }, weekly: {}, monthly: {} },
  plans: { weekly: { '2026-12-07': Array.from({ length: 8 }, (_, i) => ({ id: `plan-${i + 1}`, action: `Plan action ${i + 1}`, projectId: projects[i % 5].id, dueDate: '', priority: 'Medium', status: 'Not started', notes: '' })) }, monthly: {} },
  milestones: [], tasks: [], trash: [],
};

const densityRoutes = ['/', '/daily', '/week-plan', '/projects', '/weekly', '/monthly', '/yearly', '/settings'];
const scaleRoutes = ['/', '/daily', '/week-plan', '/projects', '/weekly', '/monthly', '/yearly', '/range', '/settings', '/guide', '/trash'];

async function seed(page: Page, scale?: string) {
  await page.addInitScript(({ key, tourKey, scaleKey, collapsedKey, value, scaleValue }) => {
    const seeded = '__intelligile_e2e_seeded__';
    if (sessionStorage.getItem(seeded) === '1') return;
    localStorage.setItem(key, JSON.stringify(value));
    localStorage.setItem(tourKey, JSON.stringify({ version: 1, completedAt: '2026-12-11T00:00:00.000Z' }));
    localStorage.setItem(collapsedKey, '1');
    if (scaleValue !== undefined) localStorage.setItem(scaleKey, scaleValue);
    sessionStorage.setItem(seeded, '1');
  }, { key: KEY, tourKey: TOUR_KEY, scaleKey: SCALE_KEY, collapsedKey: COLLAPSED_KEY, value: state, scaleValue: scale });
}

async function goto(page: Page, path: string, scale?: string) {
  await seed(page, scale);
  await page.goto(path);
  await expect(page.locator('main')).toBeVisible();
  await page.waitForTimeout(150);
}

async function simulatePlatform(page: Page, platform: 'MacIntel' | 'Win32' | 'Linux x86_64') {
  await page.addInitScript(({ platform: value }) => {
    Object.defineProperty(navigator, 'platform', { configurable: true, get: () => value });
    Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => value === 'MacIntel' ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X)' : 'Mozilla/5.0 (X11; Linux x86_64)' });
  }, { platform });
}

async function scaleValue(page: Page) { return page.locator('html').evaluate(node => Number(node.getAttribute('data-scale') || 100)); }
async function pressScaleShortcut(page: Page, modifier: 'Meta' | 'Control', key: string) {
  await page.keyboard.down(modifier); await page.keyboard.press(key); await page.keyboard.up(modifier);
}

test.describe('density, interface scaling, and accessibility audit', () => {
  test('Mac/Windows/Linux simulated shortcuts step, clamp, notify, prevent browser zoom, and work in inputs', async ({ page }) => {
    // Platform simulation: this run uses Chromium on macOS; no real Windows or Linux machine is used.
    const platform = test.info().project.name.includes('phone') ? 'Win32' : 'MacIntel';
    await simulatePlatform(page, platform);
    await goto(page, '/daily/2026-12-11');
    await page.evaluate(() => { (window as Window & { __scalePrevented?: boolean }).__scalePrevented = false; window.addEventListener('keydown', event => { if (event.key === '=' || event.key === '+') (window as Window & { __scalePrevented?: boolean }).__scalePrevented = event.defaultPrevented; }); });
    const modifier = platform === 'MacIntel' ? 'Meta' : 'Control';
    const other = platform === 'MacIntel' ? 'Control' : 'Meta';
    await pressScaleShortcut(page, modifier as 'Meta' | 'Control', '=');
    await expect.poll(() => scaleValue(page)).toBe(110);
    await expect(page.getByText('Interface scale 110%')).toBeVisible();
    await expect.poll(() => page.evaluate(() => (window as Window & { __scalePrevented?: boolean }).__scalePrevented)).toBe(true);
    await pressScaleShortcut(page, modifier as 'Meta' | 'Control', 'NumpadAdd');
    await expect.poll(() => scaleValue(page)).toBe(120);
    await pressScaleShortcut(page, modifier as 'Meta' | 'Control', '-');
    await expect.poll(() => scaleValue(page)).toBe(110);
    await pressScaleShortcut(page, other as 'Meta' | 'Control', '=');
    await expect.poll(() => scaleValue(page)).toBe(110);
    await pressScaleShortcut(page, modifier as 'Meta' | 'Control', '0');
    await expect.poll(() => scaleValue(page)).toBe(100);
    await pressScaleShortcut(page, modifier as 'Meta' | 'Control', '-'); await pressScaleShortcut(page, modifier as 'Meta' | 'Control', '-'); await pressScaleShortcut(page, modifier as 'Meta' | 'Control', '-'); await pressScaleShortcut(page, modifier as 'Meta' | 'Control', '-');
    await expect.poll(() => scaleValue(page)).toBe(70);
    for (let i = 0; i < 10; i++) await pressScaleShortcut(page, modifier as 'Meta' | 'Control', '=');
    await expect.poll(() => scaleValue(page)).toBe(150);
    const search = page.getByLabel('Search entries'); await search.fill('typed'); await pressScaleShortcut(page, modifier as 'Meta' | 'Control', '='); await expect.poll(() => scaleValue(page)).toBe(150);
  });

  test('settings scale panel, corrupt storage fallback, reload, restart, and reset persistence', async ({ page, browser }) => {
    await goto(page, '/settings', '130');
    await expect(page.getByText('Interface scale', { exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Scale', exact: true })).toHaveText('130%');
    await expect(page.getByRole('button', { name: 'Reset to 100%' })).toBeEnabled();
    await page.getByRole('combobox', { name: 'Scale', exact: true }).click(); await page.getByRole('option', { name: '150%' }).click();
    await expect.poll(() => scaleValue(page)).toBe(150);
    await page.reload(); await expect.poll(() => scaleValue(page)).toBe(150);
    const storage = await page.evaluate(({ key, tourKey, scaleKey, collapsedKey }) => ({ [key]: localStorage.getItem(key), [tourKey]: localStorage.getItem(tourKey), [scaleKey]: localStorage.getItem(scaleKey), [collapsedKey]: localStorage.getItem(collapsedKey) }), { key: KEY, tourKey: TOUR_KEY, scaleKey: SCALE_KEY, collapsedKey: COLLAPSED_KEY });
    const restart = await browser.newContext({ storageState: { cookies: [], origins: [{ origin: 'http://localhost:3100', localStorage: Object.entries(storage).map(([name, value]) => ({ name, value: value ?? '' })) }] } });
    const restartPage = await restart.newPage(); await restartPage.goto('http://localhost:3100/settings'); await expect.poll(() => restartPage.locator('html').evaluate(node => Number(node.getAttribute('data-scale') || 100))).toBe(150); await restart.close();
    await page.getByRole('button', { name: 'Reset to 100%' }).click(); await expect.poll(() => scaleValue(page)).toBe(100); await expect(page.getByRole('button', { name: 'Reset to 100%' })).toBeDisabled();
    await expect.poll(() => page.evaluate(key => localStorage.getItem(key), SCALE_KEY)).toBeNull();
    for (const corrupt of ['abc', '500', '10']) { await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: SCALE_KEY, value: corrupt }); await page.reload(); await expect.poll(() => scaleValue(page)).toBe(100); }
  });

  test('scaled routes have no page overflow, console errors, clipped overlays, and collapsed sidebar alignment', async ({ page }) => {
    const errors: string[] = []; page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); }); page.on('pageerror', error => errors.push(error.message));
    await goto(page, '/', '70');
    for (const scale of [70, 100, 150]) {
      await page.evaluate(({ key, value }) => { localStorage.setItem(key, String(value)); }, { key: SCALE_KEY, value: scale });
      await page.reload();
      for (const path of scaleRoutes) {
        await page.goto(path); await expect(page.locator('main')).toBeVisible();
        const result = await page.evaluate(() => {
          const html = document.documentElement; const width = html.clientWidth;
          const tooWide: string[] = [];
          for (const el of Array.from(document.querySelectorAll<HTMLElement>('body *'))) { const rect = el.getBoundingClientRect(); if (rect.width > width + 1 && !el.closest('[style*="overflow"], [class*="overflow-auto"], [class*="overflow-x-"]')) tooWide.push(`${el.tagName}.${el.className}`); }
          return { scrollWidth: html.scrollWidth, clientWidth: width, tooWide: tooWide.slice(0, 5) };
        });
        expect(result.scrollWidth, `${scale}% ${path} scrollWidth`).toBeLessThanOrEqual(result.clientWidth + 1); expect(result.tooWide, `${scale}% ${path} wide elements`).toEqual([]);
      }
      await page.goto('/daily'); await page.getByRole('button', { name: 'New entry' }).click(); const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible(); await expect.poll(async () => page.evaluate(() => { const r = document.querySelector('[role="dialog"]')!.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1; })).toBe(true); await page.keyboard.press('Escape');
      await page.goto('/settings'); await page.getByRole('combobox', { name: 'Scale', exact: true }).click(); await expect(page.getByRole('option', { name: '150%' })).toBeVisible(); await page.keyboard.press('Escape');
      await page.goto('/projects'); const hours = page.getByRole('button', { name: /Hours in/ }); if (await hours.count()) { await hours.click(); const pop = page.getByRole('dialog', { name: 'Choose a date range' }); await expect(pop).toBeVisible(); await expect.poll(async () => page.evaluate(() => { const r = document.querySelector('[role="dialog"]')!.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1; })).toBe(true); await page.keyboard.press('Escape'); }
    }
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('body/table readability, target sizes, labels, focus, and sidebar separator alignment', async ({ page }) => {
    await goto(page, '/settings');
    const sizes = await page.evaluate(() => {
      const visible = (el: Element) => { const r = (el as HTMLElement).getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const bodySmall = Array.from(document.querySelectorAll('body *')).filter(visible).map(el => ({ text: (el.textContent || '').trim().slice(0, 50), size: Number.parseFloat(getComputedStyle(el).fontSize) })).filter(item => Number.isFinite(item.size) && item.size < 12).slice(0, 10);
      const bodyText = Array.from(document.querySelectorAll('body *')).filter(visible).map(el => Number.parseFloat(getComputedStyle(el).fontSize)).filter(n => Number.isFinite(n));
      const headers = Array.from(document.querySelectorAll('th')).filter(visible).map(el => Number.parseFloat(getComputedStyle(el).fontSize));
      const smallTargets = Array.from(document.querySelectorAll('button,a,[role="button"]')).filter(visible).map(el => ({ text: (el.textContent || '').trim().slice(0, 40), aria: el.getAttribute('aria-label'), rect: el.getBoundingClientRect().toJSON() })).filter(item => item.rect.width < 24 || item.rect.height < 24);
      const iconButtons = Array.from(document.querySelectorAll('button')).filter(el => el.querySelector('svg') && visible(el)).filter(el => !el.getAttribute('aria-label') && !(el.textContent || '').trim()).length;
      const logo = document.querySelector('header'); const separator = document.querySelector('[data-sidebar="collapsed"] [role="separator"], [data-sidebar="collapsed"] hr');
      return { bodyMin: Math.min(...bodyText), bodySmall, headerMin: headers.length ? Math.min(...headers) : 99, smallTargets, iconButtons, logoBottom: logo?.getBoundingClientRect().bottom ?? null, separatorTop: separator?.getBoundingClientRect().top ?? null };
    });
    expect.soft(sizes.bodyMin, JSON.stringify(sizes.bodySmall)).toBeGreaterThanOrEqual(12); expect.soft(sizes.headerMin).toBeGreaterThanOrEqual(11); expect.soft(sizes.iconButtons).toBe(0); expect.soft(sizes.smallTargets).toEqual([]);
    const filters = page.getByRole('button', { name: /^Show filters/ }); if (await filters.count()) { await filters.focus(); await expect(filters).toBeFocused(); }
    const scale = page.getByRole('combobox', { name: 'Scale', exact: true }); await scale.focus(); await expect(scale).toBeFocused();
    await page.locator('html').evaluate(node => node.setAttribute('data-sidebar', 'collapsed')); await page.reload();
    if (page.viewportSize()?.width !== 390) for (const value of [70, 100, 150]) { await page.evaluate(({ key, scaleValue }) => { localStorage.setItem(key, String(scaleValue)); }, { key: SCALE_KEY, scaleValue: value }); await page.reload(); const alignment = await page.evaluate(() => { const logo = document.querySelector('nav > div.fixed a[aria-label*="Intelligile"]')?.getBoundingClientRect().bottom; const separator = Array.from(document.querySelectorAll<HTMLElement>('nav > div.fixed [data-slot="separator"]')).map(node => node.getBoundingClientRect()).find(rect => rect.width > 0 && rect.height > 0)?.top; return { delta: logo == null || separator == null ? null : Math.abs(logo - separator), logo, separator }; }); expect(alignment.delta, `${value}% alignment ${JSON.stringify(alignment)}`).not.toBeNull(); expect(alignment.delta ?? 999, `${value}% alignment ${JSON.stringify(alignment)}`).toBeLessThanOrEqual(1); }
  });

  test('density is shorter or equal on every requested page against baseline', async ({ browser }) => {
    const rows: Record<string, { baseline: number; newBuild: number }> = {};
    for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }]) {
      const context = await browser.newContext({ viewport }); const base = await context.newPage(); const fresh = await context.newPage();
      for (const path of densityRoutes) {
        await seed(base); await base.goto(`http://localhost:3200${path}`); await expect(base.locator('main')).toBeVisible(); const baseline = await base.evaluate(() => document.documentElement.scrollHeight);
        await seed(fresh); await fresh.goto(`http://localhost:3100${path}`); await expect(fresh.locator('main')).toBeVisible(); const newBuild = await fresh.evaluate(() => document.documentElement.scrollHeight);
        rows[`${viewport.width}x${viewport.height} ${path}`] = { baseline, newBuild }; expect(newBuild, `${path} at ${viewport.width} new > baseline`).toBeLessThanOrEqual(baseline);
      }
      await context.close();
    }
    console.log(`DENSITY_MEASUREMENTS ${JSON.stringify(rows)}`);
  });
});

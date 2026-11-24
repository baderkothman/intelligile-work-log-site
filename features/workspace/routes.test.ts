import { describe, expect, it } from 'vitest';
import { PAGES, hrefFor, parsePath, parseSegments, periodForTab } from './routes';

describe('parsePath', () => {
  it.each([
    ['/', { page: 'overview' }],
    ['/daily', { page: 'daily' }],
    ['/weekly', { page: 'weekly' }],
    ['/weekly/2026-11-23', { page: 'weekly', period: '2026-11-23' }],
    ['/weekly/2026-11-26', { page: 'weekly', period: '2026-11-23' }], // any day normalises to its Monday
    ['/monthly/2026-02', { page: 'monthly', period: '2026-02' }],
    ['/yearly/2025', { page: 'yearly', period: '2025' }],
    ['/projects/', { page: 'projects' }]
  ])('%s', (pathname, route) => expect(parsePath(pathname)).toEqual(route));

  it.each([
    '/overview', // the overview lives at /, so there's one URL per view
    '/nope',
    '/weekly/2026-02-30',
    '/weekly/2026-11',
    '/monthly/2026-13',
    '/monthly/2026-1',
    '/yearly/26',
    '/projects/2026', // only report pages take a period
    '/weekly/2026-11-23/extra'
  ])('rejects %s', pathname => expect(parsePath(pathname)).toBeNull());
});

describe('parseSegments', () => {
  it('treats a missing optional catch-all as the overview', () => {
    expect(parseSegments(undefined)).toEqual({ page: 'overview' });
    expect(parseSegments([])).toEqual({ page: 'overview' });
  });
});

describe('hrefFor', () => {
  it('builds canonical URLs', () => {
    expect(hrefFor('overview')).toBe('/');
    expect(hrefFor('daily')).toBe('/daily');
    expect(hrefFor('weekly', '2026-11-26')).toBe('/weekly/2026-11-23');
    expect(hrefFor('monthly', '2026-11')).toBe('/monthly/2026-11');
  });
  it('drops periods that are invalid or meaningless for the page', () => {
    expect(hrefFor('monthly', 'garbage')).toBe('/monthly');
    expect(hrefFor('projects', '2026')).toBe('/projects');
  });
  it('round-trips with parsePath for every page', () => {
    for (const page of PAGES) expect(parsePath(hrefFor(page))).toEqual({ page });
  });
});

describe('periodForTab', () => {
  const today = '2026-11-24';
  it('turns a week into its report month and year', () => {
    expect(periodForTab({ page: 'weekly', period: '2026-11-30' }, 'monthly', today)).toBe('2026-11'); // Mon 30 Nov week spills into December
    expect(periodForTab({ page: 'weekly', period: '2026-12-28' }, 'yearly', today)).toBe('2026');
  });
  it('turns a month into its first report week and its year', () => {
    expect(periodForTab({ page: 'monthly', period: '2026-12' }, 'weekly', today)).toBe('2026-12-07'); // 1 Dec is a Tuesday; its week belongs to November
    expect(periodForTab({ page: 'monthly', period: '2026-06' }, 'weekly', today)).toBe('2026-06-01');
    expect(periodForTab({ page: 'monthly', period: '2026-06' }, 'yearly', today)).toBe('2026');
  });
  it('turns a year into its January', () => {
    expect(periodForTab({ page: 'yearly', period: '2025' }, 'monthly', today)).toBe('2025-01');
  });
  it('uses today when the current page has no period', () => {
    expect(periodForTab({ page: 'weekly' }, 'monthly', today)).toBe('2026-11');
    expect(periodForTab({ page: 'overview' }, 'weekly', today)).toBe('2026-11-23');
  });
});

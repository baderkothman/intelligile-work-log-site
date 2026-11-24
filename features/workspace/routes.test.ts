import { describe, expect, it } from 'vitest';
import { PAGES, SECTIONS, hrefFor, parsePath, parseSegments } from './routes';

describe('parsePath', () => {
  it.each([
    ['/', { page: 'overview' }],
    ['/daily', { page: 'daily' }],
    ['/daily/2026-11-20', { page: 'daily', period: '2026-11-20' }], // a day stays a day
    ['/week-plan/2026-11-26', { page: 'week-plan', period: '2026-11-23' }],
    ['/month-plan/2026-02', { page: 'month-plan', period: '2026-02' }],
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
    '/projects/2026', // only period pages take a period
    '/daily/2026-11',
    '/month-plan/2026-13',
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

describe('SECTIONS', () => {
  it('names the sidebar section for every page', () => {
    for (const page of PAGES) expect(SECTIONS[page]).toBeTruthy();
    expect(SECTIONS['month-plan']).toBe('Action plans');
    expect(SECTIONS.yearly).toBe('Reports');
  });
});

import { describe, expect, it } from 'vitest';
import { PAGES, SECTIONS, dailyAttentionHref, hrefFor, parsePath, parseSegments, projectHref, rangeHref } from './routes';

describe('parsePath', () => {
  it.each([
    ['/', { page: 'overview' }],
    ['/daily', { page: 'daily' }],
    ['/daily/2026-11-20', { page: 'daily', period: '2026-11-20' }], // a day stays a day
    ['/daily/attention', { page: 'daily', attentionOnly: true }],
    ['/daily/attention/2026-11-20', { page: 'daily', period: '2026-11-20', attentionOnly: true }],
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
    '/settings/2026', // only period pages take a period (/projects/<id> is a project board)
    '/daily/2026-11',
    '/daily/attention/2026-02-30',
    '/daily/attention/2026-11-20/extra',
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

it('builds the daily attention link and optionally remembers the selected day', () => {
  expect(dailyAttentionHref()).toBe('/daily/attention');
  expect(dailyAttentionHref('2026-11-20')).toBe('/daily/attention/2026-11-20');
});

describe('SECTIONS', () => {
  it('names the sidebar section for every page', () => {
    for (const page of PAGES) expect(SECTIONS[page]).toBeTruthy();
    expect(SECTIONS['month-plan']).toBe('Action plans');
    expect(SECTIONS.yearly).toBe('Reports');
  });
});

describe('custom range and project board routes', () => {
  it('parses ranges, open ends and all time', () => {
    expect(parseSegments(['range'])).toEqual({ page: 'range' });
    expect(parseSegments(['range', '2026-12-01..2026-12-31'])).toEqual({ page: 'range', range: { from: '2026-12-01', to: '2026-12-31' } });
    expect(parseSegments(['range', '2026-12-01..'])).toEqual({ page: 'range', range: { from: '2026-12-01', to: '' } });
    expect(parseSegments(['range', '..2026-12-31'])).toEqual({ page: 'range', range: { from: '', to: '2026-12-31' } });
    expect(parseSegments(['range', 'all'])).toEqual({ page: 'range', range: { from: '', to: '' } });
  });
  it('rejects invalid or reversed ranges', () => {
    for (const value of ['..', '2026-12-31..2026-12-01', '2026-02-30..', 'december', '2026-12-01..2026-12-31..']) expect(parseSegments(['range', value])).toBeNull();
  });
  it('builds range links that parse back', () => {
    expect(rangeHref({ from: '2026-12-01', to: '2026-12-31' })).toBe('/range/2026-12-01..2026-12-31');
    expect(rangeHref({ from: '', to: '' })).toBe('/range/all');
    expect(parsePath(rangeHref({ from: '', to: '2026-01-05' }))).toEqual({ page: 'range', range: { from: '', to: '2026-01-05' } });
  });
  it('opens a project board by id', () => {
    expect(parseSegments(['projects', 'project-1a2b'])).toEqual({ page: 'project', projectId: 'project-1a2b' });
    expect(parsePath(projectHref('import-3f6c-4d'))).toEqual({ page: 'project', projectId: 'import-3f6c-4d' });
    expect(parsePath(projectHref('a b/c'))).toEqual({ page: 'project', projectId: 'a b/c' });
    expect(parseSegments(['projects', '%E0%A4%A'])).toBeNull();
    expect(parseSegments(['projects', 'p1', 'extra'])).toBeNull();
    expect(parseSegments(['project'])).toBeNull();
  });
});

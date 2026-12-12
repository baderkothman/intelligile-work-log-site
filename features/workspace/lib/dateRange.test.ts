import { describe, expect, it } from 'vitest';
import { EMPTY_RANGE, formatRange, inRange, pickDay, rangeBuckets, rangePresets, rangeProblem, reportMonthRange } from './dateRange';

describe('pickDay', () => {
  it('starts a range on the first click and closes it on the second', () => {
    const first = pickDay(EMPTY_RANGE, '2026-11-10');
    expect(first).toEqual({ range: { from: '2026-11-10', to: '' }, done: false });
    expect(pickDay(first.range, '2026-11-20')).toEqual({ range: { from: '2026-11-10', to: '2026-11-20' }, done: true });
  });
  it('accepts the end before the start', () => {
    expect(pickDay({ from: '2026-11-10', to: '' }, '2026-11-02').range).toEqual({ from: '2026-11-02', to: '2026-11-10' });
  });
  it('allows a single-day range', () => {
    expect(pickDay({ from: '2026-11-10', to: '' }, '2026-11-10').range).toEqual({ from: '2026-11-10', to: '2026-11-10' });
  });
  it('starts over after a complete range', () => {
    expect(pickDay({ from: '2026-11-01', to: '2026-11-05' }, '2026-12-01').range).toEqual({ from: '2026-12-01', to: '' });
  });
});

describe('inRange', () => {
  it('is inclusive and open-ended', () => {
    expect(inRange('2026-11-05', { from: '2026-11-05', to: '2026-11-05' })).toBe(true);
    expect(inRange('2026-11-06', { from: '2026-11-05', to: '2026-11-05' })).toBe(false);
    expect(inRange('2020-01-01', { from: '', to: '2026-01-01' })).toBe(true);
    expect(inRange('2020-01-01', EMPTY_RANGE)).toBe(true);
  });
});

describe('formatRange', () => {
  it.each([
    [EMPTY_RANGE, ''],
    [{ from: '2026-11-03', to: '2026-11-03' }, 'Nov 3, 2026'],
    [{ from: '2026-11-03', to: '2026-11-24' }, 'Nov 3 – Nov 24, 2026'],
    [{ from: '2025-12-29', to: '2026-01-04' }, 'Dec 29, 2025 – Jan 4, 2026'],
    [{ from: '2026-11-03', to: '' }, 'From Nov 3, 2026']
  ])('%o → %s', (range, text) => expect(formatRange(range)).toBe(text));
});

describe('rangePresets', () => {
  const presets = Object.fromEntries(rangePresets('2026-03-04').map(preset => [preset.label, preset.range])); // a Wednesday
  it('uses Monday-based weeks and whole months', () => {
    expect(presets['This week']).toEqual({ from: '2026-03-02', to: '2026-03-08' });
    expect(presets['Last week']).toEqual({ from: '2026-02-23', to: '2026-03-01' });
    expect(presets['This month']).toEqual({ from: '2026-03-01', to: '2026-03-31' });
    expect(presets['Last month']).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(presets['Last 30 days']).toEqual({ from: '2026-02-03', to: '2026-03-04' });
  });
});

describe('range additions', () => {
  it('offers All time as the open range', () => {
    expect(rangePresets('2026-03-04').find(preset => preset.label === 'All time')?.range).toEqual(EMPTY_RANGE);
  });
  it('validates typed ranges', () => {
    expect(rangeProblem({ from: '2026-03-10', to: '2026-03-01' })).toMatch(/before/);
    expect(rangeProblem({ from: '2026-02-30', to: '' })).toMatch(/start/);
    expect(rangeProblem({ from: '', to: '2026-13-01' })).toMatch(/end/);
    expect(rangeProblem({ from: '2026-03-01', to: '2026-03-01' })).toBeNull();
    expect(rangeProblem(EMPTY_RANGE)).toBeNull();
  });
  it('turns a reporting month into its Monday-based dates', () => {
    expect(reportMonthRange('2026-12')).toEqual({ from: '2026-12-07', to: '2027-01-03' });
    expect(reportMonthRange('2026-06')).toEqual({ from: '2026-06-01', to: '2026-07-05' });
  });
  it('buckets by day, week or month depending on length', () => {
    expect(rangeBuckets({ from: '2026-03-02', to: '2026-03-08' }, [], '2026-03-04').map(bucket => bucket.id)).toEqual(['2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07', '2026-03-08']);
    const weeks = rangeBuckets({ from: '2026-03-01', to: '2026-03-31' }, [], '2026-03-04');
    expect(weeks[0]).toMatchObject({ id: '2026-02-23', from: '2026-03-01', to: '2026-03-01' });
    expect(weeks[weeks.length - 1]).toMatchObject({ id: '2026-03-30', from: '2026-03-30', to: '2026-03-31' });
    const months = rangeBuckets({ from: '2025-11-15', to: '2026-12-31' }, [], '2026-03-04');
    expect(months.map(bucket => bucket.id)).toEqual(['2025-11', '2025-12', ...Array.from({ length: 12 }, (_, index) => `2026-${String(index + 1).padStart(2, '0')}`)]);
    expect(months[0].from).toBe('2025-11-15');
    expect(months[1]).toMatchObject({ from: '2025-12-01', to: '2025-12-31' });
  });
  it('resolves open ends from the data, or today', () => {
    expect(rangeBuckets(EMPTY_RANGE, ['2026-03-05', '2026-03-03'], '2026-09-01').map(bucket => bucket.id)).toEqual(['2026-03-03', '2026-03-04', '2026-03-05']);
    expect(rangeBuckets(EMPTY_RANGE, [], '2026-09-01')).toHaveLength(1);
    expect(rangeBuckets({ from: '2026-03-10', to: '2026-03-01' }, [], '2026-09-01')).toEqual([]);
  });
});

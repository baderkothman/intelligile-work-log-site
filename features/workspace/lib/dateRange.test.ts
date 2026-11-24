import { describe, expect, it } from 'vitest';
import { EMPTY_RANGE, formatRange, inRange, pickDay, rangePresets } from './dateRange';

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

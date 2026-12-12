import { afterEach, describe, expect, it, vi } from 'vitest';
import { LAYOUT_KEY, clampHeight, clampWidth, isDefaultLayout, mergeOrder, moveSection, pruneSizes, readLayouts, sameOrder, withSize, writeLayout } from './layout';

afterEach(() => vi.unstubAllGlobals());

describe('mergeOrder', () => {
  it('keeps the saved order, drops unknown sections and appends new ones', () => {
    expect(mergeOrder(['c', 'gone', 'a', 'a'], ['a', 'b', 'c'])).toEqual(['c', 'a', 'b']);
    expect(mergeOrder(undefined, ['a', 'b'])).toEqual(['a', 'b']);
    expect(mergeOrder([], ['a', 'b'])).toEqual(['a', 'b']);
  });
});

describe('moveSection', () => {
  it('moves up, down and clamps at the ends', () => {
    expect(moveSection(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b']);
    expect(moveSection(['a', 'b', 'c'], 'a', 1)).toEqual(['b', 'a', 'c']);
    expect(moveSection(['a', 'b', 'c'], 'a', 9)).toEqual(['b', 'c', 'a']);
    const order = ['a', 'b'];
    expect(moveSection(order, 'a', 0)).toBe(order);
    expect(moveSection(order, 'zz', 1)).toBe(order);
    expect(sameOrder(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameOrder(['a', 'b'], ['b', 'a'])).toBe(false);
  });
});

describe('widget sizes', () => {
  it('clamps widths to 2–12 columns and heights to 6–64rem in 2rem steps', () => {
    expect([clampWidth(0), clampWidth(5.4), clampWidth(99)]).toEqual([2, 5, 12]);
    expect([clampHeight(1), clampHeight(13), clampHeight(500)]).toEqual([6, 14, 64]);
  });
  it('keeps only sizes that differ from the default, so reset is empty', () => {
    let sizes = withSize({}, 'a', { w: 6 }, 12);
    expect(sizes).toEqual({ a: { w: 6 } });
    sizes = withSize(sizes, 'a', { h: 20 }, 12);
    expect(sizes).toEqual({ a: { w: 6, h: 20 } });
    sizes = withSize(sizes, 'a', { w: 12 }, 12); // back to the default width
    expect(sizes).toEqual({ a: { h: 20 } });
    expect(withSize(sizes, 'a', { h: undefined }, 12)).toEqual({}); // clearing the height too leaves nothing saved
  });
  it('prunes widgets that no longer exist and detects the default layout', () => {
    expect(pruneSizes({ a: { w: 4 }, gone: { w: 4 } }, ['a', 'b'])).toEqual({ a: { w: 4 } });
    expect(isDefaultLayout({ order: ['a', 'b'], sizes: {} }, ['a', 'b'])).toBe(true);
    expect(isDefaultLayout({ order: ['b', 'a'], sizes: {} }, ['a', 'b'])).toBe(false);
    expect(isDefaultLayout({ order: [], sizes: { a: { w: 4 } } }, ['a', 'b'])).toBe(false);
    expect(isDefaultLayout({ order: [], sizes: { gone: { w: 4 } } }, ['a', 'b'])).toBe(true);
  });
});

describe('stored layouts', () => {
  const stub = (values: Map<string, string>) => vi.stubGlobal('window', { localStorage: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) } });
  it('saves order and sizes per page, resets, and ignores malformed data', () => {
    const values = new Map<string, string>(); stub(values);
    writeLayout('overview', { order: ['b', 'a'], sizes: { a: { w: 4, h: 20 } } });
    writeLayout('weekly', { order: ['x'], sizes: {} });
    expect(readLayouts()).toEqual({ overview: { order: ['b', 'a'], sizes: { a: { w: 4, h: 20 } } }, weekly: { order: ['x'], sizes: {} } });
    writeLayout('overview', null);
    expect(readLayouts()).toEqual({ weekly: { order: ['x'], sizes: {} } });
    values.set(LAYOUT_KEY, '{"overview": [1, 2], "weekly": ["y"], "p": {"order": ["a"], "sizes": {"a": {"w": 99, "h": "tall"}, "b": 5}}}');
    expect(readLayouts()).toEqual({ weekly: { order: ['y'], sizes: {} }, p: { order: ['a'], sizes: { a: { w: 12 } } } });
    values.set(LAYOUT_KEY, 'not json');
    expect(readLayouts()).toEqual({});
  });
  it('reads a page saved as a plain order by the earlier version', () => {
    const values = new Map<string, string>([[LAYOUT_KEY, '{"overview": ["charts", "summary"]}']]); stub(values);
    expect(readLayouts()).toEqual({ overview: { order: ['charts', 'summary'], sizes: {} } });
  });
});

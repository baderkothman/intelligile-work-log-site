import { describe, expect, it } from 'vitest';
import { OTHER_COLOR, colorAt, foldSlices, share, type Slice } from './chartData';

const slice = (id: string, value: number, index: number): Slice => ({ id, label: id, value, color: colorAt(index) });

describe('foldSlices', () => {
  it('drops empty slices and ranks the rest', () => {
    expect(foldSlices([slice('a', 1, 0), slice('b', 0, 1), slice('c', 3, 2)]).map(s => s.id)).toEqual(['c', 'a']);
  });
  it('folds everything past the limit into Other', () => {
    const folded = foldSlices([1, 2, 3, 4, 5, 6, 7].map((value, index) => slice(`p${index}`, value, index)), 3);
    expect(folded.map(s => s.id)).toEqual(['p6', 'p5', 'p4', 'other']);
    expect(folded[3]).toMatchObject({ label: 'Other (4)', value: 10, color: OTHER_COLOR });
  });
  it("doesn't fold a single leftover slice", () => {
    expect(foldSlices([1, 2, 3, 4].map((value, index) => slice(`p${index}`, value, index)), 3)).toHaveLength(4);
  });
  it('keeps each entity colour regardless of rank', () => {
    expect(foldSlices([slice('a', 1, 0), slice('b', 9, 1)])[0].color).toBe(colorAt(1));
  });
});

describe('colorAt / share', () => {
  it('never cycles past the palette', () => expect(colorAt(6)).toBe(OTHER_COLOR));
  it('rounds percentages and guards zero', () => { expect(share(1, 3)).toBe(33); expect(share(1, 0)).toBe(0); });
});

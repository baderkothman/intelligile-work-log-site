// Pure helpers that shape report data for charts. Colours are assigned per entity, never by rank, so a project keeps
// its colour as hours shift between periods.

export type Slice = { id: string; label: string; value: number; color: string; aggregate?: boolean };

export const SERIES_COLORS = [1, 2, 3, 4, 5, 6].map(slot => `var(--wl-series-${slot})`);
export const OTHER_COLOR = 'var(--wl-series-other)';

/** Colour for the entity at `index` in its stable list (projects or categories); past the palette it shares "other". */
export const colorAt = (index: number) => SERIES_COLORS[index] ?? OTHER_COLOR;

/**
 * Keeps the `limit` largest non-zero slices and folds the rest into one "Other" slice, so a pie never needs more
 * colours than the palette has. Slices keep their entity colour; the order is largest first, "Other" last.
 */
export function foldSlices(slices: readonly Slice[], limit = 5): Slice[] {
  const ranked = slices.filter(slice => slice.value > 0).sort((a, b) => b.value - a.value);
  if (ranked.length <= limit + 1) return ranked;
  const rest = ranked.slice(limit);
  return [...ranked.slice(0, limit), { id: 'other', label: `Other (${rest.length})`, value: rest.reduce((sum, slice) => sum + slice.value, 0), color: OTHER_COLOR, aggregate: true }];
}

export const share = (value: number, total: number) => (total ? Math.round(value / total * 100) : 0);

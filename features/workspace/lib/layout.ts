// Page layout preferences: for each page, the order of its widgets and each widget's width (columns of a 12-column
// grid) and height (rem). Saved per page on this device (like the sidebar and filter preferences, not in the workspace
// or its backups). Unknown ids are dropped and new widgets join at the end, so a saved layout survives widgets being
// added or removed in later versions. Widgets flow left to right, top to bottom in this order.

export const LAYOUT_KEY = 'intelligile.layout.v1';
export const GRID_COLUMNS = 12;
export const WIDTH_MIN = 2;
export const HEIGHT_MIN = 6;
export const HEIGHT_MAX = 64;
export const HEIGHT_STEP = 2;

/** A saved size override. A missing width or height means "the widget's default" (height: fit its content). */
export type WidgetSize = { w?: number; h?: number };
export type PageLayout = { order: string[]; sizes: Record<string, WidgetSize> };
export type LayoutStore = Record<string, PageLayout>;
export const EMPTY_LAYOUT: PageLayout = { order: [], sizes: {} };

export const clampWidth = (w: number) => Math.min(GRID_COLUMNS, Math.max(WIDTH_MIN, Math.round(w)));
/** Heights snap to 2rem steps between 6rem and 64rem. */
export const clampHeight = (h: number) => Math.min(HEIGHT_MAX, Math.max(HEIGHT_MIN, Math.round(h / HEIGHT_STEP) * HEIGHT_STEP));

export function mergeOrder(saved: readonly string[] | undefined, defaults: readonly string[]): string[] {
  if (!saved?.length) return [...defaults];
  const known = new Set(defaults);
  const kept = [...new Set(saved)].filter(id => known.has(id));
  return [...kept, ...defaults.filter(id => !kept.includes(id))];
}

/** Moves one id to a new index (clamped). Returns the same array when nothing changes. */
export function moveSection(order: readonly string[], id: string, toIndex: number): string[] {
  const from = order.indexOf(id);
  const to = Math.max(0, Math.min(toIndex, order.length - 1));
  if (from < 0 || from === to) return order as string[];
  const next = order.filter(item => item !== id);
  next.splice(to, 0, id);
  return next;
}

export const sameOrder = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, index) => id === b[index]);

/**
 * One widget's size after a change: only values that differ from the default are kept, so "reset" is just empty.
 * Passing `h: undefined` (or `w` equal to the default) clears that value.
 */
export function withSize(sizes: Record<string, WidgetSize>, id: string, change: WidgetSize, defaultWidth: number): Record<string, WidgetSize> {
  const current = { ...sizes[id], ...change };
  const next: WidgetSize = {};
  if (current.w !== undefined && clampWidth(current.w) !== defaultWidth) next.w = clampWidth(current.w);
  if (current.h !== undefined && current.h !== null) next.h = clampHeight(current.h);
  const result = { ...sizes };
  if (next.w === undefined && next.h === undefined) delete result[id]; else result[id] = next;
  return result;
}

/** Drops sizes for widgets that no longer exist. */
export const pruneSizes = (sizes: Record<string, WidgetSize>, ids: readonly string[]) => Object.fromEntries(Object.entries(sizes).filter(([id]) => ids.includes(id)));

export const isDefaultLayout = (layout: PageLayout, defaults: readonly string[]) =>
  sameOrder(mergeOrder(layout.order, defaults), defaults) && Object.keys(pruneSizes(layout.sizes, defaults)).length === 0;

const cleanSize = (value: unknown): WidgetSize | null => {
  if (!value || typeof value !== 'object') return null;
  const { w, h } = value as Record<string, unknown>;
  const size: WidgetSize = {};
  if (typeof w === 'number' && Number.isFinite(w)) size.w = clampWidth(w);
  if (typeof h === 'number' && Number.isFinite(h)) size.h = clampHeight(h);
  return size.w === undefined && size.h === undefined ? null : size;
};

/** Reads the store. A page saved by the earlier version (just an array of ids) is read as an order with no sizes. */
export function readLayouts(): LayoutStore {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(LAYOUT_KEY) ?? '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const store: LayoutStore = {};
    for (const [page, value] of Object.entries(parsed)) {
      const isIds = (list: unknown): list is string[] => Array.isArray(list) && list.every(item => typeof item === 'string');
      if (isIds(value)) { store[page] = { order: value.slice(0, 50), sizes: {} }; continue; }
      if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
      const { order, sizes } = value as { order?: unknown; sizes?: unknown };
      const cleaned: Record<string, WidgetSize> = {};
      if (sizes && typeof sizes === 'object' && !Array.isArray(sizes)) for (const [id, size] of Object.entries(sizes).slice(0, 50)) { const ok = cleanSize(size); if (ok) cleaned[id] = ok; }
      store[page] = { order: isIds(order) ? order.slice(0, 50) : [], sizes: cleaned };
    }
    return store;
  } catch { return {}; }
}

export function writeLayout(page: string, layout: PageLayout | null) {
  try {
    const store = readLayouts();
    if (layout) store[page] = { order: [...layout.order], sizes: layout.sizes }; else delete store[page];
    window.localStorage.setItem(LAYOUT_KEY, JSON.stringify(store));
  } catch { /* preference only: the page still works in its default layout */ }
}

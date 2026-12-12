// Interface scale. The whole UI is sized in rem, so scaling the root font size scales text, spacing, controls,
// dialogs and menus together while layouts reflow (unlike CSS zoom or transforms, which break popover and drag
// positioning). 100% is the default; 70%–150% in 10% steps.

export const SCALE_DEFAULT = 100;
export const SCALE_MIN = 70;
export const SCALE_MAX = 150;
export const SCALE_STEP = 10;
export const SCALE_OPTIONS = Array.from({ length: (SCALE_MAX - SCALE_MIN) / SCALE_STEP + 1 }, (_, index) => SCALE_MIN + index * SCALE_STEP);

/** Any stored or typed value to a supported percentage (nearest 10%, within range); junk becomes the default. */
export function normalizeScale(value: unknown): number {
  const number = typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : Number.NaN;
  if (!Number.isFinite(number)) return SCALE_DEFAULT;
  return Math.min(SCALE_MAX, Math.max(SCALE_MIN, Math.round(number / SCALE_STEP) * SCALE_STEP));
}

export const stepScale = (scale: number, direction: 1 | -1) => normalizeScale(normalizeScale(scale) + direction * SCALE_STEP);

export type ScaleAction = 'in' | 'out' | 'reset';
type KeyLike = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey'>;

/**
 * The scale shortcut a key press asks for, or null. ⌘ on macOS, Ctrl elsewhere (the other modifier is left alone so
 * it can't clash with other shortcuts); Alt combinations are ignored. "+" is accepted with or without Shift ("=" key),
 * and the numeric keypad works too. These are the browser's own zoom keys: the app handles them instead (see
 * UiScaleProvider), so the two never stack.
 */
export function scaleShortcut(event: KeyLike, isMac: boolean): ScaleAction | null {
  if (event.altKey || !(isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)) return null;
  if (event.key === '+' || event.key === '=' || event.code === 'Equal' || event.code === 'NumpadAdd') return 'in';
  if (event.key === '-' || event.key === '_' || event.code === 'Minus' || event.code === 'NumpadSubtract') return 'out';
  if (event.key === '0' || event.code === 'Digit0' || event.code === 'Numpad0') return 'reset';
  return null;
}

export const applyScaleAction = (scale: number, action: ScaleAction) => (action === 'reset' ? SCALE_DEFAULT : stepScale(scale, action === 'in' ? 1 : -1));

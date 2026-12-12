import { describe, expect, it } from 'vitest';
import { SCALE_OPTIONS, applyScaleAction, normalizeScale, scaleShortcut, stepScale } from './uiScale';

const key = (key: string, code: string, mods: Partial<{ metaKey: boolean; ctrlKey: boolean; altKey: boolean }> = {}) => ({ key, code, metaKey: false, ctrlKey: false, altKey: false, ...mods });

describe('interface scale', () => {
  it('offers 70% to 150% in 10% steps', () => {
    expect(SCALE_OPTIONS).toEqual([70, 80, 90, 100, 110, 120, 130, 140, 150]);
  });
  it('normalizes stored values', () => {
    expect(normalizeScale('120')).toBe(120);
    expect(normalizeScale(114)).toBe(110);
    expect(normalizeScale(500)).toBe(150);
    expect(normalizeScale(10)).toBe(70);
    expect(normalizeScale('abc')).toBe(100);
    expect(normalizeScale(null)).toBe(100);
  });
  it('steps and stops at the ends', () => {
    expect(stepScale(100, 1)).toBe(110);
    expect(stepScale(150, 1)).toBe(150);
    expect(stepScale(70, -1)).toBe(70);
    expect(applyScaleAction(130, 'reset')).toBe(100);
    expect(applyScaleAction(100, 'out')).toBe(90);
  });
  it('reads ⌘ on macOS and Ctrl elsewhere', () => {
    expect(scaleShortcut(key('=', 'Equal', { metaKey: true }), true)).toBe('in');
    expect(scaleShortcut(key('+', 'Equal', { metaKey: true }), true)).toBe('in');
    expect(scaleShortcut(key('-', 'Minus', { ctrlKey: true }), false)).toBe('out');
    expect(scaleShortcut(key('0', 'Digit0', { ctrlKey: true }), false)).toBe('reset');
    expect(scaleShortcut(key('+', 'NumpadAdd', { ctrlKey: true }), false)).toBe('in');
    expect(scaleShortcut(key('0', 'Numpad0', { metaKey: true }), true)).toBe('reset');
  });
  it('ignores other modifiers and keys', () => {
    expect(scaleShortcut(key('=', 'Equal', { ctrlKey: true }), true)).toBeNull(); // Ctrl on a Mac
    expect(scaleShortcut(key('=', 'Equal', { metaKey: true }), false)).toBeNull(); // Win/⌘ key elsewhere
    expect(scaleShortcut(key('=', 'Equal', { metaKey: true, altKey: true }), true)).toBeNull();
    expect(scaleShortcut(key('=', 'Equal'), true)).toBeNull();
    expect(scaleShortcut(key('s', 'KeyS', { metaKey: true }), true)).toBeNull();
  });
});

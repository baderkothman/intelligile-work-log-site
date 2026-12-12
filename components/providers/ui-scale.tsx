'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { SCALE_DEFAULT, applyScaleAction, normalizeScale, scaleShortcut } from '@/features/workspace/lib/uiScale';
import { UI_SCALE_STORAGE_KEY } from './preferences';

// The root font size on <html> is the single source of truth (set before first paint by uiScaleInitScript). Every size
// in the app is in rem, so this one value scales pages, dialogs, menus and popovers alike.
const listeners = new Set<() => void>();

function saved(): number {
  try { return normalizeScale(window.localStorage.getItem(UI_SCALE_STORAGE_KEY) ?? SCALE_DEFAULT); } catch { return SCALE_DEFAULT; }
}
function apply(scale: number) {
  const root = document.documentElement;
  if (scale === SCALE_DEFAULT) { root.style.removeProperty('font-size'); root.removeAttribute('data-scale'); }
  else { root.style.fontSize = `${scale}%`; root.setAttribute('data-scale', String(scale)); }
  listeners.forEach(listener => listener());
}
const current = () => normalizeScale(document.documentElement.getAttribute('data-scale') ?? SCALE_DEFAULT);
function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another window changed it: follow along.
  const onStorage = (event: StorageEvent) => { if (event.key === UI_SCALE_STORAGE_KEY) apply(saved()); };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(listener); window.removeEventListener('storage', onStorage); };
}

export function setUiScale(value: number) {
  const scale = normalizeScale(value);
  try { if (scale === SCALE_DEFAULT) window.localStorage.removeItem(UI_SCALE_STORAGE_KEY); else window.localStorage.setItem(UI_SCALE_STORAGE_KEY, String(scale)); } catch { /* storage blocked: lasts until reload */ }
  apply(scale);
  return scale;
}

export function useUiScale() {
  const scale = useSyncExternalStore(subscribe, current, () => SCALE_DEFAULT);
  return { scale, setScale: useCallback((value: number) => setUiScale(value), []) };
}

const isMacPlatform = () => /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

/**
 * ⌘/Ctrl + (larger), − (smaller) and 0 (reset). These are the browser's zoom keys: the app handles them itself (and
 * stops the browser zooming too, so the two never stack). Pinch and Ctrl+wheel zoom are left to the browser.
 */
export function UiScaleShortcuts() {
  useEffect(() => {
    const mac = isMacPlatform();
    const onKey = (event: KeyboardEvent) => {
      const action = scaleShortcut(event, mac);
      if (!action) return;
      event.preventDefault();
      const before = current();
      const after = setUiScale(applyScaleAction(before, action));
      toast(after === before ? `Interface scale is already ${after}%` : `Interface scale ${after}%`, { id: 'ui-scale', duration: 1500 });
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, []);
  return null;
}

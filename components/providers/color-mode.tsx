'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { COLOR_MODE_STORAGE_KEY } from './preferences';

// The `dark` class on <html> is the single source of truth (set before first paint by colorModeInitScript). This module
// only keeps it in step with the saved choice and the system setting, and tells subscribers when it changes.
type Mode = 'light' | 'dark' | 'system';
const DARK_QUERY = '(prefers-color-scheme: dark)';
const listeners = new Set<() => void>();

function savedMode(): Mode {
  try { const value = window.localStorage.getItem(COLOR_MODE_STORAGE_KEY); return value === 'light' || value === 'dark' ? value : 'system'; } catch { return 'system'; }
}
function apply() {
  const dark = savedMode() === 'dark' || (savedMode() === 'system' && window.matchMedia(DARK_QUERY).matches);
  document.documentElement.classList.toggle('dark', dark);
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const query = window.matchMedia(DARK_QUERY);
  const onSystem = () => { if (savedMode() === 'system') apply(); };
  const onStorage = (event: StorageEvent) => { if (event.key === COLOR_MODE_STORAGE_KEY) apply(); };
  query.addEventListener('change', onSystem); window.addEventListener('storage', onStorage);
  return () => { listeners.delete(listener); query.removeEventListener('change', onSystem); window.removeEventListener('storage', onStorage); };
}
const isDark = () => document.documentElement.classList.contains('dark');

/** Toggle between light and dark. Read the active mode from CSS (`dark:` variants), not from `dark` here, to avoid a flash. */
export function useColorMode() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const toggleColorMode = useCallback(() => {
    try { window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, isDark() ? 'light' : 'dark'); } catch { /* storage blocked: the choice lasts until reload */ }
    apply();
    // If storage is blocked apply() can't see the new choice, so flip the class directly.
    if (isDark() === dark) { document.documentElement.classList.toggle('dark', !dark); listeners.forEach(listener => listener()); }
  }, [dark]);
  return { dark, toggleColorMode };
}

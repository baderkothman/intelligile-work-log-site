import { safeWorkspace } from './validation';
import type { Workspace } from '../model';

export const STORAGE_KEY = 'intelligile.daily-work-log.v2';
const MAX_STORAGE_BYTES = 5 * 1024 * 1024;

export function readWorkspace(fallback: Workspace): Workspace {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > MAX_STORAGE_BYTES) return fallback;
    return safeWorkspace(JSON.parse(raw));
  } catch { return fallback; }
}

export function writeWorkspace(workspace: Workspace) {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(workspace);
  if (serialized.length > MAX_STORAGE_BYTES) throw new Error('Workspace is too large to save locally. Export a backup first.');
  window.localStorage.setItem(STORAGE_KEY, serialized);
}

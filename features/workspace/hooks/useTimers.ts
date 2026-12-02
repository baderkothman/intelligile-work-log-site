'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createTimer, isRunning, parseTimers, pauseTimer, resumeTimer, type Timer, type TimerInput } from '../lib/timers';
import { today } from '../lib/date';

const STORAGE_KEY = 'intelligile.timers.v1';

function makeId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return `timer-${crypto.randomUUID()}`;
  return `timer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function read(): Timer[] {
  try { const raw = window.localStorage.getItem(STORAGE_KEY); return raw ? parseTimers(JSON.parse(raw)) : []; } catch { return []; }
}

/**
 * Timers live in this browser beside the workspace (not inside it, so backups and imports stay about logged work).
 * They survive reloads, stay in sync across open tabs, and tick once a second only while one is running.
 */
export function useTimers() {
  const [timers, setTimers] = useState<Timer[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  // Always the latest list, so two starts in the same tick both survive (a captured copy would drop one).
  const latest = useRef<Timer[]>([]);
  latest.current = timers;

  useEffect(() => {
    setTimers(read()); setHydrated(true);
    const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_KEY) setTimers(read()); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  useEffect(() => { if (hydrated) { try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(timers)); } catch { /* storage full or blocked: timers still work for this visit */ } } }, [timers, hydrated]);

  const running = timers.some(isRunning);
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  /** Throws when the input is invalid or the timer limit is reached. */
  const start = useCallback((input: TimerInput) => { const next = createTimer(latest.current, input, makeId(), today(), Date.now()); latest.current = next; setTimers(next); }, []);
  const resume = useCallback((id: string) => setTimers(current => resumeTimer(current, id, Date.now())), []);
  const pause = useCallback((id: string) => setTimers(current => pauseTimer(current, id, Date.now())), []);
  const remove = useCallback((id: string) => setTimers(current => current.filter(timer => timer.id !== id)), []);
  const restore = useCallback((timer: Timer) => setTimers(current => (current.some(item => item.id === timer.id) ? current : [...current, timer])), []);

  return { timers, hydrated, now, start, resume, pause, remove, restore };
}

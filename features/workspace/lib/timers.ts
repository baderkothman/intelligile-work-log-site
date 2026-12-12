import { z } from 'zod';
import type { WorkLog } from '../model';

// A timer holds the details of a daily-log entry while the work happens. Time is kept as accumulated milliseconds
// plus the moment it was last started, so pausing, reloading or closing the tab never loses or invents time.
export const TimerSchema = z.object({
  id: z.string().min(1).max(120),
  task: z.string().trim().min(1).max(300),
  projectId: z.string().min(1).max(120),
  category: z.string().trim().min(1).max(120),
  notes: z.string().max(2000),
  // Set when the timer was started from an existing daily-log entry: finishing it adds its time to that entry.
  logId: z.string().min(1).max(120).optional(),
  // Set when the timer was started from a project-board card: the entry it becomes is linked to that card.
  taskId: z.string().min(1).max(120).optional(),
  startedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // the log date: the day the timer was first started
  elapsedMs: z.number().finite().min(0),
  runningSince: z.number().finite().nullable()
});
export type Timer = z.infer<typeof TimerSchema>;
export type TimerInput = Pick<Timer, 'task' | 'projectId' | 'category' | 'notes'> & { logId?: string; taskId?: string };

export const MAX_TIMERS = 10;
/** Work shorter than this is treated as an accidental start: finishing it logs nothing. */
export const MIN_LOGGABLE_MS = 60_000;
const FIVE_MINUTES_MS = 5 * 60_000;

export const elapsed = (timer: Timer, now: number) => timer.elapsedMs + (timer.runningSince === null ? 0 : Math.max(0, now - timer.runningSince));
export const isRunning = (timer: Timer) => timer.runningSince !== null;

/** Minutes to log: always round upward to the next 5-minute mark, capped at 24 hours. */
export const toLoggedMinutes = (ms: number) => Math.min(24 * 60, Math.max(5, Math.ceil(ms / FIVE_MINUTES_MS) * 5));
export const toLoggedHours = (ms: number) => toLoggedMinutes(ms) / 60;

/** Accept stored decimal hours that represent a 5-minute increment, allowing small decimal-serialization error. */
export const isFiveMinuteHours = (hours: number) => Math.abs(hours * 12 - Math.round(hours * 12)) < 0.001;

/** "0:05:09" / "12:00:00". */
export function formatClock(ms: number) {
  const total = Math.floor(ms / 1000);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${Math.floor(total / 3600)}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
}

const pause = (timer: Timer, now: number): Timer => (isRunning(timer) ? { ...timer, elapsedMs: elapsed(timer, now), runningSince: null } : timer);

/** Starts (or resumes) one timer. Others keep their state: several timers can run in parallel. */
export const resumeTimer = (timers: readonly Timer[], id: string, now: number): Timer[] => timers.map(timer => (timer.id === id && !isRunning(timer) ? { ...timer, runningSince: now } : timer));
export const pauseTimer = (timers: readonly Timer[], id: string, now: number): Timer[] => timers.map(timer => (timer.id === id ? pause(timer, now) : timer));

export function createTimer(timers: readonly Timer[], input: TimerInput, id: string, today: string, now: number): Timer[] {
  if (timers.length >= MAX_TIMERS) throw new Error(`You can keep up to ${MAX_TIMERS} timers. Finish or discard one first.`);
  const timer = TimerSchema.parse({ ...input, id, startedOn: today, elapsedMs: 0, runningSince: null });
  return resumeTimer([...timers, timer], id, now);
}

/** Hours that tracked time stands for, rounded upward to the next 5-minute mark. */
export const trackedHours = (ms: number) => (ms <= 0 ? 0 : toLoggedMinutes(ms) / 60);

/**
 * Adds one timer session to an existing entry. Only the hours and the tracked-time total change: status, output and
 * every other detail stay as they were. Hours the user typed themselves are kept as a base and only the timer's share
 * is re-rounded, so several short sessions add up correctly. Capped at 24h per entry (`capped` says when that bit).
 */
export function addSessionToLog(log: WorkLog, sessionMs: number): { log: WorkLog; capped: boolean } {
  const previous = log.trackedMs ?? 0;
  const base = Math.max(0, log.hours - trackedHours(previous));
  const trackedMs = previous + Math.max(0, sessionMs);
  const wanted = base + trackedHours(trackedMs);
  return { log: { ...log, trackedMs, hours: Math.min(24, wanted) }, capped: wanted > 24 };
}

/** The daily-log entry a finished timer becomes. */
export const timerToLog = (timer: Timer, now: number, status: string): Omit<WorkLog, 'id'> => ({ date: timer.startedOn, projectId: timer.projectId, task: timer.task, category: timer.category, hours: toLoggedHours(elapsed(timer, now)), status, output: '', notes: timer.notes, ...(timer.taskId ? { taskId: timer.taskId } : {}) });

/** Stored timers, dropping anything malformed rather than failing the whole list. */
export function parseTimers(value: unknown): Timer[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => { const result = TimerSchema.safeParse(item); return result.success ? [result.data] : []; }).slice(0, MAX_TIMERS);
}

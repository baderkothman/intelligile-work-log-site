import type { WorkLog } from '../model';
import { toMinutes } from './duration';

export const NOT_STARTED_STATUS = 'Not started';
export const DONE_STATUS = 'Done';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const isNotStarted = (status: string) => same(status, NOT_STARTED_STATUS);
export const isDone = (status: string) => same(status, DONE_STATUS);

/**
 * The one definition of "hours that count". A Not started task has not consumed working time yet, so whatever is
 * recorded on it is kept but left out of every total (daily, weekly, monthly, yearly, charts, exports). The moment its
 * status changes the recorded time counts again: nothing is copied or lost, so nothing can be counted twice.
 */
export const countsTowardHours = (log: Pick<WorkLog, 'status'>) => !isNotStarted(log.status);
export const loggedMinutes = (log: Pick<WorkLog, 'status' | 'hours'>) => (countsTowardHours(log) ? toMinutes(log.hours) : 0);
// Totals add whole minutes (see lib/duration.ts), so many small entries never drift.
export const sumMinutes = (logs: readonly Pick<WorkLog, 'status' | 'hours'>[]) => logs.reduce((sum, log) => sum + loggedMinutes(log), 0);
export const loggedHours = (log: Pick<WorkLog, 'status' | 'hours'>) => loggedMinutes(log) / 60;
export const sumHours = (logs: readonly Pick<WorkLog, 'status' | 'hours'>[]) => sumMinutes(logs) / 60;

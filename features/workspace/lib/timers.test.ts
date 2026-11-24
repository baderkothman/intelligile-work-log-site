import { describe, expect, it } from 'vitest';
import { MAX_TIMERS, createTimer, elapsed, formatClock, parseTimers, pauseTimer, resumeTimer, timerToLog, toLoggedHours, type Timer } from './timers';

const MIN = 60_000;
const input = { task: 'Write report', projectId: 'p1', category: '4. Modeling', notes: '' };
const start = (timers: Timer[] = [], id = 't1', now = 0) => createTimer(timers, input, id, '2026-11-24', now);

describe('toLoggedHours', () => {
  it.each([[1 * MIN, 0.5], [44 * MIN, 0.5], [45 * MIN, 1], [74 * MIN, 1], [75 * MIN, 1.5], [30 * 60 * MIN, 24]])('%i ms → %f h', (ms, hours) => expect(toLoggedHours(ms)).toBe(hours));
  it('always yields a valid half-hour step', () => { for (let ms = 0; ms < 10 * 60 * MIN; ms += 7 * MIN) expect(Number.isInteger(toLoggedHours(ms) * 2)).toBe(true); });
});

describe('timer lifecycle', () => {
  it('starts running and accumulates across pause and resume', () => {
    let timers = start();
    expect(elapsed(timers[0], 10 * MIN)).toBe(10 * MIN);
    timers = pauseTimer(timers, 't1', 10 * MIN);
    expect(elapsed(timers[0], 50 * MIN)).toBe(10 * MIN); // paused time doesn't count
    timers = resumeTimer(timers, 't1', 50 * MIN);
    expect(elapsed(timers[0], 55 * MIN)).toBe(15 * MIN);
  });
  it('runs timers in parallel, each keeping its own time', () => {
    let timers = start();
    timers = start(timers, 't2', 5 * MIN);
    expect(timers.map(timer => timer.runningSince !== null)).toEqual([true, true]); // starting t2 leaves t1 running
    expect(elapsed(timers[0], 20 * MIN)).toBe(20 * MIN);
    expect(elapsed(timers[1], 20 * MIN)).toBe(15 * MIN);
    timers = pauseTimer(timers, 't1', 20 * MIN);
    expect(timers.map(timer => timer.runningSince !== null)).toEqual([false, true]); // pausing one leaves the other
    timers = resumeTimer(timers, 't2', 25 * MIN); // resuming a running timer changes nothing
    expect(elapsed(timers[1], 30 * MIN)).toBe(25 * MIN);
  });
  it('caps the number of timers', () => {
    let timers: Timer[] = [];
    for (let index = 0; index < MAX_TIMERS; index++) timers = start(timers, `t${index}`);
    expect(() => start(timers, 'extra')).toThrow(/up to/);
  });
  it('rejects a timer without a task', () => expect(() => createTimer([], { ...input, task: '  ' }, 't', '2026-11-24', 0)).toThrow());
});

describe('timerToLog', () => {
  it('logs on the start day with rounded hours and the details from the timer', () => {
    const [timer] = start([], 't1', 0);
    expect(timerToLog(timer, 100 * MIN, 'Done')).toEqual({ date: '2026-11-24', projectId: 'p1', task: 'Write report', category: '4. Modeling', hours: 1.5, status: 'Done', output: '', notes: '' });
  });
});

describe('formatClock / parseTimers', () => {
  it('formats hours, minutes and seconds', () => { expect(formatClock(0)).toBe('0:00:00'); expect(formatClock(3_725_000)).toBe('1:02:05'); });
  it('keeps valid stored timers and drops broken ones', () => {
    const [timer] = start();
    expect(parseTimers([timer, { id: 'x' }, 'junk'])).toEqual([timer]);
    expect(parseTimers('nope')).toEqual([]);
  });
});

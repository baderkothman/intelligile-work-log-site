import { describe, expect, it } from 'vitest';
import { csvHours, durationWords, formatHours, formatMinutes, parseDuration, splitMinutes, toMinutes } from './duration';
import { sumHours, sumMinutes } from './hours';

describe('formatHours', () => {
  it.each([
    [1.5, '1h 30m'], [0.75, '45m'], [2.25, '2h 15m'], [8, '8h'], [0, '0m'], [5 / 60, '5m'], [0.6667, '40m'], [24, '24h']
  ])('%d → %s', (hours, text) => expect(formatHours(hours)).toBe(text));
});

describe('minutes helpers', () => {
  it('splits and words durations', () => {
    expect(splitMinutes(135)).toEqual({ hours: 2, minutes: 15 });
    expect(formatMinutes(60)).toBe('1h');
    expect(durationWords(90)).toBe('1 hour 30 minutes');
    expect(durationWords(0)).toBe('0 minutes');
  });
  it('rounds stored decimals to the minute', () => {
    expect(toMinutes(0.0833)).toBe(5);
    expect(toMinutes(0.3333)).toBe(20);
    expect(toMinutes(Number.NaN)).toBe(0);
  });
  it('writes CSV hours exactly to 4 places', () => {
    expect(csvHours(1.5)).toBe('1.5');
    expect(csvHours(5 / 60)).toBe('0.0833');
    expect(csvHours(8)).toBe('8');
  });
});

describe('parseDuration', () => {
  it.each([
    ['1.5', 90], ['1,5', 90], ['.25', 15], ['1h 30m', 90], ['1h30', 90], ['2h', 120], ['90m', 90], ['45 min', 45],
    ['1:30', 90], ['2 hours 15 minutes', 135], ['0.6667', 40]
  ])('%s → %i minutes', (text, minutes) => expect(parseDuration(text)).toBe(minutes));
  it.each(['', 'abc', '1:75', '-1', 'h'])('rejects %j', text => expect(parseDuration(text)).toBeNull());
});

describe('totals add whole minutes', () => {
  it('twelve 5-minute entries are exactly one hour', () => {
    const logs = Array.from({ length: 12 }, () => ({ status: 'Done', hours: 5 / 60 }));
    expect(sumMinutes(logs)).toBe(60);
    expect(sumHours(logs)).toBe(1);
  });
  it('legacy thirds add up without drift', () => {
    const logs = [{ status: 'Done', hours: 0.6667 }, { status: 'Done', hours: 0.3333 }, { status: 'Done', hours: 0.0833 }];
    expect(sumMinutes(logs)).toBe(65);
    expect(formatHours(sumHours(logs))).toBe('1h 5m');
  });
  it('still leaves Not started out', () => {
    expect(sumMinutes([{ status: 'Not started', hours: 2 }, { status: 'Done', hours: 0.25 }])).toBe(15);
  });
});

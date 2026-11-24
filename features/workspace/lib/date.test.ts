import { describe, expect, it } from 'vitest';
import { addDays, isValidDate, monday, monthMondays, reportMonth, reportYear } from './date';

// The workbook's rules: weeks run Monday to Sunday, and a week belongs to the month (and year) of its Monday.
describe('monday', () => {
  it.each([
    ['2026-11-23', '2026-11-23'], // Monday itself
    ['2026-11-29', '2026-11-23'], // Sunday belongs to the week that started on Monday
    ['2026-11-25', '2026-11-23'],
    ['2026-03-01', '2026-02-23'], // across a month boundary
    ['2027-01-01', '2026-12-28'], // across a year boundary
    ['2026-03-29', '2026-03-23'], // European DST change weekend
    ['2024-02-29', '2024-02-26'] // leap day
  ])('%s -> %s', (date, expected) => expect(monday(date)).toBe(expected));
});

describe('reportMonth / reportYear', () => {
  it('assigns a week that spills into the next month to the month of its Monday', () => {
    expect(reportMonth('2026-12-03')).toBe('2026-11'); // week of Mon 30 Nov
    expect(reportMonth('2026-11-30')).toBe('2026-11');
    expect(reportMonth('2026-12-07')).toBe('2026-12');
  });
  it('assigns the first days of January to the previous year when their Monday is in December', () => {
    expect(reportYear('2027-01-01')).toBe('2026');
    expect(reportYear('2027-01-04')).toBe('2027');
  });
});

describe('monthMondays', () => {
  it('lists every Monday in the month (the month\'s report weeks)', () => {
    expect(monthMondays('2026-11')).toEqual(['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']);
    expect(monthMondays('2026-02')).toEqual(['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23']);
  });
  it('starts on the 1st when the month starts on a Monday', () => {
    expect(monthMondays('2026-06')[0]).toBe('2026-06-01');
  });
});

describe('isValidDate', () => {
  it.each(['2026-11-24', '2024-02-29'])('accepts %s', value => expect(isValidDate(value)).toBe(true));
  it.each(['2026-02-29', '2026-13-01', '2026-11-31', '2026-1-5', '24/11/2026', '', 'nonsense'])('rejects %s', value => expect(isValidDate(value)).toBe(false));
});

describe('addDays', () => {
  it('crosses month, year and DST boundaries by calendar day', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });
});

import { describe, expect, it } from 'vitest';
import { EXAMPLE_WORKSPACE } from '../model';
import { MAX_IMPORT_BYTES, csvCell, normalizeImportedDate, parseCsv, parseJsonBackup } from './export';

describe('parseCsv', () => {
  it('splits rows and cells', () => {
    expect(parseCsv('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']]);
  });
  it('keeps commas, quotes and line breaks inside quoted cells', () => {
    expect(parseCsv('task,notes\n"Write, review","said ""done""\nthen left"')).toEqual([['task', 'notes'], ['Write, review', 'said "done"\nthen left']]);
  });
  it('handles Windows line endings and skips blank lines', () => {
    expect(parseCsv('a,b\r\n\r\n1,2\r\n')).toEqual([['a', 'b'], ['1', '2']]);
  });
  it('round-trips what csvCell writes', () => {
    const tricky = 'He said "hi", then\nleft';
    expect(parseCsv([csvCell('x'), csvCell(tricky)].join(','))).toEqual([['x', tricky]]);
  });
});

describe('normalizeImportedDate', () => {
  it('accepts ISO dates and ISO timestamps', () => {
    expect(normalizeImportedDate('2026-11-24')).toBe('2026-11-24');
    expect(normalizeImportedDate(' 2026-11-24T09:30:00Z ')).toBe('2026-11-24');
  });
  it('reads an unambiguous day-first date', () => {
    expect(normalizeImportedDate('24/11/2026')).toBe('2026-11-24');
  });
  it('reads an ambiguous date as month-first (US order)', () => {
    expect(normalizeImportedDate('03/04/2026')).toBe('2026-03-04');
  });
  it.each(['31/02/2026', '2026/11/24', 'yesterday', ''])('rejects %s', value => expect(normalizeImportedDate(value)).toBeNull());
});

describe('parseJsonBackup', () => {
  it('accepts a valid backup', () => {
    expect(parseJsonBackup(JSON.stringify(EXAMPLE_WORKSPACE)).logs.length).toBe(EXAMPLE_WORKSPACE.logs.length);
  });
  it('rejects malformed JSON', () => {
    expect(() => parseJsonBackup('{not json')).toThrow();
  });
  it('rejects a backup over the size limit before parsing it', () => {
    expect(() => parseJsonBackup(' '.repeat(MAX_IMPORT_BYTES + 1))).toThrow('too large');
  });
  it('rejects a backup that fails validation', () => {
    expect(() => parseJsonBackup(JSON.stringify({ ...EXAMPLE_WORKSPACE, version: 2 }))).toThrow('invalid');
  });
});

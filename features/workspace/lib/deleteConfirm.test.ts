import { describe, expect, it } from 'vitest';
import { deleteNameMatches } from './deleteConfirm';

describe('deleteNameMatches', () => {
  it('accepts the exact name, ignoring spaces at the ends', () => {
    expect(deleteNameMatches('Client workshop', 'Client workshop')).toBe(true);
    expect(deleteNameMatches('  Client workshop \n', 'Client workshop')).toBe(true);
  });
  it('refuses anything else', () => {
    expect(deleteNameMatches('client workshop', 'Client workshop')).toBe(false);
    expect(deleteNameMatches('Client', 'Client workshop')).toBe(false);
    expect(deleteNameMatches('Client  workshop', 'Client workshop')).toBe(false);
    expect(deleteNameMatches('', '')).toBe(false);
    expect(deleteNameMatches('   ', ' ')).toBe(false);
  });
});

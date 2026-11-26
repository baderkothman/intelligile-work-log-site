import { expect, it } from 'vitest';
import { sortRows } from './tableSort';

it('sorts numbers numerically and preserves the input order of ties', () => {
  const rows = [{ id: 'a', hours: 10 }, { id: 'b', hours: 2 }, { id: 'c', hours: 10 }];
  expect(sortRows(rows, row => row.hours, 'asc').map(row => row.id)).toEqual(['b', 'a', 'c']);
  expect(sortRows(rows, row => row.hours, 'desc').map(row => row.id)).toEqual(['a', 'c', 'b']);
  expect(rows.map(row => row.id)).toEqual(['a', 'b', 'c']);
});

it('sorts numbered categories naturally', () => {
  expect(sortRows(['10. Support', '2. Research'], value => value, 'asc')).toEqual(['2. Research', '10. Support']);
});

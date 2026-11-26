export type TableSort = { key: string; direction: 'asc' | 'desc' };
export type SortValue = string | number;

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

export function sortRows<T>(rows: readonly T[], valueOf: (row: T) => SortValue, direction: TableSort['direction']): T[] {
  return rows.map(row => ({ row, value: valueOf(row) })).sort((a, b) => {
    const order = typeof a.value === 'number' && typeof b.value === 'number'
      ? a.value - b.value
      : collator.compare(String(a.value), String(b.value));
    return direction === 'asc' ? order : -order;
  }).map(({ row }) => row);
}

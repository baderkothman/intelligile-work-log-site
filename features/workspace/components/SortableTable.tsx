'use client';

import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { sortRows, type SortValue, type TableSort } from '../lib/tableSort';

export type SortableColumn<T> = {
  key: string;
  label: string;
  value?: (row: T) => SortValue;
  render?: (row: T) => ReactNode;
  /** Classes for this column's header and body cells (widths, wrapping, `no-print`). */
  cellClassName?: string;
  align?: 'right';
};

export function SortableTable<T>({ label, columns, rows, rowKey, initialSort, rowClassName, footer }: {
  label: string;
  columns: SortableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  initialSort?: TableSort;
  rowClassName?: (row: T) => string | undefined;
  footer?: ReactNode;
}) {
  const [sort, setSort] = useState(initialSort);
  const sortColumn = columns.find(column => column.key === sort?.key && column.value);
  const ordered = sort && sortColumn?.value ? sortRows(rows, sortColumn.value, sort.direction) : rows;

  return <Table aria-label={label}>
    <TableHeader><TableRow className="hover:bg-transparent">
      {columns.map(({ key, label: title, value, cellClassName, align }) => {
        const direction = sortColumn?.key === key ? sort?.direction : undefined;
        const Icon = direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown;
        return <TableHead key={key} scope="col" aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : undefined} className={cn(align === 'right' && 'text-right', cellClassName)}>
          {value ? <button type="button" onClick={() => setSort({ key, direction: direction === 'asc' ? 'desc' : 'asc' })}
            className={cn('inline-flex min-h-7 items-center gap-1 rounded-sm uppercase hover:text-foreground', direction && 'text-foreground')}>
            {title}<Icon className={cn('size-3.5 print:hidden', !direction && 'opacity-40')} aria-hidden />
          </button> : title}
        </TableHead>;
      })}
    </TableRow></TableHeader>
    <TableBody>
      {ordered.map(row => <TableRow key={rowKey(row)} className={rowClassName?.(row)}>
        {columns.map(({ key, value, render, cellClassName, align }) => <TableCell key={key} className={cn(align === 'right' && 'text-right', cellClassName)}>{render ? render(row) : value?.(row)}</TableCell>)}
      </TableRow>)}
      {footer}
    </TableBody>
  </Table>;
}

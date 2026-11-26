'use client';

import { useState, type ReactNode } from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, type TableCellProps, type TableRowProps } from '@mui/material';
import { sortRows, type SortValue, type TableSort } from '../lib/tableSort';

export type SortableColumn<T> = {
  key: string;
  label: string;
  value?: (row: T) => SortValue;
  render?: (row: T) => ReactNode;
  cellProps?: TableCellProps;
};

export function SortableTable<T>({ label, columns, rows, rowKey, initialSort, rowSx, footer }: {
  label: string;
  columns: SortableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  initialSort?: TableSort;
  rowSx?: (row: T) => TableRowProps['sx'];
  footer?: ReactNode;
}) {
  const [sort, setSort] = useState(initialSort);
  const sortColumn = columns.find(column => column.key === sort?.key && column.value);
  const ordered = sort && sortColumn?.value ? sortRows(rows, sortColumn.value, sort.direction) : rows;

  return <TableContainer><Table size="small" aria-label={label}>
    <TableHead><TableRow>
      {columns.map(({ key, label: title, value, cellProps }) => {
        const direction = sortColumn?.key === key ? sort?.direction : undefined;
        return <TableCell key={key} scope="col" sortDirection={direction ?? false} align={cellProps?.align} className={cellProps?.className} sx={{ whiteSpace: 'nowrap' }}>
          {value ? <TableSortLabel active={Boolean(direction)} direction={direction ?? 'asc'}
            onClick={() => setSort({ key, direction: direction === 'asc' ? 'desc' : 'asc' })}
            sx={{
              minHeight: 28,
              '&:not(.Mui-active):not(:hover) .MuiTableSortLabel-icon': { opacity: .38 },
              '& .MuiTableSortLabel-icon': { '@media print': { display: 'none' } }
            }}>
            {title}
          </TableSortLabel> : title}
        </TableCell>;
      })}
    </TableRow></TableHead>
    <TableBody>
      {ordered.map(row => <TableRow key={rowKey(row)} hover sx={rowSx?.(row)}>
        {columns.map(({ key, value, render, cellProps }) => <TableCell key={key} {...cellProps}>{render ? render(row) : value?.(row)}</TableCell>)}
      </TableRow>)}
      {footer}
    </TableBody>
  </Table></TableContainer>;
}

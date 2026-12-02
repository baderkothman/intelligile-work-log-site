'use client';

import { Box, TableCell, TableRow, Typography } from '@mui/material';
import { loggedHours } from '../lib/hours';
import type { Project, WorkLog } from '../model';
import { formatNumber } from '../lib/date';
import { SortableTable, type SortableColumn } from './SortableTable';
import { FilterValue } from './WorkFilters';
import { Panel } from './ui';

type Bucket = { id: string; label: string; logs: WorkLog[]; dates?: string };
const totalRowSx = { bgcolor: 'var(--wl-tint-total)' };
const hours = (value: number) => `${formatNumber(value)}h`;

function summarize(logs: WorkLog[], projectType: (id: string) => string) {
  const byType = { Internal: 0, External: 0, Admin: 0 };
  const dates = new Set<string>();
  let hours = 0;
  let outputs = 0;
  for (const log of logs) {
    const type = projectType(log.projectId);
    if (type === 'Internal' || type === 'External' || type === 'Admin') byType[type] += loggedHours(log);
    hours += loggedHours(log);
    outputs += Number(Boolean(log.output.trim()));
    dates.add(log.date);
  }
  return { hours, tasks: logs.length, days: dates.size, outputs, ...byType };
}

export function PeriodSummaryTable({ title, caption, unit, buckets, logs, projectType }: {
  title: string;
  caption: string;
  unit: 'Week' | 'Month';
  buckets: Bucket[];
  logs: WorkLog[];
  projectType: (id: string) => string;
}) {
  const rows = buckets.map(bucket => ({ ...bucket, ...summarize(bucket.logs, projectType) }));
  type Row = typeof rows[number];
  const total = summarize(logs, projectType);
  const weeks = unit === 'Week';
  const metrics: SortableColumn<Row>[] = [
    { key: 'hours', label: 'Total hours', value: row => row.hours, render: row => hours(row.hours) },
    ...(['Internal', 'External', 'Admin'] as const).map(type => ({ key: type, label: type, value: (row: Row) => row[type], render: (row: Row) => hours(row[type]) })),
    ...(!weeks ? [{ key: 'days', label: 'Days worked', value: (row: Row) => row.days }] : []),
    { key: 'tasks', label: 'Tasks', value: row => row.tasks },
    { key: 'outputs', label: 'Outputs', value: row => row.outputs }
  ];
  const columns: SortableColumn<Row>[] = [
    { key: 'period', label: unit, value: row => row.id, render: row => row.label },
    ...(weeks ? [{ key: 'dates', label: 'Dates (Mon – Sun)', value: (row: Row) => row.id, render: (row: Row) => row.dates }] : []),
    ...metrics
  ];
  return <Panel sx={{ mb: 2.5 }}>
    <Box sx={{ p: 2.5, pb: 1.5 }}>
      <Typography variant="h6" component="h2">{title}</Typography>
      <Typography variant="caption" color="text.secondary">{caption}</Typography>
    </Box>
    <SortableTable label={title} rows={rows} columns={columns} rowKey={row => row.id} initialSort={{ key: 'period', direction: 'asc' }}
      footer={<TableRow sx={totalRowSx}><TableCell component="th" scope="row" colSpan={weeks ? 2 : 1}>
        <b>{weeks ? 'MONTH TOTAL' : 'YEAR TOTAL'}</b></TableCell>
        <TableCell><b>{hours(total.hours)}</b></TableCell>
        <TableCell>{hours(total.Internal)}</TableCell><TableCell>{hours(total.External)}</TableCell><TableCell>{hours(total.Admin)}</TableCell>
        {!weeks && <TableCell>{total.days}</TableCell>}
        <TableCell>{total.tasks}</TableCell><TableCell>{total.outputs}</TableCell>
      </TableRow>} />
  </Panel>;
}

function projectHours(logs: WorkLog[]) {
  const totals = new Map<string, number>();
  for (const log of logs) totals.set(log.projectId, (totals.get(log.projectId) ?? 0) + loggedHours(log));
  return totals;
}

export function ProjectHoursTable({ label, buckets, projects, logs, monthly }: {
  label: string; buckets: Bucket[]; projects: Project[]; logs: WorkLog[]; monthly?: boolean;
}) {
  const totals = projectHours(logs);
  const periodTotals = buckets.map(bucket => projectHours(bucket.logs));
  const display = monthly ? hours : formatNumber;
  const columns: SortableColumn<Project>[] = [
    { key: 'project', label: 'Project', value: project => project.name,
      render: project => <FilterValue facet="project" value={project.id}>{project.name}</FilterValue> },
    ...buckets.map((bucket, index) => ({
      key: bucket.id, label: bucket.label,
      value: (project: Project) => periodTotals[index].get(project.id) ?? 0,
      render: (project: Project) => display(periodTotals[index].get(project.id) ?? 0)
    })),
    { key: 'total', label: monthly ? 'Month total' : 'Total', value: project => totals.get(project.id) ?? 0,
      render: project => display(totals.get(project.id) ?? 0) }
  ];
  const sum = (values: Map<string, number>) => [...values.values()].reduce((total, value) => total + value, 0);
  return <SortableTable label={label} rows={projects} columns={columns} rowKey={project => project.id} footer={
    <TableRow sx={totalRowSx}><TableCell component="th" scope="row"><b>TOTAL</b></TableCell>
      {buckets.map((bucket, index) => <TableCell key={bucket.id}><b>{display(sum(periodTotals[index]))}</b></TableCell>)}
      <TableCell><b>{display(sum(totals))}</b></TableCell>
    </TableRow>
  } />;
}

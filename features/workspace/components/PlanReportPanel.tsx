'use client';

import Link from 'next/link';
import { softLink } from '../lib/desktop';
import { Box, Button, Grid, LinearProgress, Stack, Typography } from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import ReportProblemRoundedIcon from '@mui/icons-material/ReportProblemRounded';
import type { PlanItem } from '../model';
import { fmtDate, today } from '../lib/date';
import { isOverdue, planProgress, sortPlan } from '../lib/plans';
import { filterPlan } from '../lib/workFilters';
import { FilterValue, useWorkFilters } from './WorkFilters';
import { StatusChip } from './StatusChip';
import { ChartPanel } from './ui';

type Column = { title: string; caption: string; items: PlanItem[]; href: string; showProgress?: boolean };

/** The action plans behind a report: what this period planned (and how it went) and what comes next. */
export function PlanReportPanel({ title, caption, columns, projectName, projectType }: { title: string; caption: string; columns: [Column, Column]; projectName: (id: string) => string; projectType: (id: string) => string }) {
  const filters = useWorkFilters()?.filters ?? {};
  return <ChartPanel title={title} caption={caption} sx={{ mb: 2.5 }}>
    <Grid container spacing={2.5}>{columns.map(column => <Grid key={column.title} size={{ xs: 12, md: 6 }}><PlanColumn column={column} items={filterPlan(column.items, filters, projectType)} projectName={projectName} /></Grid>)}</Grid>
  </ChartPanel>;
}

function PlanColumn({ column, items: filtered, projectName }: { column: Column; items: PlanItem[]; projectName: (id: string) => string }) {
  const progress = planProgress(filtered, today());
  const items = sortPlan(filtered).slice(0, 6);
  return <Box>
    <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={1}>
      <Box minWidth={0}><Typography variant="subtitle2" component="h3">{column.title}</Typography><Typography variant="caption" color="text.secondary">{column.caption}</Typography></Box>
      <Button size="small" component={Link} {...softLink(column.href)} endIcon={<ArrowForwardRoundedIcon />} className="no-print" sx={{ flexShrink: 0 }}>{column.items.length ? 'Open plan' : 'Plan it'}</Button>
    </Stack>
    {column.showProgress && filtered.length > 0 && <Box sx={{ mt: 1.25 }}>
      <Stack direction="row" justifyContent="space-between" sx={{ mb: .5 }}><Typography variant="caption" fontWeight={700}>{progress.done} of {progress.total} done</Typography>{progress.overdue > 0 && <Stack direction="row" spacing={.5} alignItems="center" sx={{ color: 'var(--wl-chip-hold-fg)' }}><ReportProblemRoundedIcon sx={{ fontSize: 14 }} /><Typography variant="caption" fontWeight={700}>{progress.overdue} overdue</Typography></Stack>}</Stack>
      <LinearProgress variant="determinate" value={progress.percent} aria-label={`${progress.percent}% done`} sx={{ height: 6, borderRadius: 99, '& .MuiLinearProgress-bar': { bgcolor: 'success.main', borderRadius: 99 } }} />
    </Box>}
    {items.length ? <Stack component="ul" spacing={.75} sx={{ listStyle: 'none', m: 0, mt: 1.5, p: 0 }}>
      {items.map(item => { const overdue = isOverdue(item, today()); return <Stack component="li" key={item.id} direction="row" spacing={1} alignItems="center" sx={{ px: 1.25, py: .75, borderRadius: 2, bgcolor: overdue ? 'var(--wl-chip-hold-bg)' : 'action.hover' }}>
        <Box flex={1} minWidth={0}>
          <Typography variant="body2" fontWeight={600} noWrap sx={item.status === 'Done' ? { textDecoration: 'line-through', color: 'text.secondary' } : undefined}>{item.action}</Typography>
          <Stack direction="row" alignItems="center" spacing={.75} flexWrap="wrap" useFlexGap>
            {item.projectId && <FilterValue facet="project" value={item.projectId}><Typography variant="caption">{projectName(item.projectId)}</Typography></FilterValue>}
            <Typography variant="caption" color={overdue ? 'var(--wl-chip-hold-fg)' : 'text.secondary'}>
              {[item.dueDate && `${overdue ? 'Overdue · ' : 'Due '}${fmtDate(item.dueDate, { month: 'short', day: 'numeric' })}`, item.priority !== 'Medium' && `${item.priority} priority`].filter(Boolean).join(' · ')}
            </Typography>
          </Stack>
        </Box>
        <StatusChip label={item.status} />
      </Stack>; })}
      {filtered.length > items.length && <Typography variant="caption" color="text.secondary">+{filtered.length - items.length} more in the plan</Typography>}
    </Stack> : <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>{column.items.length ? 'No actions match your filters.' : 'Nothing planned yet.'}</Typography>}
  </Box>;
}

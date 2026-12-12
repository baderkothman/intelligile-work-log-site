'use client';

import Link from 'next/link';
import { ArrowRight, TriangleAlert } from 'lucide-react';
import { softLink } from '../lib/desktop';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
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
  return <ChartPanel title={title} caption={caption} className="mb-(--wl-gap)">
    <div className="grid grid-cols-1 gap-(--wl-gap) md:grid-cols-2">{columns.map(column => <PlanColumn key={column.title} column={column} items={filterPlan(column.items, filters, projectType)} projectName={projectName} />)}</div>
  </ChartPanel>;
}

function PlanColumn({ column, items: filtered, projectName }: { column: Column; items: PlanItem[]; projectName: (id: string) => string }) {
  const progress = planProgress(filtered, today());
  const items = sortPlan(filtered).slice(0, 6);
  return <div>
    <div className="flex items-baseline justify-between gap-2">
      <div className="min-w-0"><h3 className="text-sm font-medium">{column.title}</h3><p className="text-xs text-muted-foreground">{column.caption}</p></div>
      <Button size="sm" variant="ghost" asChild className="no-print shrink-0"><Link {...softLink(column.href)}>{column.items.length ? 'Open plan' : 'Plan it'}<ArrowRight data-icon="inline-end" /></Link></Button>
    </div>
    {column.showProgress && filtered.length > 0 && <div className="mt-2.5">
      <div className="mb-1 flex justify-between"><span className="text-xs font-medium">{progress.done} of {progress.total} done</span>{progress.overdue > 0 && <span className="flex items-center gap-1 text-[var(--wl-chip-hold-fg)]"><TriangleAlert className="size-3.5" /><span className="text-xs font-medium">{progress.overdue} overdue</span></span>}</div>
      <Progress value={progress.percent} aria-label={`${progress.percent}% done`} className="h-1.5" indicatorClassName="bg-success" />
    </div>}
    {items.length ? <ul className="m-0 mt-3 flex list-none flex-col gap-1.5 p-0">
      {items.map(item => { const overdue = isOverdue(item, today()); return <li key={item.id} className={cn('flex items-center gap-2 rounded-2xl px-2.5 py-1.5', overdue ? 'bg-[var(--wl-chip-hold-bg)]' : 'bg-accent')}>
        <div className="min-w-0 flex-1">
          <p className={cn('truncate text-sm font-medium', item.status === 'Done' && 'text-muted-foreground line-through')}>{item.action}</p>
          <div className="flex flex-wrap items-center gap-x-1.5">
            {item.projectId && <FilterValue facet="project" value={item.projectId}><span className="text-xs">{projectName(item.projectId)}</span></FilterValue>}
            <span className={cn('text-xs', overdue ? 'text-[var(--wl-chip-hold-fg)]' : 'text-muted-foreground')}>
              {[item.dueDate && `${overdue ? 'Overdue · ' : 'Due '}${fmtDate(item.dueDate, { month: 'short', day: 'numeric' })}`, item.priority !== 'Medium' && `${item.priority} priority`].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>
        <StatusChip label={item.status} />
      </li>; })}
      {filtered.length > items.length && <li className="text-xs text-muted-foreground">+{filtered.length - items.length} more in the plan</li>}
    </ul> : <p className="mt-3 text-sm text-muted-foreground">{column.items.length ? 'No actions match your filters.' : 'Nothing planned yet.'}</p>}
  </div>;
}

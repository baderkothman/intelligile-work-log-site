'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, ListChecks, Pencil, Redo2, Trash2, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { PLAN_LIMIT, PLAN_PRIORITIES, PLAN_STATUSES, type PlanItem, type PlanPriority, type PlanStatus, type Project } from '../model';
import { addDays, fmtDate, longMonth, monday, today } from '../lib/date';
import { carryOver, isOverdue, nextPeriod, planProgress, previousPeriod, sortPlan } from '../lib/plans';
import { filterPlan, planFacetValue } from '../lib/workFilters';
import { FilterValue, useFacetOptions, useWorkFilterBar, useWorkFilters } from './WorkFilters';
import { IsoDatePicker } from './IsoDatePicker';
import { PeriodStepper } from './PeriodStepper';
import { softLink } from '../lib/desktop';
import { hrefFor } from '../routes';
import { EmptyState, PageHeading, Panel } from './ui';
import { SelectField, TextField } from './fields';
import { StatusSelect } from './StatusSelect';

type Kind = 'week' | 'month';
type Notify = (message: string, options?: { error?: boolean; undo?: () => void }) => void;
type Props = {
  kind: Kind; period: string; setPeriod: (value: string) => void; onSwitchKind: (kind: Kind) => void;
  items: PlanItem[]; previousItems: PlanItem[]; projects: Project[]; projectName: (id: string) => string; projectType: (id: string) => string;
  onSave: (items: PlanItem[]) => void; notify: Notify;
  /** Applies an undo to the latest saved plan (not a stale copy), so later edits survive it. */
  onUndo: (change: (current: PlanItem[]) => PlanItem[]) => void;
  /** Asks for confirmation, then moves the action to the Recycle Bin. */
  onRequestRemove: (item: PlanItem) => void;
  /** The header's "New action" button opens this page's creation form. */
  creating: boolean; onCloseCreate: () => void;
};

const makeId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? `plan-${crypto.randomUUID()}` : `plan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`);
const PRIORITY_CLASS: Record<PlanPriority, string> = { High: 'border-[var(--wl-chip-hold-fg)] text-[var(--wl-chip-hold-fg)]', Medium: 'text-muted-foreground', Low: 'text-muted-foreground/60' };
const currentPeriod = (kind: Kind) => (kind === 'week' ? monday(today()) : today().slice(0, 7));
const periodLabel = (kind: Kind, period: string) => (kind === 'week' ? `${fmtDate(period, { month: 'short', day: 'numeric' })} – ${fmtDate(addDays(period, 6), { month: 'short', day: 'numeric', year: 'numeric' })}` : longMonth(period));

export function ActionPlanView({ kind, period, setPeriod, onSwitchKind, items, previousItems, projects, projectName, projectType, onSave, notify, onUndo, onRequestRemove, creating, onCloseCreate }: Props) {
  const [editing, setEditing] = useState<PlanItem | null>(null);
  const filters = useWorkFilters()?.filters ?? {};
  const available = useFacetOptions(items, planFacetValue(projectType));
  const filterBar = useWorkFilterBar({ available });
  const visibleItems = filterPlan(items, filters, projectType);
  const sorted = sortPlan(visibleItems);
  const progress = planProgress(visibleItems, today());
  const unfinished = useMemo(() => carryOver(previousItems, items, makeId), [previousItems, items]);
  const carry = filterPlan(unfinished, filters, projectType);
  const unit = kind === 'week' ? 'week' : 'month';
  const save = (next: PlanItem[]) => { try { onSave(next); return true; } catch (error) { notify(error instanceof Error ? error.message : 'Could not save the plan.', { error: true }); return false; } };
  const patch = (id: string, change: Partial<PlanItem>) => save(items.map(item => (item.id === id ? { ...item, ...change } : item)));
  const add = (item: Omit<PlanItem, 'id'>) => {
    if (items.length >= PLAN_LIMIT) { notify(`A plan holds up to ${PLAN_LIMIT} actions.`, { error: true }); return false; }
    return save([...items, { ...item, id: makeId() }]);
  };
  const carryForward = () => { const room = PLAN_LIMIT - items.length; const moved = carry.slice(0, room); if (moved.length && save([...items, ...moved])) notify(`Carried over ${moved.length} unfinished action${moved.length === 1 ? '' : 's'}.`, { undo: () => { const ids = new Set(moved.map(entry => entry.id)); onUndo(current => current.filter(entry => !ids.has(entry.id))); } }); };

  return <>
    <PageHeading title={kind === 'week' ? 'Week action plan' : 'Month action plan'} subtitle={`${periodLabel(kind, period)} · what you plan to get done, tracked to finished.`} action={<div className="flex flex-wrap items-center gap-2">{filterBar.toggle}<Button className="no-print h-10" variant="outline" asChild><Link {...softLink(hrefFor(kind === 'week' ? 'weekly' : 'monthly', period))}>{kind === 'week' ? 'Weekly report' : 'Monthly report'}<ArrowRight data-icon="inline-end" /></Link></Button></div>} />
    <p className="-mt-3 mb-(--wl-gap) text-sm text-muted-foreground">{kind === 'week' ? 'Feeds the weekly meeting deck: reviewed on slide 2 of this week\'s deck, and listed as next week\'s actions (slide 8) in last week\'s.' : 'Feeds the monthly Word report: shown on this month\'s report, and as "Focus for next month" in last month\'s.'}</p>

    <div className="mb-(--wl-gap) flex flex-col justify-between gap-3 md:flex-row md:items-end">
      <Tabs className="no-print" value={kind} onValueChange={value => onSwitchKind(value as Kind)}><TabsList className="h-10"><TabsTrigger value="week" className="px-(--wl-pad)">Week</TabsTrigger><TabsTrigger value="month" className="px-(--wl-pad)">Month</TabsTrigger></TabsList></Tabs>
      <PeriodStepper unit={unit} onPrevious={() => setPeriod(previousPeriod(kind, period))} onNext={() => setPeriod(nextPeriod(kind, period))} onCurrent={period === currentPeriod(kind) ? undefined : () => setPeriod(currentPeriod(kind))} currentLabel={kind === 'week' ? 'This week' : 'This month'}>
        {kind === 'week' ? <IsoDatePicker label="Week of" value={period} onChange={value => setPeriod(monday(value))} weekNumbers width={180} /> : <IsoDatePicker granularity="month" label="Month" value={period} onChange={setPeriod} width={180} />}
      </PeriodStepper>
    </div>

    {filterBar.panel}
    {(visibleItems.length > 0 || carry.length > 0) && <Panel className="mb-(--wl-gap) p-(--wl-pad)">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {visibleItems.length > 0 ? <><div className="min-w-0 flex-1">
          <div className="mb-1.5 flex justify-between"><span className="text-sm font-medium">{progress.done} of {progress.total} done</span><span className="text-sm text-muted-foreground">{progress.percent}%</span></div>
          <Progress value={progress.percent} aria-label={`${progress.percent}% of planned actions done`} className="h-2" indicatorClassName="bg-success" />
        </div>
        <div className="flex flex-wrap gap-2">
          <p className="text-sm text-muted-foreground"><b>{progress.open}</b> open</p>
          {progress.overdue > 0 && <p className="flex items-center gap-1 text-[var(--wl-chip-hold-fg)]"><TriangleAlert className="size-4" /><span className="text-sm font-medium">{progress.overdue} overdue</span></p>}
        </div></> : <p className="flex-1 text-sm text-muted-foreground">Last {unit} has {carry.length} unfinished action{carry.length === 1 ? '' : 's'}.</p>}
        {carry.length > 0 && items.length < PLAN_LIMIT && <Button variant="outline" onClick={carryForward} className="shrink-0"><Redo2 data-icon="inline-start" />Carry over {carry.length} unfinished from last {unit}</Button>}
      </div>
    </Panel>}

    <Panel>
      {sorted.length ? <ul className="m-0 list-none p-0" aria-label="Planned actions">
        {sorted.map(item => { const done = item.status === 'Done'; const overdue = isOverdue(item, today()); return <li key={item.id} className={cn('flex items-start gap-3 border-t px-3 py-3 first:border-t-0 sm:px-(--wl-pad)', overdue && 'bg-[var(--wl-chip-hold-bg)]')}>
          <Checkbox checked={done} onCheckedChange={checked => patch(item.id, { status: checked ? 'Done' : 'Not started' })} aria-label={`Mark "${item.action}" ${done ? 'not done' : 'done'}`} className="mt-1" />
          <div className="min-w-0 flex-1">
            <p className={cn('text-sm font-medium [overflow-wrap:anywhere]', done && 'text-muted-foreground line-through')}>{item.action}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className={cn('rounded-lg border px-1.5 text-xs font-medium', PRIORITY_CLASS[item.priority])}>{item.priority}</span>
              {item.projectId && <FilterValue facet="project" value={item.projectId}><span className="text-xs text-muted-foreground">{projectName(item.projectId)}</span></FilterValue>}
              {item.dueDate && <span className={cn('flex items-center gap-1', overdue ? 'text-[var(--wl-chip-hold-fg)]' : 'text-muted-foreground')}>{overdue && <TriangleAlert className="size-3.5" />}<span className={cn('text-xs', overdue && 'font-medium')}>{overdue ? 'Overdue · ' : 'Due '}{fmtDate(item.dueDate, { weekday: 'short', month: 'short', day: 'numeric' })}</span></span>}
            </div>
            {item.notes && <p className="mt-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">{item.notes}</p>}
          </div>
          <StatusSelect value={item.status} options={PLAN_STATUSES} label={`Status of "${item.action}"`} onChange={status => patch(item.id, { status: status as PlanStatus })} />
          <div className="flex shrink-0">
            <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Edit "${item.action}"`} onClick={() => setEditing(item)}><Pencil /></Button></TooltipTrigger><TooltipContent>Edit</TooltipContent></Tooltip>
            <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Delete "${item.action}"`} onClick={() => onRequestRemove(item)}><Trash2 /></Button></TooltipTrigger><TooltipContent>Delete</TooltipContent></Tooltip>
          </div>
        </li>; })}
      </ul> : <EmptyState icon={ListChecks} title={items.length ? 'No actions match your filters' : `Nothing planned for this ${unit} yet`} description={items.length ? 'Clear the filters to see the full plan.' : `Add the actions you intend to finish${carry.length ? `, or carry over the ${carry.length} unfinished from last ${unit}` : ''}.`} />}
    </Panel>
    {creating && <ActionDialog projects={projects} onClose={onCloseCreate} onSave={change => { if (add(change)) onCloseCreate(); }} />}
    {editing && <ActionDialog item={editing} projects={projects} onClose={() => setEditing(null)} onSave={change => { if (patch(editing.id, change)) setEditing(null); }} />}
  </>;
}

function ActionDialog({ item, projects, onClose, onSave }: { item?: PlanItem; projects: Project[]; onClose: () => void; onSave: (change: Omit<PlanItem, 'id'>) => void }) {
  const [draft, setDraft] = useState<Omit<PlanItem, 'id'>>({ action: item?.action ?? '', projectId: item?.projectId ?? '', dueDate: item?.dueDate ?? '', priority: item?.priority ?? 'Medium', status: item?.status ?? 'Not started', notes: item?.notes ?? '' });
  const set = (change: Partial<typeof draft>) => setDraft(current => ({ ...current, ...change }));
  return <Dialog open onOpenChange={next => { if (!next) onClose(); }}>
    <DialogContent className="sm:max-w-xl">
      <DialogHeader><DialogTitle className="text-[1.05rem]">{item ? 'Edit action' : 'New action'}</DialogTitle></DialogHeader>
      <form className="flex flex-col gap-4" onSubmit={(event: FormEvent) => { event.preventDefault(); if (draft.action.trim()) onSave({ ...draft, action: draft.action.trim(), notes: draft.notes.trim() }); }}>
        <TextField label="Action" required autoFocus value={draft.action} onChange={event => set({ action: event.target.value })} maxLength={300} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label="Project" value={draft.projectId} onValueChange={projectId => set({ projectId })} noneLabel="No project" placeholder="No project" options={projects.map(project => ({ value: project.id, label: project.name }))} />
          <IsoDatePicker label="Due" value={draft.dueDate} onChange={dueDate => set({ dueDate })} clearable fullWidth />
          <SelectField label="Priority" value={draft.priority} onValueChange={priority => set({ priority: priority as PlanPriority })} options={PLAN_PRIORITIES.map(priority => ({ value: priority, label: priority }))} />
          <SelectField label="Status" value={draft.status} onValueChange={status => set({ status: status as PlanStatus })} options={PLAN_STATUSES.map(status => ({ value: status, label: status }))} />
        </div>
        <TextField multiline label="Notes" value={draft.notes} onChange={event => set({ notes: event.target.value })} maxLength={1000} rows={2} />
        <DialogFooter><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!draft.action.trim()}>{item ? 'Save' : 'Add action'}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

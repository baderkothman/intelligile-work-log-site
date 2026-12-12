'use client';

import { useState, type FormEvent } from 'react';
import { Check, Pause, Play, Timer as TimerIcon, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { Project } from '../model';
import { elapsed, formatClock, isRunning, MAX_TIMERS, toLoggedMinutes, type Timer, type TimerInput } from '../lib/timers';
import { SelectField, TextField } from './fields';
import { formatMinutes } from '../lib/duration';

const clock = 'font-semibold tabular-nums';

type Props = {
  timers: Timer[]; now: number; projects: Project[]; categories: string[]; projectName: (id: string) => string;
  /** The start dialog's contents; null when it's closed. Set from outside to start a timer from a log row. */
  draft: TimerInput | null; onDraftChange: (draft: TimerInput | null) => void;
  onStart: (input: TimerInput) => void; onPause: (id: string) => void; onResume: (id: string) => void;
  onFinish: (timer: Timer) => void; onDiscard: (timer: Timer) => void;
};

/** Header control: a live clock while a timer runs, and a popover listing every timer. */
export function TimerControls({ timers, now, projects, categories, projectName, draft, onDraftChange, onStart, onPause, onResume, onFinish, onDiscard }: Props) {
  const [open, setOpen] = useState(false);
  // With several running, the header shows the most recently started one and how many others are running.
  const runningTimers = timers.filter(isRunning);
  const running = runningTimers.reduce<Timer | undefined>((latest, timer) => (!latest || (timer.runningSince ?? 0) > (latest.runningSince ?? 0) ? timer : latest), undefined);
  const others = runningTimers.length - 1;
  const label = running ? `${runningTimers.length} timer${others ? 's' : ''} running. Latest: ${running.task}, ${formatClock(elapsed(running, now))}` : timers.length ? `Timers, ${timers.length} paused` : 'Timers';
  const newDraft = () => onDraftChange({ task: '', projectId: '', category: categories[0] ?? '', notes: '' });

  return <>
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            {running
              ? <Button variant="outline" aria-label={label} aria-haspopup="dialog" className={cn(clock, 'min-w-0 border-warning px-2 text-warning sm:px-3')}><TimerIcon data-icon="inline-start" />{formatClock(elapsed(running, now))}{others > 0 && <span className="ml-1 rounded-sm bg-[var(--wl-chip-hold-bg)] px-1.5 text-xs">+{others}</span>}</Button>
              : <Button variant="ghost" size="icon-lg" aria-label={label} aria-haspopup="dialog" className="relative"><TimerIcon />{timers.length > 0 && <Badge className="absolute -top-0.5 -right-0.5 h-4 min-w-4 justify-center bg-warning px-1 text-[0.65rem] text-white">{timers.length}</Badge>}</Button>}
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{running ? (others ? `${running.task} + ${others} more running` : running.task) : 'Timers'}</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" aria-label="Timers" className="w-[min(23.75rem,calc(100vw-2rem))] gap-0 rounded-3xl p-0">
        <div className="p-4 pb-2">
          <h2 className="text-[1.05rem] font-medium">Timers</h2>
          <p className="text-xs text-muted-foreground">Finishing a timer adds its time to your daily log (to the entry it was started from, or as a new in-progress entry), rounded up to the next 5 minutes.</p>
        </div>
        {timers.length ? <ul className="m-0 flex max-h-[21.25rem] list-none flex-col gap-1.5 overflow-y-auto overscroll-y-contain px-3 py-1">
          {timers.map(timer => { const on = isRunning(timer); const ms = elapsed(timer, now); return <li key={timer.id} className={cn('rounded-2xl border p-2.5', on ? 'border-warning bg-[var(--wl-chip-hold-bg)]' : 'border-border')}>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{timer.task}</p><p className="truncate text-xs text-muted-foreground">{projectName(timer.projectId)}</p></div>
              <div className="text-right"><p className={cn('text-sm', clock)}>{formatClock(ms)}</p><p className="text-xs text-muted-foreground">{on ? 'Running' : 'Paused'} · {timer.logId ? 'adds' : 'logs'} {formatMinutes(toLoggedMinutes(ms))}</p></div>
            </div>
            <div className="mt-2 flex items-center gap-1">
              {on ? <Button size="sm" variant="ghost" onClick={() => onPause(timer.id)}><Pause data-icon="inline-start" />Pause</Button> : <Button size="sm" variant="ghost" onClick={() => onResume(timer.id)}><Play data-icon="inline-start" />Resume</Button>}
              <Button size="sm" variant="ghost" onClick={() => onFinish(timer)}><Check data-icon="inline-start" />{timer.logId ? 'Stop & add to entry' : 'Finish & log'}</Button>
              <span className="flex-1" />
              <Tooltip><TooltipTrigger asChild><Button size="icon-sm" variant="ghost" aria-label={`Discard timer "${timer.task}"`} onClick={() => onDiscard(timer)}><Trash2 /></Button></TooltipTrigger><TooltipContent>Discard without logging</TooltipContent></Tooltip>
            </div>
          </li>; })}
        </ul> : <p className="p-4 text-sm text-muted-foreground">No timers yet. Start one when you begin a task; finish it when you&apos;re done.</p>}
        <div className="p-3 pt-2"><Button className="w-full" variant="mint" disabled={timers.length >= MAX_TIMERS} onClick={newDraft}><Play data-icon="inline-start" />Start a timer</Button></div>
      </PopoverContent>
    </Popover>
    {draft && <StartTimerDialog draft={draft} projects={projects} categories={categories} onClose={() => onDraftChange(null)} onStart={input => { onStart(input); setOpen(false); }} />}
  </>;
}

function StartTimerDialog({ draft, projects, categories, onClose, onStart }: { draft: TimerInput; projects: Project[]; categories: string[]; onClose: () => void; onStart: (input: TimerInput) => void }) {
  const [error, setError] = useState('');
  const [projectId, setProjectId] = useState(draft.projectId);
  const [category, setCategory] = useState(draft.category || categories[0] || '');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { task: String(form.get('task') ?? '').trim(), projectId, category, notes: String(form.get('notes') ?? '').trim() };
    if (!input.task || !projects.some(project => project.id === input.projectId) || !categories.includes(input.category)) { setError('Add a task description and choose a project and category.'); return; }
    try { onStart(input); } catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not start the timer.'); }
  };
  return <Dialog open onOpenChange={next => { if (!next) onClose(); }}>
    <DialogContent className="sm:max-w-xl">
      <DialogHeader><DialogTitle className="text-[1.05rem]">Start a timer</DialogTitle><DialogDescription>The same details as a daily entry. Hours and date are filled in when you finish.</DialogDescription></DialogHeader>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextField label="Task description" name="task" required autoFocus defaultValue={draft.task} maxLength={300} placeholder="What are you working on?" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label="Project" required value={projectId} onValueChange={setProjectId} placeholder="Select project" options={projects.map(project => ({ value: project.id, label: `${project.name} · ${project.type}` }))} />
          <SelectField label="Task category" required value={category} onValueChange={setCategory} options={categories.map(item => ({ value: item, label: item }))} />
        </div>
        <TextField multiline label="Notes" name="notes" defaultValue={draft.notes} maxLength={2000} rows={2} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit"><Play data-icon="inline-start" />Start timer</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

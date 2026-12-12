'use client';

import { useId, useState, type FormEvent } from 'react';
import { CalendarDays, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { isoDate, parseLocal, today } from '../lib/date';
import { rem } from './ui';
import { EMPTY_RANGE, formatRange, pickDay, rangePresets, rangeProblem, sameRange, type DateRange } from '../lib/dateRange';

// The one date-range control. Quick choices, a calendar (first click sets the start, the second the end, in either
// order) and typed From / To dates for exact or distant ranges. Dates stay ISO strings outside this file; an empty
// range means all time.
type Props = {
  value: DateRange; onChange: (value: DateRange) => void; label?: string; width?: number | string;
  /** Shown on the button instead of the formatted range (e.g. "December 2026 (reporting month)" for a page default). */
  displayText?: string;
  /** The page's own default: when set and different from the value, the clear button returns to it instead of All time. */
  defaultValue?: DateRange;
  /** Overrides when the reset (×) button shows, and what it does; for pages whose "no range" isn't a range at all. */
  resettable?: boolean; onReset?: () => void;
};

export function DateRangeInput({ value, onChange, label = 'Date range', width = 260, displayText, defaultValue = EMPTY_RANGE, resettable, onReset }: Props) {
  const id = useId(); const fromId = useId(); const toId = useId(); const errorId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(value);
  const [typed, setTyped] = useState<DateRange>(value);
  const [hover, setHover] = useState('');
  const show = (next: boolean) => { if (next) { setDraft(value); setTyped(value); setHover(''); } setOpen(next); };
  const commit = (range: DateRange) => { onChange(range); setOpen(false); };
  // While only the start is chosen, preview the range up to the hovered day.
  const preview = draft.from && !draft.to && hover ? (hover < draft.from ? { from: hover, to: draft.from } : { from: draft.from, to: hover }) : draft;
  const isDefault = resettable === undefined ? sameRange(value, defaultValue) : !resettable;
  const text = displayText ?? (formatRange(value) || 'All time');
  const problem = rangeProblem(typed);
  const applyTyped = (event: FormEvent) => { event.preventDefault(); event.stopPropagation(); if (!problem) commit(typed); };

  return <Field className="shrink-0 gap-1.5" style={{ width: typeof width === 'number' ? rem(width) : width }}>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <Popover open={open} onOpenChange={show}>
      <div className="relative">
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" aria-haspopup="dialog" data-range-from={value.from} data-range-to={value.to} className={cn('h-10 w-full justify-between rounded-lg bg-transparent px-3 font-normal hover:bg-accent/60', !isDefault && 'pr-9')}>
            <span className="truncate">{text}</span>
            <CalendarDays className="size-4 text-muted-foreground" data-icon="inline-end" />
          </Button>
        </PopoverTrigger>
        {!isDefault && <Button type="button" variant="ghost" size="icon-xs" aria-label={sameRange(defaultValue, EMPTY_RANGE) ? 'Clear date range' : 'Reset date range'} onClick={() => (onReset ? onReset() : onChange(defaultValue))} className="absolute top-1/2 right-8 -translate-y-1/2"><X /></Button>}
      </div>
      {/* Never taller than the room the browser has left for it (--radix-popover-content-available-height), so on a phone the
          typed dates and Apply stay reachable by scrolling inside it instead of falling off the screen. */}
      <PopoverContent align="start" collisionPadding={8} className="flex w-auto max-w-[calc(100vw-1rem)] max-h-(--radix-popover-content-available-height) flex-col overflow-hidden p-0" aria-label="Choose a date range">
        <div className="flex min-h-0 flex-col overflow-y-auto overscroll-contain sm:flex-row">
          <ul className="grid min-w-[9.375rem] grid-cols-2 gap-0.5 p-2 sm:flex sm:flex-col" aria-label="Quick ranges">
            {rangePresets(today()).map(preset => <li key={preset.label}><Button type="button" size="sm" variant={sameRange(preset.range, value) ? 'secondary' : 'ghost'} aria-pressed={sameRange(preset.range, value)} className="w-full justify-start" onClick={() => commit(preset.range)}>{preset.label}</Button></li>)}
          </ul>
          <Separator orientation="vertical" className="hidden sm:block" />
          <div onMouseLeave={() => setHover('')}>
            <Calendar weekStartsOn={1} showOutsideDays defaultMonth={parseLocal(draft.from || today())}
              onDayClick={day => { const next = pickDay(draft, isoDate(day)); setDraft(next.range); setTyped(next.range); if (next.done) commit(next.range); }}
              onDayMouseEnter={day => setHover(isoDate(day))}
              modifiers={{
                edge: day => { const iso = isoDate(day); return iso === preview.from || iso === preview.to; },
                between: day => { const iso = isoDate(day); return !!preview.from && !!preview.to && iso > preview.from && iso < preview.to; }
              }}
              modifiersClassNames={{ edge: '[&_button]:!bg-primary [&_button]:!text-primary-foreground', between: '[&_button]:bg-primary/10' }} />
            <p className="px-4 text-xs text-muted-foreground">{draft.from && !draft.to ? 'Now pick the end date' : 'Pick a start date, or type the dates below'}</p>
            <form onSubmit={applyTyped} noValidate className="flex flex-col gap-2 px-4 pt-2 pb-3" aria-label="Type a date range">
              <div className="grid grid-cols-2 gap-2">
                <Field className="gap-1"><FieldLabel htmlFor={fromId} className="text-xs">From</FieldLabel><Input id={fromId} type="date" value={typed.from} max={typed.to || undefined} onChange={event => setTyped(current => ({ ...current, from: event.target.value }))} aria-invalid={Boolean(problem) || undefined} aria-describedby={problem ? errorId : undefined} className="h-9" /></Field>
                <Field className="gap-1"><FieldLabel htmlFor={toId} className="text-xs">To</FieldLabel><Input id={toId} type="date" value={typed.to} min={typed.from || undefined} onChange={event => setTyped(current => ({ ...current, to: event.target.value }))} aria-invalid={Boolean(problem) || undefined} aria-describedby={problem ? errorId : undefined} className="h-9" /></Field>
              </div>
              {problem && <p id={errorId} role="alert" className="text-xs text-destructive">{problem}</p>}
              <div className="flex items-center justify-between gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => commit(EMPTY_RANGE)}>All time</Button>
                <Button type="submit" size="sm" disabled={Boolean(problem)}>Apply</Button>
              </div>
            </form>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  </Field>;
}

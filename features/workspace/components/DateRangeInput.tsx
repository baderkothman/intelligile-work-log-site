'use client';

import { useId, useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Field, FieldLabel } from '@/components/ui/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { isoDate, parseLocal, today } from '../lib/date';
import { EMPTY_RANGE, formatRange, pickDay, rangePresets, type DateRange } from '../lib/dateRange';

// A single field that opens one calendar: the first click sets the start, the second the end (either order).
// Dates stay ISO strings outside this file.
type Props = { value: DateRange; onChange: (value: DateRange) => void; label?: string; width?: number };

export function DateRangeInput({ value, onChange, label = 'Date range', width = 260 }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(value);
  const [hover, setHover] = useState('');
  const show = (next: boolean) => { if (next) { setDraft(value); setHover(''); } setOpen(next); };
  const commit = (range: DateRange) => { onChange(range); setOpen(false); };
  // While only the start is chosen, preview the range up to the hovered day.
  const preview = draft.from && !draft.to && hover ? (hover < draft.from ? { from: hover, to: draft.from } : { from: draft.from, to: hover }) : draft;
  const hasValue = !!(value.from || value.to);
  const text = formatRange(value);

  return <Field className="shrink-0 gap-1.5" style={{ width }}>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <Popover open={open} onOpenChange={show}>
      <div className="relative">
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" aria-haspopup="dialog" className={cn('h-10 w-full justify-between rounded-lg bg-transparent px-3 font-normal hover:bg-accent/60', !text && 'text-muted-foreground', hasValue && 'pr-9')}>
            <span className="truncate">{text || 'Any date'}</span>
            <CalendarDays className="size-4 text-muted-foreground" data-icon="inline-end" />
          </Button>
        </PopoverTrigger>
        {hasValue && <Button type="button" variant="ghost" size="icon-xs" aria-label="Clear date range" onClick={() => onChange(EMPTY_RANGE)} className="absolute top-1/2 right-8 -translate-y-1/2"><X /></Button>}
      </div>
      <PopoverContent align="start" className="w-auto p-0" aria-label="Choose a date range">
        <div className="flex flex-col sm:flex-row">
          <ul className="flex min-w-[150px] flex-col gap-0.5 p-2" aria-label="Quick ranges">
            {rangePresets(today()).map(preset => <li key={preset.label}><Button type="button" size="sm" variant={preset.range.from === value.from && preset.range.to === value.to ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => commit(preset.range)}>{preset.label}</Button></li>)}
          </ul>
          <Separator orientation="vertical" className="hidden sm:block" />
          <div onMouseLeave={() => setHover('')}>
            <Calendar weekStartsOn={1} showOutsideDays defaultMonth={parseLocal(draft.from || today())}
              onDayClick={day => { const next = pickDay(draft, isoDate(day)); setDraft(next.range); if (next.done) commit(next.range); }}
              onDayMouseEnter={day => setHover(isoDate(day))}
              modifiers={{
                edge: day => { const iso = isoDate(day); return iso === preview.from || iso === preview.to; },
                between: day => { const iso = isoDate(day); return !!preview.from && !!preview.to && iso > preview.from && iso < preview.to; }
              }}
              modifiersClassNames={{ edge: '[&_button]:!bg-primary [&_button]:!text-primary-foreground', between: '[&_button]:bg-primary/10' }} />
            <div className="flex items-center justify-between px-4 pb-3">
              <span className="text-xs text-muted-foreground">{draft.from && !draft.to ? 'Now pick the end date' : 'Pick a start date'}</span>
              <Button type="button" size="sm" variant="ghost" onClick={() => commit(EMPTY_RANGE)}>Any date</Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  </Field>;
}

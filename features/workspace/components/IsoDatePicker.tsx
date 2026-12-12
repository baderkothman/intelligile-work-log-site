'use client';

import { useId, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Field, FieldLabel } from '@/components/ui/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { FieldLabelText } from './fields';
import { rem } from './ui';
import { fmtDate, isoDate, isValidDate, longMonth, parseLocal } from '../lib/date';

type Granularity = 'day' | 'month' | 'year';

// The workspace stores dates as ISO strings ('YYYY-MM-DD', 'YYYY-MM', 'YYYY'). Dates are parsed as local dates
// (never `new Date('2026-12-08')`, which is UTC and can land on the previous day west of Greenwich).
const FULL: Record<Granularity, (value: string) => string> = { day: value => value, month: value => `${value}-01`, year: value => `${value}-01-01` };
const SHAPE: Record<Granularity, RegExp> = { day: /^\d{4}-\d{2}-\d{2}$/, month: /^\d{4}-\d{2}$/, year: /^\d{4}$/ };
const display = (granularity: Granularity, value: string) => granularity === 'day' ? fmtDate(value) : granularity === 'month' ? longMonth(value) : value;
const MONTHS = Array.from({ length: 12 }, (_, index) => new Date(2000, index, 1).toLocaleDateString('en-US', { month: 'short' }));

type Props = {
  value: string;
  onChange: (value: string) => void;
  granularity?: Granularity;
  label?: string;
  required?: boolean;
  clearable?: boolean;
  fullWidth?: boolean;
  weekNumbers?: boolean;
  width?: number;
};

export function IsoDatePicker({ value, onChange, granularity = 'day', label, required, clearable, fullWidth, weekNumbers, width }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const valid = SHAPE[granularity].test(value) && isValidDate(FULL[granularity](value));
  const selected = valid ? parseLocal(FULL[granularity](value)) : undefined;
  const pick = (next: string) => { onChange(next); setOpen(false); };
  // Month and year pickers page through years (or a block of 12 years) with the arrows.
  const [page, setPage] = useState(() => selected?.getFullYear() ?? new Date().getFullYear());
  const yearStart = Math.floor(page / 12) * 12;

  return <Field className={cn('gap-1.5', fullWidth ? 'w-full' : 'w-auto')} style={width && !fullWidth ? { width: rem(width) } : undefined}>
    {label && <FieldLabel htmlFor={id}><FieldLabelText label={label} required={required} /></FieldLabel>}
    <Popover open={open} onOpenChange={next => { setOpen(next); if (next) setPage(selected?.getFullYear() ?? new Date().getFullYear()); }}>
      <div className="relative">
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" aria-haspopup="dialog" className={cn('h-10 w-full justify-between rounded-lg bg-transparent px-3 font-normal hover:bg-accent/60', !valid && 'text-muted-foreground', clearable && valid && 'pr-9')}>
            <span className="truncate">{valid ? display(granularity, value) : 'Pick a date'}</span>
            <CalendarDays className="size-4 text-muted-foreground" data-icon="inline-end" />
          </Button>
        </PopoverTrigger>
        {clearable && valid && <Button type="button" variant="ghost" size="icon-xs" aria-label={`Clear ${label ?? 'date'}`} onClick={() => onChange('')} className="absolute top-1/2 right-8 -translate-y-1/2"><X /></Button>}
      </div>
      <PopoverContent align="start" className="w-auto p-0" aria-label={label ? `Choose ${label.toLowerCase()}` : 'Choose a date'}>
        {granularity === 'day'
          ? <Calendar mode="single" weekStartsOn={1} showWeekNumber={weekNumbers} captionLayout="dropdown" startMonth={new Date(2000, 0)} endMonth={new Date(2100, 11)} defaultMonth={selected} selected={selected} onSelect={date => { if (date) pick(isoDate(date)); }} />
          : <div className="w-64 p-3">
            <div className="mb-2 flex items-center justify-between">
              <Button type="button" variant="ghost" size="icon-sm" aria-label={granularity === 'month' ? 'Previous year' : 'Previous years'} onClick={() => setPage(page - (granularity === 'month' ? 1 : 12))}><ChevronLeft /></Button>
              <span className="text-sm font-medium">{granularity === 'month' ? page : `${yearStart} – ${yearStart + 11}`}</span>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={granularity === 'month' ? 'Next year' : 'Next years'} onClick={() => setPage(page + (granularity === 'month' ? 1 : 12))}><ChevronRight /></Button>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {granularity === 'month'
                ? MONTHS.map((name, index) => { const iso = `${page}-${String(index + 1).padStart(2, '0')}`; return <Button key={name} type="button" size="sm" variant={iso === value ? 'default' : 'ghost'} onClick={() => pick(iso)}>{name}</Button>; })
                : Array.from({ length: 12 }, (_, index) => yearStart + index).map(year => <Button key={year} type="button" size="sm" variant={String(year) === value ? 'default' : 'ghost'} onClick={() => pick(String(year))}>{year}</Button>)}
            </div>
          </div>}
      </PopoverContent>
    </Popover>
  </Field>;
}

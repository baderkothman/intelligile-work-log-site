'use client';

import { useId } from 'react';
import { FieldDescription, FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { FieldLabelText } from './fields';

// Minutes come from a list in 5-minute steps, so an invalid step can't be typed.
const MINUTE_STEPS = Array.from({ length: 12 }, (_, index) => String(index * 5));

/** The raw form value: hours as typed (may be '' while editing) and the chosen minutes. */
export type DurationDraft = { hours: string; minutes: string };

export const draftFromMinutes = (total: number | null): DurationDraft => {
  if (total === null) return { hours: '', minutes: '0' };
  // Legacy values off the 5-minute grid show the nearest step; they are only rewritten if the person saves a change.
  const rounded = Math.round(total / 5) * 5;
  return { hours: String(Math.floor(rounded / 60)), minutes: String(rounded % 60) };
};

/** Total minutes, or null when the hours box holds something that isn't a whole number. A blank hours box counts as 0. */
export function draftToMinutes(draft: DurationDraft): number | null {
  const hoursText = draft.hours.trim();
  if (hoursText !== '' && !/^\d+$/.test(hoursText)) return null;
  return Number(hoursText || 0) * 60 + Number(draft.minutes);
}

/** Separate hours and minutes boxes under one label, for every duration typed by hand. */
export function DurationInput({ label, value, onChange, maxHours, required, error, hint, className }: {
  label: string; value: DurationDraft; onChange: (value: DurationDraft) => void; maxHours: number;
  required?: boolean; error?: string; hint?: string; className?: string;
}) {
  const id = useId();
  const noteId = error || hint ? `${id}-note` : undefined;
  return <fieldset data-invalid={Boolean(error) || undefined} aria-describedby={noteId} className={cn('flex min-w-0 flex-col gap-1.5', className)}>
    <legend className="mb-1.5 flex items-center gap-2 text-sm leading-snug font-medium select-none"><FieldLabelText label={label} required={required} /></legend>
    <div className="grid grid-cols-2 gap-2">
      <div className="relative">
        <Input id={`${id}-h`} inputMode="numeric" type="number" min={0} max={maxHours} step={1} aria-label={`${label}: hours`} aria-invalid={Boolean(error) || undefined}
          value={value.hours} onChange={event => onChange({ ...value, hours: event.target.value })} className="pr-8" placeholder="0" />
        <span aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">h</span>
      </div>
      <Select value={value.minutes} onValueChange={minutes => onChange({ ...value, minutes })}>
        <SelectTrigger aria-label={`${label}: minutes`} aria-invalid={Boolean(error) || undefined} className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent position="popper"><SelectGroup>{MINUTE_STEPS.map(step => <SelectItem key={step} value={step}>{step.padStart(2, '0')}m</SelectItem>)}</SelectGroup></SelectContent>
      </Select>
    </div>
    {error ? <FieldError id={noteId}>{error}</FieldError> : hint ? <FieldDescription id={noteId} className="text-xs">{hint}</FieldDescription> : null}
  </fieldset>;
}

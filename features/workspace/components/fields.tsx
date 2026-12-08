'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

// Thin compositions of shadcn's Field + Input / Textarea / Select, so every form labels, hints and flags errors the same way.
type Common = { label: string; required?: boolean; error?: string; hint?: ReactNode; className?: string };

export function FieldLabelText({ label, required }: { label: string; required?: boolean }) {
  return <>{label}{required && <span aria-hidden className="text-destructive"> *</span>}</>;
}

type TextFieldProps = Common & Omit<ComponentProps<'input'>, 'id' | 'className'> & { multiline?: false };
type TextAreaProps = Common & Omit<ComponentProps<'textarea'>, 'id' | 'className'> & { multiline: true };

export function TextField(props: TextFieldProps | TextAreaProps) {
  const { label, required, error, hint, className, multiline, ...rest } = props;
  const id = useId();
  const describedBy = error || hint ? `${id}-note` : undefined;
  const control = multiline
    ? <Textarea id={id} required={required} aria-invalid={Boolean(error) || undefined} aria-describedby={describedBy} {...(rest as ComponentProps<'textarea'>)} />
    : <Input id={id} required={required} aria-invalid={Boolean(error) || undefined} aria-describedby={describedBy} {...(rest as ComponentProps<'input'>)} />;
  return <Field data-invalid={Boolean(error) || undefined} className={cn('gap-1.5', className)}>
    <FieldLabel htmlFor={id}><FieldLabelText label={label} required={required} /></FieldLabel>
    {control}
    {error ? <FieldError id={`${id}-note`}>{error}</FieldError> : hint ? <FieldDescription id={`${id}-note`} className="text-xs">{hint}</FieldDescription> : null}
  </Field>;
}

// Radix Select forbids an empty-string item value, so "nothing chosen" travels as a sentinel and is mapped back to ''.
const NONE = '__none__';

type SelectFieldProps = Common & {
  value: string; onValueChange: (value: string) => void;
  options: readonly { value: string; label: ReactNode }[];
  placeholder?: string;
  /** Adds a first option that stands for '' (for example "Unmarked"). */
  noneLabel?: string;
  name?: string; disabled?: boolean; triggerClassName?: string;
  /** Extra items rendered after the options, e.g. a "+ Create project" action. */
  children?: ReactNode;
};

export function SelectField({ label, required, error, hint, className, value, onValueChange, options, placeholder = 'Select…', noneLabel, name, disabled, triggerClassName, children }: SelectFieldProps) {
  const id = useId();
  const describedBy = error || hint ? `${id}-note` : undefined;
  return <Field data-invalid={Boolean(error) || undefined} className={cn('gap-1.5', className)}>
    <FieldLabel htmlFor={id}><FieldLabelText label={label} required={required} /></FieldLabel>
    <Select value={value === '' && noneLabel ? NONE : value} onValueChange={next => onValueChange(next === NONE ? '' : next)} name={name} disabled={disabled} required={required}>
      <SelectTrigger id={id} aria-invalid={Boolean(error) || undefined} aria-describedby={describedBy} className={cn('w-full', triggerClassName)}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent position="popper"><SelectGroup>
        {noneLabel && <SelectItem value={NONE}>{noneLabel}</SelectItem>}
        {options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectGroup>{children}</SelectContent>
    </Select>
    {error ? <FieldError id={`${id}-note`}>{error}</FieldError> : hint ? <FieldDescription id={`${id}-note`} className="text-xs">{hint}</FieldDescription> : null}
  </Field>;
}

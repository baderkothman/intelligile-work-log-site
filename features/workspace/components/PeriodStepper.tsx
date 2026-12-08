'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type Props = {
  /** The period's name for screen readers and tooltips, e.g. "day", "week", "month". */
  unit: string;
  onPrevious: () => void; onNext: () => void; nextDisabled?: boolean;
  /** Jumps back to the current period; hidden while already on it. */
  onCurrent?: () => void; currentLabel: string;
  /** A picker for jumping to any period, shown between the arrows. */
  children: React.ReactNode;
  className?: string;
};

/** ‹ [picker] › [Today]: step through days, weeks or months one at a time, or jump. */
export function PeriodStepper({ unit, onPrevious, onNext, nextDisabled, onCurrent, currentLabel, children, className }: Props) {
  return <div className={cn('no-print flex items-end gap-1', className)} role="group" aria-label={`Choose ${unit}`}>
    <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-lg" onClick={onPrevious} aria-label={`Previous ${unit}`}><ChevronLeft /></Button></TooltipTrigger><TooltipContent>{`Previous ${unit}`}</TooltipContent></Tooltip>
    {children}
    <Tooltip><TooltipTrigger asChild><span><Button variant="ghost" size="icon-lg" onClick={onNext} disabled={nextDisabled} aria-label={`Next ${unit}`}><ChevronRight /></Button></span></TooltipTrigger>{!nextDisabled && <TooltipContent>{`Next ${unit}`}</TooltipContent>}</Tooltip>
    {onCurrent && <Button variant="outline" onClick={onCurrent} className="ml-1 h-10 shrink-0 rounded-lg bg-transparent">{currentLabel}</Button>}
  </div>;
}

'use client';

import { Button, IconButton, Stack, Tooltip } from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';

type Props = {
  /** The period's name for screen readers and tooltips, e.g. "day", "week", "month". */
  unit: string;
  onPrevious: () => void; onNext: () => void; nextDisabled?: boolean;
  /** Jumps back to the current period; hidden while already on it. */
  onCurrent?: () => void; currentLabel: string;
  /** A picker for jumping to any period, shown between the arrows. */
  children: React.ReactNode;
};

/** ‹ [picker] › [Today]: step through days, weeks or months one at a time, or jump. */
export function PeriodStepper({ unit, onPrevious, onNext, nextDisabled, onCurrent, currentLabel, children }: Props) {
  return <Stack className="no-print" direction="row" spacing={.5} alignItems="center" role="group" aria-label={`Choose ${unit}`}>
    <Tooltip title={`Previous ${unit}`}><IconButton onClick={onPrevious} aria-label={`Previous ${unit}`}><ChevronLeftRoundedIcon /></IconButton></Tooltip>
    {children}
    <Tooltip title={nextDisabled ? '' : `Next ${unit}`}><span><IconButton onClick={onNext} disabled={nextDisabled} aria-label={`Next ${unit}`}><ChevronRightRoundedIcon /></IconButton></span></Tooltip>
    {onCurrent && <Button size="small" variant="outlined" onClick={onCurrent} sx={{ ml: .5, flexShrink: 0 }}>{currentLabel}</Button>}
  </Stack>;
}

'use client';

import { createContext, useContext, useId, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { Box, Button, Divider, IconButton, InputAdornment, List, ListItemButton, ListItemText, Popover, Stack, TextField, Typography } from '@mui/material';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { PickerDay, type PickerDayProps } from '@mui/x-date-pickers/PickerDay';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { today } from '../lib/date';
import { EMPTY_RANGE, formatRange, pickDay, rangePresets, type DateRange } from '../lib/dateRange';

// MUI X's DateRangePicker is a paid (Pro) component, so this is a single field that opens one free DateCalendar:
// the first click sets the start, the second the end. Dates stay ISO strings outside this file.
type Highlight = { from: string; to: string };
const HighlightContext = createContext<Highlight>({ from: '', to: '' });
const HoverContext = createContext<(day: string) => void>(() => {});
const iso = (day: dayjs.Dayjs) => day.format('YYYY-MM-DD');

function RangeDay(props: PickerDayProps) {
  const { from, to } = useContext(HighlightContext);
  const onHover = useContext(HoverContext);
  const { day, outsideCurrentMonth, onMouseEnter, sx, ...rest } = props;
  const value = iso(day as dayjs.Dayjs);
  const isEdge = !outsideCurrentMonth && (value === from || value === to);
  const between = !outsideCurrentMonth && !!from && !!to && value > from && value < to;
  return <PickerDay {...rest} day={day} outsideCurrentMonth={outsideCurrentMonth} selected={isEdge} onMouseEnter={(event, date) => { onMouseEnter?.(event, date); onHover(value); }}
    sx={[{ ...(between && { bgcolor: 'var(--wl-tint-primary)', borderRadius: 1 }) }, ...(Array.isArray(sx) ? sx : [sx])]} />;
}

type Props = { value: DateRange; onChange: (value: DateRange) => void; label?: string; width?: number };

export function DateRangeInput({ value, onChange, label = 'Date range', width = 260 }: Props) {
  const anchor = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(value);
  const [hover, setHover] = useState('');
  const popoverId = useId();
  const show = () => { setDraft(value); setHover(''); setOpen(true); };
  const commit = (range: DateRange) => { onChange(range); setOpen(false); };
  // While only the start is chosen, preview the range up to the hovered day.
  const preview: Highlight = draft.from && !draft.to && hover ? (hover < draft.from ? { from: hover, to: draft.from } : { from: draft.from, to: hover }) : draft;
  const text = formatRange(value);
  const hasValue = !!(value.from || value.to);

  return <>
    <TextField ref={anchor} size="small" label={label} value={text} placeholder="Any date" onClick={show}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') { event.preventDefault(); show(); } }}
      sx={{ width, flexShrink: 0, '& input': { cursor: 'pointer' } }}
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: { readOnly: true, 'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-controls': open ? popoverId : undefined },
        input: { endAdornment: <InputAdornment position="end">{hasValue && <IconButton size="small" aria-label="Clear date range" onClick={event => { event.stopPropagation(); onChange(EMPTY_RANGE); }}><CloseRoundedIcon fontSize="small" /></IconButton>}<CalendarMonthRoundedIcon fontSize="small" color="action" sx={{ ml: .5 }} /></InputAdornment> }
      }} />
    <Popover id={popoverId} open={open} anchorEl={anchor.current} onClose={() => setOpen(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} slotProps={{ paper: { role: 'dialog', 'aria-label': 'Choose a date range', sx: { mt: .5 } } }}>
      <Stack direction={{ xs: 'column', sm: 'row' }}>
        <List dense sx={{ minWidth: 150, py: 1 }} aria-label="Quick ranges">
          {rangePresets(today()).map(preset => <ListItemButton key={preset.label} onClick={() => commit(preset.range)} selected={preset.range.from === value.from && preset.range.to === value.to}><ListItemText primary={preset.label} /></ListItemButton>)}
        </List>
        <Divider orientation="vertical" flexItem />
        <Box onMouseLeave={() => setHover('')}>
          <HighlightContext.Provider value={preview}><HoverContext.Provider value={setHover}>
            <DateCalendar value={null} referenceDate={dayjs(draft.from || today())} onChange={day => { if (!day?.isValid()) return; const next = pickDay(draft, iso(day)); setDraft(next.range); if (next.done) commit(next.range); }} slots={{ day: RangeDay }} showDaysOutsideCurrentMonth />
          </HoverContext.Provider></HighlightContext.Provider>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 2, pb: 1.5 }}>
            <Typography variant="caption" color="text.secondary">{draft.from && !draft.to ? 'Now pick the end date' : 'Pick a start date'}</Typography>
            <Button size="small" color="inherit" onClick={() => commit(EMPTY_RANGE)}>Any date</Button>
          </Stack>
        </Box>
      </Stack>
    </Popover>
  </>;
}

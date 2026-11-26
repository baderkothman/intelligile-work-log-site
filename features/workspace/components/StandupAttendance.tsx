'use client';

import { useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import { STANDUP_DAYS, STANDUP_STATUSES, type PersonalAttendance } from '../model';
import { attendanceCount, blankStandupDays, cleanPersonalAttendance, newPersonalAttendance } from '../lib/reports';
import { Panel } from './ui';

const dayLabels = Array.from({ length: STANDUP_DAYS }, (_, index) => `Day ${index + 1}`);
const attendedLabel = (attendance: PersonalAttendance) => `${attendanceCount(attendance)} of ${STANDUP_DAYS} attended`;

export function StandupAttendance({ attendance, onSave }: {
  attendance: PersonalAttendance | null;
  onSave: (attendance: PersonalAttendance | null) => void;
}) {
  const [draft, setDraft] = useState<PersonalAttendance | null>(null);
  const save = () => {
    if (!draft) return;
    onSave(cleanPersonalAttendance(draft));
    setDraft(null);
  };

  return <Panel sx={{ mb: 2.5 }}>
    <Stack spacing={2} sx={{ p: 2.5 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }}>
        <Box>
          <Typography variant="h6" component="h2">My standup attendance</Typography>
          <Typography variant="body2" color="text.secondary">{attendance ? attendedLabel(attendance) : 'Record your attendance for this week.'}</Typography>
        </Box>
        <Button className="no-print" variant="outlined" startIcon={<EditRoundedIcon />} onClick={() => setDraft(attendance ?? newPersonalAttendance())}>
          {attendance ? 'Edit attendance' : 'Record attendance'}
        </Button>
      </Stack>
      {attendance?.days && <Grid container component="dl" spacing={1} sx={{ m: 0 }}>
        {attendance.days.map((day, index) => <Grid key={dayLabels[index]} size={{ xs: 6, sm: 4, md: 2 }}>
          <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 2, px: 1.5, py: 1 }}>
            <Typography component="dt" variant="caption" color="text.secondary">{dayLabels[index]}</Typography>
            <Typography component="dd" variant="body2" fontWeight={600} sx={{ m: 0 }}>{day || 'Unmarked'}</Typography>
          </Box>
        </Grid>)}
      </Grid>}
      {attendance?.comment && <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{attendance.comment}</Typography>}
    </Stack>
    {draft && <Dialog open onClose={() => setDraft(null)} fullWidth maxWidth="sm" aria-labelledby="standup-dialog-title">
      <DialogTitle id="standup-dialog-title">My standup attendance</DialogTitle>
      <DialogContent dividers><AttendanceEditor value={draft} onChange={setDraft} /></DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={() => setDraft(null)}>Cancel</Button>
        <Button variant="contained" onClick={save}>Save attendance</Button>
      </DialogActions>
    </Dialog>}
  </Panel>;
}

export function AttendanceEditor({ value, onChange }: { value: PersonalAttendance; onChange: (attendance: PersonalAttendance) => void }) {
  const { days } = value;
  const patch = (change: Partial<PersonalAttendance>) => {
    const updated = { ...value, ...change };
    onChange({ ...updated, attendedDays: attendanceCount(updated) });
  };

  return <Stack spacing={1.5}>
    {days ? <>
      <Grid container spacing={1}>
        {days.map((day, index) => <Grid key={dayLabels[index]} size={{ xs: 6, sm: 4 }}>
          <TextField fullWidth select size="small" label={dayLabels[index]} value={day}
            slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
            onChange={event => {
              const status = event.target.value as typeof day;
              patch({ days: days.map((current, position) => position === index ? status : current) });
            }}>
            <MenuItem value="">Unmarked</MenuItem>
            {STANDUP_STATUSES.map(status => <MenuItem key={status} value={status}>{status}</MenuItem>)}
          </TextField>
        </Grid>)}
      </Grid>
      <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
        <Typography variant="body2">{attendedLabel(value)}</Typography>
        {days.every(day => !day) && <Button size="small" onClick={() => patch({ days: undefined })}>Enter weekly total</Button>}
      </Stack>
    </> : <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
      <TextField size="small" type="number" label={`Days attended (of ${STANDUP_DAYS})`} value={value.attendedDays}
        slotProps={{ htmlInput: { min: 0, max: STANDUP_DAYS, step: 1 } }}
        onChange={event => patch({ attendedDays: Math.min(STANDUP_DAYS, Math.max(0, Number.parseInt(event.target.value, 10) || 0)) })} />
      <Button size="small" onClick={() => patch({ days: blankStandupDays() })}>Replace total with daily marks</Button>
    </Stack>}
    <TextField fullWidth size="small" label="Comment (optional)" value={value.comment} slotProps={{ htmlInput: { maxLength: 300 } }}
      onChange={event => patch({ comment: event.target.value })} />
    {cleanPersonalAttendance(value) && <Button size="small" color="inherit" sx={{ alignSelf: 'flex-start' }} onClick={() => onChange(newPersonalAttendance())}>Clear attendance</Button>}
  </Stack>;
}

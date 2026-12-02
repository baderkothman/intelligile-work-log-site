'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Badge, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, MenuItem, Popover, Stack, TextField, Tooltip, Typography } from '@mui/material';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import type { Project } from '../model';
import { elapsed, formatClock, isRunning, MAX_TIMERS, toLoggedHours, type Timer, type TimerInput } from '../lib/timers';

const clockSx = { fontVariantNumeric: 'tabular-nums', fontWeight: 800 } as const;

type Props = {
  timers: Timer[]; now: number; projects: Project[]; categories: string[]; projectName: (id: string) => string;
  /** The start dialog's contents; null when it's closed. Set from outside to start a timer from a log row. */
  draft: TimerInput | null; onDraftChange: (draft: TimerInput | null) => void;
  onStart: (input: TimerInput) => void; onPause: (id: string) => void; onResume: (id: string) => void;
  onFinish: (timer: Timer) => void; onDiscard: (timer: Timer) => void;
};

/** Header control: a live clock while a timer runs, and a popover listing every timer. */
export function TimerControls({ timers, now, projects, categories, projectName, draft, onDraftChange, onStart, onPause, onResume, onFinish, onDiscard }: Props) {
  // The popover anchors to a wrapper that stays mounted while the button swaps between clock and icon.
  const anchor = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  // With several running, the header shows the most recently started one and how many others are running.
  const runningTimers = timers.filter(isRunning);
  const running = runningTimers.reduce<Timer | undefined>((latest, timer) => (!latest || (timer.runningSince ?? 0) > (latest.runningSince ?? 0) ? timer : latest), undefined);
  const others = runningTimers.length - 1;
  const label = running ? `${runningTimers.length} timer${others ? 's' : ''} running. Latest: ${running.task}, ${formatClock(elapsed(running, now))}` : timers.length ? `Timers, ${timers.length} paused` : 'Timers';
  const newDraft = () => onDraftChange({ task: '', projectId: '', category: categories[0] ?? '', notes: '' });

  return <>
    <Box component="span" ref={anchor} sx={{ display: 'inline-flex' }}><Tooltip title={running ? (others ? `${running.task} + ${others} more running` : running.task) : 'Timers'} arrow>
      {running
        ? <Button variant="outlined" color="warning" onClick={() => setOpen(true)} aria-label={label} aria-haspopup="dialog" startIcon={<TimerOutlinedIcon />} sx={{ ...clockSx, minWidth: 0, px: { xs: 1, sm: 1.5 } }}>{formatClock(elapsed(running, now))}{others > 0 && <Box component="span" sx={{ ml: .75, px: .6, borderRadius: 1, bgcolor: 'var(--wl-chip-hold-bg)', fontSize: '.75rem' }}>+{others}</Box>}</Button>
        : <IconButton onClick={() => setOpen(true)} aria-label={label} aria-haspopup="dialog"><Badge badgeContent={timers.length} color="warning"><TimerOutlinedIcon /></Badge></IconButton>}
    </Tooltip></Box>
    <Popover open={open} anchorEl={anchor.current} onClose={() => setOpen(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      slotProps={{ paper: { role: 'dialog', 'aria-label': 'Timers', sx: { mt: 1, width: 'min(380px, calc(100vw - 32px))', borderRadius: 3 } } }}>
      <Box sx={{ p: 2, pb: 1 }}>
        <Typography variant="h6">Timers</Typography>
        <Typography variant="caption" color="text.secondary">Finishing a timer adds its time to your daily log (to the entry it was started from, or as a new in-progress entry), rounded to the nearest half hour.</Typography>
      </Box>
      {timers.length ? <Stack component="ul" spacing={.75} sx={{ listStyle: 'none', m: 0, px: 1.5, py: .5, maxHeight: 340, overflowY: 'auto', overscrollBehaviorY: 'contain' }}>
        {timers.map(timer => { const on = isRunning(timer); const ms = elapsed(timer, now); return <Box component="li" key={timer.id} sx={{ p: 1.25, borderRadius: 2, border: 1, borderColor: on ? 'warning.main' : 'divider', bgcolor: on ? 'var(--wl-chip-hold-bg)' : 'transparent' }}>
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <Box flex={1} minWidth={0}><Typography variant="body2" fontWeight={800} noWrap>{timer.task}</Typography><Typography variant="caption" color="text.secondary" noWrap component="p">{projectName(timer.projectId)}</Typography></Box>
            <Box textAlign="right"><Typography variant="body2" sx={clockSx}>{formatClock(ms)}</Typography><Typography variant="caption" color="text.secondary">{on ? 'Running' : 'Paused'} · {timer.logId ? 'adds' : 'logs'} {toLoggedHours(ms)}h</Typography></Box>
          </Stack>
          <Stack direction="row" spacing={.5} sx={{ mt: 1 }}>
            {on ? <Button size="small" startIcon={<PauseRoundedIcon />} onClick={() => onPause(timer.id)}>Pause</Button> : <Button size="small" startIcon={<PlayArrowRoundedIcon />} onClick={() => onResume(timer.id)}>Resume</Button>}
            <Button size="small" startIcon={<CheckRoundedIcon />} onClick={() => onFinish(timer)}>{timer.logId ? 'Stop & add to entry' : 'Finish & log'}</Button>
            <Box flex={1} />
            <Tooltip title="Discard without logging"><IconButton size="small" aria-label={`Discard timer "${timer.task}"`} onClick={() => onDiscard(timer)}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></Tooltip>
          </Stack>
        </Box>; })}
      </Stack> : <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 2 }}>No timers yet. Start one when you begin a task; finish it when you&apos;re done.</Typography>}
      <Box sx={{ p: 1.5, pt: 1 }}><Button fullWidth variant="contained" color="secondary" startIcon={<PlayArrowRoundedIcon />} disabled={timers.length >= MAX_TIMERS} onClick={newDraft}>Start a timer</Button></Box>
    </Popover>
    {draft && <StartTimerDialog draft={draft} projects={projects} categories={categories} onClose={() => onDraftChange(null)} onStart={input => { onStart(input); setOpen(false); }} />}
  </>;
}

function StartTimerDialog({ draft, projects, categories, onClose, onStart }: { draft: TimerInput; projects: Project[]; categories: string[]; onClose: () => void; onStart: (input: TimerInput) => void }) {
  const [error, setError] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { task: String(form.get('task') ?? '').trim(), projectId: String(form.get('projectId') ?? ''), category: String(form.get('category') ?? ''), notes: String(form.get('notes') ?? '').trim() };
    if (!input.task || !projects.some(project => project.id === input.projectId) || !categories.includes(input.category)) { setError('Add a task description and choose a project and category.'); return; }
    try { onStart(input); } catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not start the timer.'); }
  };
  return <Dialog open onClose={onClose} fullWidth maxWidth="sm">
    <DialogTitle sx={{ pb: 1 }}><Stack direction="row" justifyContent="space-between" alignItems="flex-start"><Box><Typography variant="h6">Start a timer</Typography><Typography variant="caption" color="text.secondary">The same details as a daily entry. Hours and date are filled in when you finish.</Typography></Box><IconButton onClick={onClose} aria-label="Close"><CloseRoundedIcon /></IconButton></Stack></DialogTitle>
    <Box component="form" onSubmit={submit}>
      <DialogContent dividers><Grid container spacing={2}>
        <Grid size={12}><TextField fullWidth autoFocus label="Task description" name="task" required defaultValue={draft.task} slotProps={{ htmlInput: { maxLength: 300 } }} placeholder="What are you working on?" /></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth select label="Project" name="projectId" required defaultValue={draft.projectId}><MenuItem value="">Select project</MenuItem>{projects.map(project => <MenuItem value={project.id} key={project.id}>{project.name} · {project.type}</MenuItem>)}</TextField></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth select label="Task category" name="category" required defaultValue={draft.category || categories[0]}>{categories.map(category => <MenuItem value={category} key={category}>{category}</MenuItem>)}</TextField></Grid>
        <Grid size={12}><TextField fullWidth multiline minRows={2} label="Notes" name="notes" defaultValue={draft.notes} slotProps={{ htmlInput: { maxLength: 2000 } }} /></Grid>
        {error && <Grid size={12}><Typography role="alert" color="error" variant="body2">{error}</Typography></Grid>}
      </Grid></DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}><Button color="inherit" onClick={onClose}>Cancel</Button><Button type="submit" variant="contained" startIcon={<PlayArrowRoundedIcon />}>Start timer</Button></DialogActions>
    </Box>
  </Dialog>;
}

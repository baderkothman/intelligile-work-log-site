'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, MenuItem, Paper, Select, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ReportProblemRoundedIcon from '@mui/icons-material/ReportProblemRounded';
import RedoRoundedIcon from '@mui/icons-material/RedoRounded';
import { PLAN_LIMIT, PLAN_PRIORITIES, PLAN_STATUSES, type PlanItem, type PlanPriority, type PlanStatus, type Project } from '../model';
import { addDays, fmtDate, longMonth, monday, today } from '../lib/date';
import { carryOver, isOverdue, nextPeriod, planProgress, previousPeriod, sortPlan } from '../lib/plans';
import { IsoDatePicker } from './IsoDatePicker';
import { PeriodStepper } from './PeriodStepper';
import { StatusChip } from './StatusChip';

type Kind = 'week' | 'month';
type Notify = (message: string, options?: { error?: boolean; undo?: () => void }) => void;
type Props = {
  kind: Kind; period: string; setPeriod: (value: string) => void; onSwitchKind: (kind: Kind) => void;
  items: PlanItem[]; previousItems: PlanItem[]; projects: Project[]; projectName: (id: string) => string;
  onSave: (items: PlanItem[]) => void; notify: Notify;
  /** Applies an undo to the latest saved plan (not a stale copy), so later edits survive it. */
  onUndo: (change: (current: PlanItem[]) => PlanItem[]) => void;
};

const makeId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? `plan-${crypto.randomUUID()}` : `plan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`);
const PRIORITY_SX: Record<PlanPriority, object> = { High: { color: 'var(--wl-chip-hold-fg)', borderColor: 'var(--wl-chip-hold-fg)' }, Medium: { color: 'text.secondary', borderColor: 'divider' }, Low: { color: 'text.disabled', borderColor: 'divider' } };
const currentPeriod = (kind: Kind) => (kind === 'week' ? monday(today()) : today().slice(0, 7));
const periodLabel = (kind: Kind, period: string) => (kind === 'week' ? `${fmtDate(period, { month: 'short', day: 'numeric' })} – ${fmtDate(addDays(period, 6), { month: 'short', day: 'numeric', year: 'numeric' })}` : longMonth(period));

export function ActionPlanView({ kind, period, setPeriod, onSwitchKind, items, previousItems, projects, projectName, onSave, notify, onUndo }: Props) {
  const [editing, setEditing] = useState<PlanItem | null>(null);
  const sorted = useMemo(() => sortPlan(items), [items]);
  const progress = planProgress(items, today());
  const carry = useMemo(() => carryOver(previousItems, items, makeId), [previousItems, items]);
  const unit = kind === 'week' ? 'week' : 'month';
  const save = (next: PlanItem[]) => { try { onSave(next); return true; } catch (error) { notify(error instanceof Error ? error.message : 'Could not save the plan.', { error: true }); return false; } };
  const patch = (id: string, change: Partial<PlanItem>) => save(items.map(item => (item.id === id ? { ...item, ...change } : item)));
  const remove = (item: PlanItem) => { if (save(items.filter(entry => entry.id !== item.id))) notify(`Removed "${item.action}".`, { undo: () => onUndo(current => (current.some(entry => entry.id === item.id) ? current : [...current, item])) }); };
  const add = (item: Omit<PlanItem, 'id'>) => {
    if (items.length >= PLAN_LIMIT) { notify(`A plan holds up to ${PLAN_LIMIT} actions.`, { error: true }); return false; }
    return save([...items, { ...item, id: makeId() }]);
  };
  const carryForward = () => { const room = PLAN_LIMIT - items.length; const moved = carry.slice(0, room); if (moved.length && save([...items, ...moved])) notify(`Carried over ${moved.length} unfinished action${moved.length === 1 ? '' : 's'}.`, { undo: () => { const ids = new Set(moved.map(entry => entry.id)); onUndo(current => current.filter(entry => !ids.has(entry.id))); } }); };

  return <>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'flex-end' }} spacing={2} sx={{ mb: 3 }}>
      <Box><Typography variant="overline" color="success.main" fontWeight={900} letterSpacing=".16em">Action plan</Typography><Typography variant="h4" sx={{ mt: .25 }}>{kind === 'week' ? 'Week action plan' : 'Month action plan'}</Typography><Typography color="text.secondary" sx={{ mt: .75 }}>{periodLabel(kind, period)} · what you plan to get done, tracked to finished.</Typography></Box>
    </Stack>

    <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={1.5} sx={{ mb: 2.5 }}>
      <Tabs value={kind} onChange={(_, value: Kind) => onSwitchKind(value)}><Tab value="week" label="Week" /><Tab value="month" label="Month" /></Tabs>
      <PeriodStepper unit={unit} onPrevious={() => setPeriod(previousPeriod(kind, period))} onNext={() => setPeriod(nextPeriod(kind, period))} onCurrent={period === currentPeriod(kind) ? undefined : () => setPeriod(currentPeriod(kind))} currentLabel={kind === 'week' ? 'This week' : 'This month'}>
        {kind === 'week' ? <IsoDatePicker label="Week of" value={period} onChange={value => setPeriod(monday(value))} weekNumbers width={180} /> : <IsoDatePicker granularity="month" label="Month" value={period} onChange={setPeriod} width={180} />}
      </PeriodStepper>
    </Stack>

    {(items.length > 0 || carry.length > 0) && <Paper variant="outlined" sx={{ borderRadius: 3, mb: 2.5, p: 2.5 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
        {items.length > 0 ? <><Box flex={1} minWidth={0}>
          <Stack direction="row" justifyContent="space-between" sx={{ mb: .75 }}><Typography variant="body2" fontWeight={700}>{progress.done} of {progress.total} done</Typography><Typography variant="body2" color="text.secondary">{progress.percent}%</Typography></Stack>
          <LinearProgress variant="determinate" value={progress.percent} aria-label={`${progress.percent}% of planned actions done`} sx={{ height: 8, borderRadius: 99, '& .MuiLinearProgress-bar': { bgcolor: 'success.main', borderRadius: 99 } }} />
        </Box>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Typography variant="body2" color="text.secondary"><b>{progress.open}</b> open</Typography>
          {progress.overdue > 0 && <Stack direction="row" spacing={.5} alignItems="center" sx={{ color: 'var(--wl-chip-hold-fg)' }}><ReportProblemRoundedIcon sx={{ fontSize: 17 }} /><Typography variant="body2" fontWeight={700}>{progress.overdue} overdue</Typography></Stack>}
        </Stack></> : <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>Last {unit} has {carry.length} unfinished action{carry.length === 1 ? '' : 's'}.</Typography>}
        {carry.length > 0 && items.length < PLAN_LIMIT && <Button variant="outlined" startIcon={<RedoRoundedIcon />} onClick={carryForward} sx={{ flexShrink: 0 }}>Carry over {carry.length} unfinished from last {unit}</Button>}
      </Stack>
    </Paper>}

    <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
      <AddActionForm projects={projects} onAdd={add} disabled={items.length >= PLAN_LIMIT} />
      {sorted.length ? <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }} aria-label="Planned actions">
        {sorted.map(item => { const done = item.status === 'Done'; const overdue = isOverdue(item, today()); return <Box component="li" key={item.id} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, px: { xs: 1.5, sm: 2.5 }, py: 1.5, borderTop: 1, borderColor: 'divider', ...(overdue ? { bgcolor: 'var(--wl-chip-hold-bg)', boxShadow: 'inset 3px 0 0 var(--wl-chip-hold-fg)' } : {}) }}>
          <Checkbox checked={done} onChange={event => patch(item.id, { status: event.target.checked ? 'Done' : 'Not started' })} slotProps={{ input: { 'aria-label': `Mark "${item.action}" ${done ? 'not done' : 'done'}` } }} sx={{ mt: -.5, ml: -1 }} />
          <Box flex={1} minWidth={0}>
            <Typography variant="body2" fontWeight={700} sx={{ ...(done ? { textDecoration: 'line-through', color: 'text.secondary' } : {}), overflowWrap: 'anywhere' }}>{item.action}</Typography>
            <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: .5 }}>
              <Box component="span" sx={{ px: .75, py: .1, border: 1, borderRadius: 1, typography: 'caption', fontWeight: 700, ...PRIORITY_SX[item.priority] }}>{item.priority}</Box>
              {item.projectId && <Typography variant="caption" color="text.secondary">{projectName(item.projectId)}</Typography>}
              {item.dueDate && <Stack direction="row" spacing={.5} alignItems="center" sx={{ color: overdue ? 'var(--wl-chip-hold-fg)' : 'text.secondary' }}>{overdue && <ReportProblemRoundedIcon sx={{ fontSize: 14 }} />}<Typography variant="caption" fontWeight={overdue ? 700 : 400}>{overdue ? 'Overdue · ' : 'Due '}{fmtDate(item.dueDate, { weekday: 'short', month: 'short', day: 'numeric' })}</Typography></Stack>}
            </Stack>
            {item.notes && <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: .5, overflowWrap: 'anywhere' }}>{item.notes}</Typography>}
          </Box>
          <Select size="small" variant="standard" disableUnderline value={item.status} onChange={event => patch(item.id, { status: event.target.value as PlanStatus })} renderValue={value => <StatusChip label={value} />} inputProps={{ 'aria-label': `Status of "${item.action}"` }} sx={{ flexShrink: 0, '& .MuiSelect-select': { py: .25, display: 'flex', alignItems: 'center' } }}>{PLAN_STATUSES.map(status => <MenuItem key={status} value={status}><StatusChip label={status} /></MenuItem>)}</Select>
          <Stack direction="row" sx={{ flexShrink: 0 }}>
            <Tooltip title="Edit"><IconButton size="small" aria-label={`Edit "${item.action}"`} onClick={() => setEditing(item)}><EditRoundedIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Remove"><IconButton size="small" color="error" aria-label={`Remove "${item.action}"`} onClick={() => remove(item)}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></Tooltip>
          </Stack>
        </Box>; })}
      </Box> : <Stack alignItems="center" spacing={1} sx={{ p: 5, textAlign: 'center', borderTop: 1, borderColor: 'divider' }}><Typography variant="subtitle1" fontWeight={800}>Nothing planned for this {unit} yet</Typography><Typography variant="body2" color="text.secondary" maxWidth={420}>Add the actions you intend to finish{carry.length ? `, or carry over the ${carry.length} unfinished from last ${unit}` : ''}.</Typography></Stack>}
    </Paper>
    {editing && <EditActionDialog item={editing} projects={projects} onClose={() => setEditing(null)} onSave={change => { if (patch(editing.id, change)) setEditing(null); }} />}
  </>;
}

function ProjectSelect({ projects, value, onChange, fullWidth }: { projects: Project[]; value: string; onChange: (value: string) => void; fullWidth?: boolean }) {
  return <TextField select size="small" label="Project" value={value} onChange={event => onChange(event.target.value)} fullWidth={fullWidth} sx={fullWidth ? undefined : { minWidth: 180 }}><MenuItem value="">No project</MenuItem>{projects.map(project => <MenuItem key={project.id} value={project.id}>{project.name}</MenuItem>)}</TextField>;
}
function PrioritySelect({ value, onChange, fullWidth }: { value: PlanPriority; onChange: (value: PlanPriority) => void; fullWidth?: boolean }) {
  return <TextField select size="small" label="Priority" value={value} onChange={event => onChange(event.target.value as PlanPriority)} fullWidth={fullWidth} sx={fullWidth ? undefined : { minWidth: 120 }}>{PLAN_PRIORITIES.map(priority => <MenuItem key={priority} value={priority}>{priority}</MenuItem>)}</TextField>;
}

function AddActionForm({ projects, onAdd, disabled }: { projects: Project[]; onAdd: (item: Omit<PlanItem, 'id'>) => boolean; disabled: boolean }) {
  const [action, setAction] = useState(''); const [projectId, setProjectId] = useState(''); const [dueDate, setDueDate] = useState(''); const [priority, setPriority] = useState<PlanPriority>('Medium');
  const submit = (event: FormEvent) => { event.preventDefault(); const text = action.trim(); if (!text) return; if (onAdd({ action: text, projectId, dueDate, priority, status: 'Not started', notes: '' })) { setAction(''); setDueDate(''); } };
  return <Stack component="form" onSubmit={submit} direction={{ xs: 'column', lg: 'row' }} spacing={1.25} sx={{ p: 2 }}>
    <TextField size="small" fullWidth label="Add an action" placeholder="What will you get done?" value={action} onChange={event => setAction(event.target.value)} disabled={disabled} slotProps={{ htmlInput: { maxLength: 300 } }} />
    <Stack direction="row" spacing={1.25} flexWrap={{ xs: 'wrap', lg: 'nowrap' }} useFlexGap sx={{ flexShrink: 0 }}>
      <ProjectSelect projects={projects} value={projectId} onChange={setProjectId} />
      <IsoDatePicker label="Due" value={dueDate} onChange={setDueDate} clearable width={170} />
      <PrioritySelect value={priority} onChange={setPriority} />
      <Button type="submit" variant="contained" startIcon={<AddRoundedIcon />} disabled={disabled || !action.trim()} sx={{ flexShrink: 0 }}>Add</Button>
    </Stack>
  </Stack>;
}

function EditActionDialog({ item, projects, onClose, onSave }: { item: PlanItem; projects: Project[]; onClose: () => void; onSave: (change: Omit<PlanItem, 'id'>) => void }) {
  const [draft, setDraft] = useState<Omit<PlanItem, 'id'>>({ action: item.action, projectId: item.projectId, dueDate: item.dueDate, priority: item.priority, status: item.status, notes: item.notes });
  const set = (change: Partial<typeof draft>) => setDraft(current => ({ ...current, ...change }));
  return <Dialog open onClose={onClose} fullWidth maxWidth="sm">
    <DialogTitle sx={{ pb: 1 }}><Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h6">Edit action</Typography><IconButton onClick={onClose} aria-label="Close"><CloseRoundedIcon /></IconButton></Stack></DialogTitle>
    <Box component="form" onSubmit={(event: FormEvent) => { event.preventDefault(); if (draft.action.trim()) onSave({ ...draft, action: draft.action.trim(), notes: draft.notes.trim() }); }}>
      <DialogContent dividers><Grid container spacing={2}>
        <Grid size={12}><TextField fullWidth required autoFocus label="Action" value={draft.action} onChange={event => set({ action: event.target.value })} slotProps={{ htmlInput: { maxLength: 300 } }} /></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><ProjectSelect projects={projects} value={draft.projectId} onChange={projectId => set({ projectId })} fullWidth /></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><IsoDatePicker label="Due" value={draft.dueDate} onChange={dueDate => set({ dueDate })} clearable fullWidth /></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><PrioritySelect value={draft.priority} onChange={priority => set({ priority })} fullWidth /></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><TextField select fullWidth size="small" label="Status" value={draft.status} onChange={event => set({ status: event.target.value as PlanStatus })}>{PLAN_STATUSES.map(status => <MenuItem key={status} value={status}>{status}</MenuItem>)}</TextField></Grid>
        <Grid size={12}><TextField fullWidth multiline minRows={2} label="Notes" value={draft.notes} onChange={event => set({ notes: event.target.value })} slotProps={{ htmlInput: { maxLength: 1000 } }} /></Grid>
      </Grid></DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}><Button color="inherit" onClick={onClose}>Cancel</Button><Button type="submit" variant="contained" disabled={!draft.action.trim()}>Save</Button></DialogActions>
    </Box>
  </Dialog>;
}

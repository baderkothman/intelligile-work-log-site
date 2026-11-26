'use client';

import { useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, IconButton, Paper, Stack, TextField, Tooltip, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ChecklistRoundedIcon from '@mui/icons-material/ChecklistRounded';
import type { MonthlyReport, PersonalAttendance, ReportProfile, WeeklyReport } from '../model';
import { REPORT_LIMITS, cleanPersonalAttendance, cleanReportRows, emptyMonthlyReport, emptyWeeklyReport, getPersonalAttendance, newPersonalAttendance, newReportRow } from '../lib/reports';
import { AttendanceEditor } from './StandupAttendance';

type ReportDataModalProps = {
  mode: 'weekly' | 'monthly';
  periodLabel: string;
  profile: ReportProfile;
  weekly?: WeeklyReport;
  monthly?: MonthlyReport;
  onClose: () => void;
  onSave: (profile: ReportProfile, report: WeeklyReport | MonthlyReport) => void;
  /** Rows built from the action plans, offered as a starting point (and used by the export while a section is empty). */
  fromPlan?: { actions?: WeeklyReport['actions']; nextActions?: WeeklyReport['actions']; priorities?: MonthlyReport['priorities'] };
};

type RowField<T> = { key: Exclude<keyof T, 'id'> & string; label: string; maxLength: number; size?: number };

// One card per item with labelled fields, instead of free text with "|" between columns: the user no longer
// structures the data, and a stray "|" can't shift values into the wrong column.
function RowsEditor<T extends { id: string }>({ title, item, fields, rows, onChange, max, create, planRows }: { title: string; item: string; fields: RowField<T>[]; rows: T[]; onChange: (rows: T[]) => void; max: number; create: () => T; planRows?: T[] }) {
  const [focusId, setFocusId] = useState<string | null>(null);
  const set = (index: number, field: RowField<T>, value: string) => {
    onChange(rows.map((row, rowIndex) => rowIndex === index ? { ...row, [field.key]: value } : row));
  };
  const add = () => { const row = create(); setFocusId(row.id); onChange([...rows, row]); };
  // Copies plan rows not already here (fresh ids, so they can be edited independently), up to the limit.
  const copyPlan = () => { const have = new Set(rows.map(row => JSON.stringify({ ...row, id: '' }))); onChange([...rows, ...(planRows ?? []).filter(row => !have.has(JSON.stringify({ ...row, id: '' }))).map(row => ({ ...row, id: create().id }))].slice(0, max)); };
  return <Box component="section" aria-label={title}>
    <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 1 }}><Typography variant="subtitle2">{title}</Typography><Typography variant="caption" color="text.secondary">{rows.length} of {max}</Typography></Stack>
    <Stack spacing={1.5}>
      {rows.map((row, index) => <Paper key={row.id} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
        <Stack direction="row" spacing={1} alignItems="flex-start">
          <Grid container spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
            {fields.map((field, fieldIndex) => <Grid key={field.key} size={{ xs: 12, sm: field.size ?? 6 }}><TextField fullWidth label={field.label} value={String(row[field.key] ?? '')} autoFocus={row.id === focusId && fieldIndex === 0} slotProps={{ htmlInput: { maxLength: field.maxLength } }} onChange={event => set(index, field, event.target.value)} /></Grid>)}
          </Grid>
          <Tooltip title={`Remove ${item}`}><IconButton aria-label={`Remove ${item} ${index + 1}`} sx={{ p: 1.25 }} onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))}><DeleteOutlineRoundedIcon sx={{ fontSize: 20 }} /></IconButton></Tooltip>
        </Stack>
      </Paper>)}
      {!rows.length && <Typography variant="body2" color="text.secondary">{planRows?.length ? `Nothing added: the report will use the action plan (${planRows.length} item${planRows.length === 1 ? '' : 's'}). Copy it here to edit it.` : 'Nothing added yet.'}</Typography>}
    </Stack>
    <Stack direction="row" spacing={1} sx={{ mt: 1 }}><Button startIcon={<AddRoundedIcon />} onClick={add} disabled={rows.length >= max}>{rows.length >= max ? `Limit of ${max} reached` : `Add ${item}`}</Button>{planRows && planRows.length > 0 && <Button startIcon={<ChecklistRoundedIcon />} onClick={copyPlan} disabled={rows.length >= max}>Copy from action plan</Button>}</Stack>
  </Box>;
}

type Action = WeeklyReport['actions'][number];
type Highlight = WeeklyReport['highlights'][number];
type Challenge = WeeklyReport['challenges'][number];
type Priority = MonthlyReport['priorities'][number];

// Field lengths mirror model.ts. Last week's actions carry a status; next week's carry a priority (that is what the
// PowerPoint template reads for each).
const actionFields = (statusOrPriority: 'status' | 'priority'): RowField<Action>[] => [
  { key: 'action', label: 'Action', maxLength: 300, size: 12 },
  { key: 'project', label: 'Project', maxLength: 120 },
  { key: 'dueDate', label: 'Due date', maxLength: 80, size: 3 },
  statusOrPriority === 'status' ? { key: 'status', label: 'Status', maxLength: 60, size: 3 } : { key: 'priority', label: 'Priority', maxLength: 40, size: 3 },
  { key: 'comment', label: 'Comment', maxLength: 300 },
  { key: 'owner', label: 'Owner', maxLength: 120 }
];
const highlightFields: RowField<Highlight>[] = [
  { key: 'code', label: 'Code', maxLength: 80, size: 3 },
  { key: 'highlight', label: 'Highlight or milestone', maxLength: 300 },
  { key: 'owner', label: 'Owner', maxLength: 120, size: 3 }
];
const challengeFields: RowField<Challenge>[] = [
  { key: 'challenge', label: 'Challenge', maxLength: 300, size: 12 },
  { key: 'project', label: 'Project', maxLength: 120 },
  { key: 'byWhen', label: 'By when', maxLength: 80 },
  { key: 'impact', label: 'Impact', maxLength: 300 },
  { key: 'support', label: 'Support needed', maxLength: 300 }
];
const priorityFields: RowField<Priority>[] = [
  { key: 'project', label: 'Project', maxLength: 120 },
  { key: 'priority', label: 'Planned output or priority', maxLength: 300 },
  { key: 'targetDate', label: 'Target date', maxLength: 80 },
  { key: 'estimatedHours', label: 'Estimated hours', maxLength: 30 }
];

export function ReportDataModal({ mode, periodLabel, profile, weekly = emptyWeeklyReport(), monthly = emptyMonthlyReport(), onClose, onSave, fromPlan }: ReportDataModalProps) {
  const [profileForm, setProfileForm] = useState(profile);
  const [actions, setActions] = useState(weekly.actions);
  const [attendanceDraft, setAttendanceDraft] = useState<PersonalAttendance>();
  const [highlights, setHighlights] = useState(weekly.highlights);
  const [challenges, setChallenges] = useState(mode === 'weekly' ? weekly.challenges : monthly.challenges);
  const [nextActions, setNextActions] = useState(weekly.nextActions);
  const [priorities, setPriorities] = useState(monthly.priorities);
  const setProfile = (field: keyof ReportProfile, value: string) => setProfileForm(current => ({ ...current, [field]: value }));
  const save = () => {
    if (mode === 'weekly') onSave(profileForm, {
      ...weekly,
      actions: cleanReportRows(actions),
      highlights: cleanReportRows(highlights),
      challenges: cleanReportRows(challenges),
      nextActions: cleanReportRows(nextActions),
      ...(attendanceDraft && { personalAttendance: cleanPersonalAttendance(attendanceDraft) })
    });
    else onSave(profileForm, { challenges: cleanReportRows(challenges), priorities: cleanReportRows(priorities) });
  };
  const profileField = (field: keyof ReportProfile, label: string) => <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label={label} value={profileForm[field]} slotProps={{ htmlInput: { maxLength: 120 } }} onChange={event => setProfile(field, event.target.value)} /></Grid>;
  return <Dialog open onClose={onClose} fullWidth maxWidth="md" scroll="paper">
    <DialogTitle>{mode === 'weekly' ? 'Weekly report inputs' : 'Monthly report inputs'}<Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{periodLabel}. Empty rows are skipped when you save.</Typography></DialogTitle>
    <DialogContent dividers>
      <Stack spacing={3} sx={{ pt: .5 }}>
        <Typography variant="overline" color="primary">Report details</Typography>
        <Grid container spacing={1.5} sx={{ mt: '0 !important' }}>{profileField('employeeName', 'Employee name')}{profileField('role', 'Role')}{profileField('reportsTo', 'Reports to')}{profileField('preparedFor', 'Prepared for')}{mode === 'weekly' && profileField('facilitator', 'Meeting facilitator')}</Grid>
        <Divider />
        {mode === 'weekly' ? <>
          <Typography variant="overline" color="primary">Weekly meeting content</Typography>
          <RowsEditor title="Review of this week's actions (deck slide 2)" item="action" fields={actionFields('status')} rows={actions} onChange={setActions} max={REPORT_LIMITS.actions} create={newReportRow.action} planRows={fromPlan?.actions} />
          <Box component="section" aria-label="My standup attendance">
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>My standup attendance</Typography>
            <AttendanceEditor value={attendanceDraft ?? getPersonalAttendance(weekly, profile.employeeName) ?? newPersonalAttendance()} onChange={setAttendanceDraft} />
          </Box>
          <RowsEditor title="Highlights and achievements" item="highlight" fields={highlightFields} rows={highlights} onChange={setHighlights} max={REPORT_LIMITS.highlights} create={newReportRow.highlight} />
          <RowsEditor title="Challenges and decisions" item="challenge" fields={challengeFields} rows={challenges} onChange={setChallenges} max={REPORT_LIMITS.weeklyChallenges} create={newReportRow.challenge} />
          <RowsEditor title="Next week's action plan (deck slide 8)" item="action" fields={actionFields('priority')} rows={nextActions} onChange={setNextActions} max={REPORT_LIMITS.nextActions} create={newReportRow.action} planRows={fromPlan?.nextActions} />
        </> : <>
          <Typography variant="overline" color="primary">Monthly report content</Typography>
          <RowsEditor title="Challenges and support needed" item="challenge" fields={challengeFields} rows={challenges} onChange={setChallenges} max={REPORT_LIMITS.monthlyChallenges} create={newReportRow.challenge} />
          <RowsEditor title="Focus for next month" item="priority" fields={priorityFields} rows={priorities} onChange={setPriorities} max={REPORT_LIMITS.priorities} create={newReportRow.priority} planRows={fromPlan?.priorities} />
        </>}
      </Stack>
    </DialogContent>
    <DialogActions><Button onClick={onClose} color="inherit">Cancel</Button><Button onClick={save} variant="contained">Save report inputs</Button></DialogActions>
  </Dialog>;
}

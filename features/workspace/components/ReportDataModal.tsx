'use client';

import { useState } from 'react';
import { ListChecks, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { MonthlyReport, PersonalAttendance, ReportProfile, WeeklyReport } from '../model';
import { REPORT_LIMITS, cleanPersonalAttendance, cleanReportRows, emptyMonthlyReport, emptyWeeklyReport, getPersonalAttendance, newPersonalAttendance, newReportRow } from '../lib/reports';
import { AttendanceEditor } from './StandupAttendance';
import { TextField } from './fields';

const SPAN: Record<number, string> = { 12: 'sm:col-span-12', 6: 'sm:col-span-6', 3: 'sm:col-span-3' };
const Overline = ({ children }: { children: React.ReactNode }) => <p className="text-xs font-medium tracking-[.08em] text-primary uppercase">{children}</p>;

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
  return <section aria-label={title}>
    <div className="mb-2 flex items-baseline justify-between"><h3 className="text-sm font-medium">{title}</h3><span className="text-xs text-muted-foreground">{rows.length} of {max}</span></div>
    <div className="flex flex-col gap-3">
      {rows.map((row, index) => <div key={row.id} className="rounded-2xl border p-3">
        <div className="flex items-start gap-2">
          <div className="grid min-w-0 flex-1 grid-cols-12 gap-3">
            {fields.map((field, fieldIndex) => <TextField key={field.key} className={`col-span-12 ${SPAN[field.size ?? 6]}`} label={field.label} value={String(row[field.key] ?? '')} autoFocus={row.id === focusId && fieldIndex === 0} maxLength={field.maxLength} onChange={event => set(index, field, event.target.value)} />)}
          </div>
          <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-lg" className="text-destructive" aria-label={`Remove ${item} ${index + 1}`} onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))}><Trash2 /></Button></TooltipTrigger><TooltipContent>{`Remove ${item}`}</TooltipContent></Tooltip>
        </div>
      </div>)}
      {!rows.length && <p className="text-sm text-muted-foreground">{planRows?.length ? `Nothing added: the report will use the action plan (${planRows.length} item${planRows.length === 1 ? '' : 's'}). Copy it here to edit it.` : 'Nothing added yet.'}</p>}
    </div>
    <div className="mt-2 flex gap-2"><Button variant="ghost" onClick={add} disabled={rows.length >= max}><Plus data-icon="inline-start" />{rows.length >= max ? `Limit of ${max} reached` : `Add ${item}`}</Button>{planRows && planRows.length > 0 && <Button variant="ghost" onClick={copyPlan} disabled={rows.length >= max}><ListChecks data-icon="inline-start" />Copy from action plan</Button>}</div>
  </section>;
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
  const profileField = (field: keyof ReportProfile, label: string) => <TextField label={label} value={profileForm[field]} maxLength={120} onChange={event => setProfile(field, event.target.value)} />;
  return <Dialog open onOpenChange={next => { if (!next) onClose(); }}>
    <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-3xl">
      <DialogHeader className="border-b p-(--wl-pad)"><DialogTitle className="text-[1.05rem]">{mode === 'weekly' ? 'Weekly report inputs' : 'Monthly report inputs'}</DialogTitle><DialogDescription>{periodLabel}. Empty rows are skipped when you save.</DialogDescription></DialogHeader>
      <div className="flex flex-col gap-6 overflow-y-auto overscroll-y-contain p-(--wl-pad)">
        <Overline>Report details</Overline>
        <div className="-mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">{profileField('employeeName', 'Employee name')}{profileField('role', 'Role')}{profileField('reportsTo', 'Reports to')}{profileField('preparedFor', 'Prepared for')}{mode === 'weekly' && profileField('facilitator', 'Meeting facilitator')}</div>
        <Separator />
        {mode === 'weekly' ? <>
          <Overline>Weekly meeting content</Overline>
          <RowsEditor title="Review of this week's actions (deck slide 2)" item="action" fields={actionFields('status')} rows={actions} onChange={setActions} max={REPORT_LIMITS.actions} create={newReportRow.action} planRows={fromPlan?.actions} />
          <section aria-label="My standup attendance">
            <h3 className="mb-3 text-sm font-medium">My standup attendance</h3>
            <AttendanceEditor value={attendanceDraft ?? getPersonalAttendance(weekly, profile.employeeName) ?? newPersonalAttendance()} onChange={setAttendanceDraft} />
          </section>
          <RowsEditor title="Highlights and achievements" item="highlight" fields={highlightFields} rows={highlights} onChange={setHighlights} max={REPORT_LIMITS.highlights} create={newReportRow.highlight} />
          <RowsEditor title="Challenges and decisions" item="challenge" fields={challengeFields} rows={challenges} onChange={setChallenges} max={REPORT_LIMITS.weeklyChallenges} create={newReportRow.challenge} />
          <RowsEditor title="Next week's action plan (deck slide 8)" item="action" fields={actionFields('priority')} rows={nextActions} onChange={setNextActions} max={REPORT_LIMITS.nextActions} create={newReportRow.action} planRows={fromPlan?.nextActions} />
        </> : <>
          <Overline>Monthly report content</Overline>
          <RowsEditor title="Challenges and support needed" item="challenge" fields={challengeFields} rows={challenges} onChange={setChallenges} max={REPORT_LIMITS.monthlyChallenges} create={newReportRow.challenge} />
          <RowsEditor title="Focus for next month" item="priority" fields={priorityFields} rows={priorities} onChange={setPriorities} max={REPORT_LIMITS.priorities} create={newReportRow.priority} planRows={fromPlan?.priorities} />
        </>}
      </div>
      <DialogFooter className="m-0 rounded-b-xl"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>Save report inputs</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}

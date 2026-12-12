'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { STANDUP_DAYS, STANDUP_STATUSES, type PersonalAttendance } from '../model';
import { attendanceCount, blankStandupDays, cleanPersonalAttendance, newPersonalAttendance } from '../lib/reports';
import { SelectField, TextField } from './fields';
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

  return <Panel className="mb-(--wl-gap)">
    <div className="flex flex-col gap-4 p-(--wl-pad)">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[1.05rem] font-medium">My standup attendance</h2>
          <p className="text-sm text-muted-foreground">{attendance ? attendedLabel(attendance) : 'Record your attendance for this week.'}</p>
        </div>
        <Button className="no-print" variant="outline" onClick={() => setDraft(attendance ?? newPersonalAttendance())}><Pencil data-icon="inline-start" />{attendance ? 'Edit attendance' : 'Record attendance'}</Button>
      </div>
      {attendance?.days && <dl className="m-0 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
        {attendance.days.map((day, index) => <div key={dayLabels[index]} className="rounded-2xl border px-3 py-2">
          <dt className="text-xs text-muted-foreground">{dayLabels[index]}</dt>
          <dd className="m-0 text-sm font-medium">{day || 'Unmarked'}</dd>
        </div>)}
      </dl>}
      {attendance?.comment && <p className="text-sm [overflow-wrap:anywhere]">{attendance.comment}</p>}
    </div>
    {draft && <Dialog open onOpenChange={next => { if (!next) setDraft(null); }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader><DialogTitle className="text-[1.05rem]">My standup attendance</DialogTitle></DialogHeader>
        <AttendanceEditor value={draft} onChange={setDraft} />
        <DialogFooter><Button variant="ghost" onClick={() => setDraft(null)}>Cancel</Button><Button onClick={save}>Save attendance</Button></DialogFooter>
      </DialogContent>
    </Dialog>}
  </Panel>;
}

export function AttendanceEditor({ value, onChange }: { value: PersonalAttendance; onChange: (attendance: PersonalAttendance) => void }) {
  const { days } = value;
  const patch = (change: Partial<PersonalAttendance>) => {
    const updated = { ...value, ...change };
    onChange({ ...updated, attendedDays: attendanceCount(updated) });
  };

  return <div className="flex flex-col gap-3">
    {days ? <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {days.map((day, index) => <SelectField key={dayLabels[index]} label={dayLabels[index]} value={day} noneLabel="Unmarked" placeholder="Unmarked"
          options={STANDUP_STATUSES.map(status => ({ value: status, label: status }))}
          onValueChange={status => patch({ days: days.map((current, position) => position === index ? status as typeof day : current) })} />)}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm">{attendedLabel(value)}</p>
        {days.every(day => !day) && <Button size="sm" variant="ghost" onClick={() => patch({ days: undefined })}>Enter weekly total</Button>}
      </div>
    </> : <div className="flex flex-wrap items-end gap-3">
      <TextField className="w-auto" type="number" label={`Days attended (of ${STANDUP_DAYS})`} value={value.attendedDays} min={0} max={STANDUP_DAYS} step={1}
        onChange={event => patch({ attendedDays: Math.min(STANDUP_DAYS, Math.max(0, Number.parseInt(event.target.value, 10) || 0)) })} />
      <Button size="sm" variant="ghost" onClick={() => patch({ days: blankStandupDays() })}>Replace total with daily marks</Button>
    </div>}
    <TextField label="Comment (optional)" value={value.comment} maxLength={300} onChange={event => patch({ comment: event.target.value })} />
    {cleanPersonalAttendance(value) && <Button size="sm" variant="ghost" className="self-start" onClick={() => onChange(newPersonalAttendance())}>Clear attendance</Button>}
  </div>;
}

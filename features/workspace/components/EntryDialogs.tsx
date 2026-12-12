'use client';

import { FormEvent, useRef, useState } from 'react';
import { CircleCheck, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SelectGroup, SelectItem, SelectSeparator } from '@/components/ui/select';
import { PROJECT_CODE_MAX, PROJECT_TYPES, type Project, type ProjectType, type WorkLog } from '../model';
import { today } from '../lib/date';
import { isNotStarted } from '../lib/hours';
import { normalizeProjectCode, projectCodeProblem, projectNameProblem } from '../lib/projectCode';
import { toMinutes } from '../lib/duration';
import { DurationInput, draftFromMinutes, draftToMinutes } from './DurationInput';
import { IsoDatePicker } from './IsoDatePicker';
import { SelectField, TextField } from './fields';

export function ModalShell({ children, title, description, onClose }: { children: React.ReactNode; title: string; description: string; onClose: () => void }) {
  return <Dialog open onOpenChange={next => { if (!next) onClose(); }}>
    <DialogContent className="sm:max-w-xl">
      <DialogHeader><DialogTitle className="text-[1.05rem]">{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
      {children}
    </DialogContent>
  </Dialog>;
}

/** Saves a project. Returns a message when it can't be saved (shown inside the dialog), or null on success. */
export type SaveProject = (input: Omit<Project, 'id'>) => string | null;

type ProjectModalProps = {
  project?: Project;
  /** Every active project, for live name and code checks. */
  projects: Project[];
  /** The next free code for a type, used to pre-fill a new project. */
  suggestCode: (type: ProjectType) => string;
  onClose: () => void;
  onSave: SaveProject;
};

export function ProjectModal({ project, projects, suggestCode, onClose, onSave }: ProjectModalProps) {
  const [name, setName] = useState(project?.name ?? '');
  const [type, setType] = useState<ProjectType>(project?.type ?? 'Internal');
  const [code, setCode] = useState(() => project?.code ?? suggestCode(project?.type ?? 'Internal'));
  // A code the person has typed is theirs: changing the type only re-suggests while it is still the generated one.
  const [codeEdited, setCodeEdited] = useState(false);
  const [touched, setTouched] = useState(false);
  const [formError, setFormError] = useState('');
  const submitting = useRef(false);

  // Editing keeps an existing code (even a legacy one that wouldn't pass today's format check) unless it is changed.
  const codeChanged = !project || normalizeProjectCode(code) !== normalizeProjectCode(project.code);
  const codeError = codeChanged && !(project && project.code === '' && code.trim() === '') ? projectCodeProblem(code, projects, project?.id) : null;
  const nameError = projectNameProblem(name, projects, project?.id);
  const changeType = (next: ProjectType) => { setType(next); if (!project && !codeEdited) setCode(suggestCode(next)); };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); event.stopPropagation(); // the dialog can sit inside another form (the entry dialog): never submit that one too
    setTouched(true);
    if (nameError || codeError || submitting.current) return;
    submitting.current = true;
    const problem = onSave({ code: normalizeProjectCode(code), name: name.trim(), type });
    if (problem) { submitting.current = false; setFormError(problem); }
  };

  return <ModalShell title={project ? 'Edit project' : 'Add a new project'} description="Projects power your dropdowns and reports." onClose={onClose}>
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <TextField label="Project name" required autoFocus value={name} onChange={event => { setName(event.target.value); setFormError(''); }} error={touched ? nameError ?? undefined : undefined} maxLength={120} placeholder="e.g. MAP 4 — Reverse Engineering" />
      <SelectField label="Project type" required value={type} onValueChange={value => changeType(value as ProjectType)} options={PROJECT_TYPES.map(item => ({ value: item, label: item }))} />
      <TextField label="Code" required={!project} value={code} onChange={event => { setCode(event.target.value.toUpperCase()); setCodeEdited(true); setFormError(''); }} error={codeError && (touched || codeEdited) ? codeError : undefined}
        hint={project ? 'A short reference used where the name won\'t fit, such as the weekly meeting deck.' : 'Generated for you from the project type. You can edit it.'} maxLength={PROJECT_CODE_MAX} className="[&_input]:uppercase" />
      <Alert variant="info"><Info /><AlertDescription>Project type is applied automatically to every task linked to this project.</AlertDescription></Alert>
      {formError && <Alert variant="destructive"><AlertDescription>{formError}</AlertDescription></Alert>}
      <DialogFooter><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit">{project ? 'Save changes' : 'Create project'}</Button></DialogFooter>
    </form>
  </ModalShell>;
}

const CREATE_PROJECT = '__create-project__';
type Field = 'date' | 'projectId' | 'task' | 'category' | 'hours' | 'status' | 'output';
type TaskModalProps = {
  log?: WorkLog; defaultDate?: string;
  /** Starting values for a new entry, e.g. "Log time" on a project-board card (its project, title, category and link). */
  prefill?: Partial<Pick<WorkLog, 'projectId' | 'task' | 'category' | 'status' | 'taskId'>>;
  /** A status to pre-select, when the dialog opens because a status change needs more information. */
  initialStatus?: string;
  projects: Project[]; categories: string[]; statuses: string[];
  suggestCode: (type: ProjectType) => string;
  /** Creates a project from inside this dialog; `onCreated` receives its id so it can be selected. */
  onCreateProject: (input: Omit<Project, 'id'>, onCreated: (id: string) => void) => string | null;
  onClose: () => void; onSave: (input: Omit<WorkLog, 'id'>) => void;
};

export function TaskModal({ log, defaultDate, prefill, initialStatus, projects, categories, statuses, suggestCode, onCreateProject, onClose, onSave }: TaskModalProps) {
  // All fields are held in state (not read from the DOM on submit) so that opening the nested "create project" dialog
  // and coming back leaves everything exactly as it was.
  const [values, setValues] = useState({
    date: log?.date ?? defaultDate ?? today(), projectId: log?.projectId ?? prefill?.projectId ?? '', task: log?.task ?? prefill?.task ?? '', category: log?.category ?? (prefill?.category && categories.includes(prefill.category) ? prefill.category : categories[0]),
    hours: draftFromMinutes(log ? toMinutes(log.hours) : null), status: initialStatus && statuses.includes(initialStatus) ? initialStatus : log?.status ?? (prefill?.status && statuses.includes(prefill.status) ? prefill.status : statuses[0]), output: log?.output ?? '', notes: log?.notes ?? ''
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);
  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => { setValues(current => ({ ...current, [key]: value })); setErrors(current => ({ ...current, [key]: undefined })); };

  const validate = () => {
    const next: Partial<Record<Field, string>> = {};
    const minutes = draftToMinutes(values.hours);
    // 0 is allowed only for work that hasn't taken time yet; everything else needs at least one 5-minute step.
    const minimum = isNotStarted(values.status) || values.status.trim().toLowerCase() === 'in progress' ? 0 : 5;
    if (!values.date) next.date = 'Choose a date.';
    if (!values.projectId || !projects.some(project => project.id === values.projectId)) next.projectId = 'Choose a project, or create one.';
    if (!values.task.trim()) next.task = 'Describe the task.';
    if (!categories.includes(values.category)) next.category = 'Choose a category.';
    if (!statuses.includes(values.status)) next.status = 'Choose a status.';
    if (minutes === null || minutes < minimum || minutes > 24 * 60 || minutes % 5) next.hours = minutes !== null && minutes > 24 * 60 ? 'Enter no more than 24h 0m.' : minimum === 0 ? 'Enter whole hours (0 to 24) and minutes.' : 'Enter at least 5 minutes.';
    return next;
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) { setFormError('Fix the highlighted fields to continue.'); return; }
    setFormError('');
    const taskId = log ? log.taskId : prefill?.taskId;
    onSave({ ...(log?.trackedMs ? { trackedMs: log.trackedMs } : {}), ...(taskId ? { taskId } : {}), date: values.date, projectId: values.projectId, task: values.task.trim(), category: values.category, hours: (draftToMinutes(values.hours) ?? 0) / 60, status: values.status, output: values.output.trim(), notes: values.notes.trim() });
  };

  return <>
    <ModalShell title={log ? 'Edit work entry' : prefill?.taskId ? 'Log time for this task' : 'Log your work'} description={prefill?.taskId && !log ? 'This adds an entry to your daily log, linked to the board task. Saving it as Done finishes the task.' : 'Keep it brief. Your reports will update automatically.'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <IsoDatePicker label="Date" value={values.date} onChange={value => set('date', value)} required fullWidth weekNumbers />
          <DurationInput label="Time spent" required value={values.hours} onChange={value => set('hours', value)} error={errors.hours} maxHours={24} hint="Hours and minutes, up to 24h." />
        </div>
        <SelectField label="Project" required value={values.projectId} placeholder="Select project" error={errors.projectId}
          onValueChange={value => { if (value === CREATE_PROJECT) setCreating(true); else set('projectId', value); }}
          options={projects.map(project => ({ value: project.id, label: `${project.name} · ${project.type}` }))}>
          <SelectSeparator /><SelectGroup><SelectItem value={CREATE_PROJECT} className="font-medium text-primary">+ Create Project</SelectItem></SelectGroup>
        </SelectField>
        <TextField label="Task description" required value={values.task} onChange={event => set('task', event.target.value)} error={errors.task} maxLength={300} placeholder="What did you work on?" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label="Task category" required value={values.category} onValueChange={value => set('category', value)} error={errors.category} options={categories.map(category => ({ value: category, label: category }))} />
          <SelectField label="Status" required value={values.status} onValueChange={value => set('status', value)} error={errors.status} options={statuses.map(status => ({ value: status, label: status }))} />
        </div>
        <TextField label="Output / deliverable" value={values.output} onChange={event => set('output', event.target.value)} error={errors.output} hint="Optional. Add it whenever you know what was produced." maxLength={300} />
        <TextField multiline label="Notes / challenges" value={values.notes} onChange={event => set('notes', event.target.value)} maxLength={2000} rows={3} />
        {formError && <Alert variant="destructive"><AlertDescription>{formError}</AlertDescription></Alert>}
        <DialogFooter><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit"><CircleCheck data-icon="inline-start" />{log ? 'Save changes' : 'Save work entry'}</Button></DialogFooter>
      </form>
    </ModalShell>
    {/* A sibling of the form, not inside it, so its submit can never reach the entry form. */}
    {creating && <ProjectModal projects={projects} suggestCode={suggestCode} onClose={() => setCreating(false)} onSave={input => { let created = ''; const problem = onCreateProject(input, id => { created = id; }); if (problem) return problem; setValues(current => ({ ...current, projectId: created })); setErrors(current => ({ ...current, projectId: undefined })); setCreating(false); return null; }} />}
  </>;
}

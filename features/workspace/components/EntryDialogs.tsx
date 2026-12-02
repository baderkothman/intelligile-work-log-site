'use client';

import { FormEvent, useRef, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { PROJECT_CODE_MAX, PROJECT_TYPES, type Project, type ProjectType, type WorkLog } from '../model';
import { today } from '../lib/date';
import { OUTPUT_REQUIRED_MESSAGE, outputRequired } from '../lib/logRules';
import { isNotStarted } from '../lib/hours';
import { normalizeProjectCode, projectCodeProblem, projectNameProblem } from '../lib/projectCode';
import { IsoDatePicker } from './IsoDatePicker';

export function ModalShell({ children, title, description, onClose }: { children: React.ReactNode; title: string; description: string; onClose: () => void }) {
  return <Dialog open onClose={onClose} fullWidth maxWidth="sm"><DialogTitle sx={{ pb: 1 }}><Stack direction="row" justifyContent="space-between" alignItems="flex-start"><Box><Typography variant="h6">{title}</Typography><Typography variant="caption" color="text.secondary">{description}</Typography></Box><IconButton onClick={onClose} aria-label="Close"><CloseRoundedIcon /></IconButton></Stack></DialogTitle>{children}</Dialog>;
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
    <Box component="form" onSubmit={submit} noValidate><DialogContent dividers><Stack spacing={2}>
      <TextField fullWidth autoFocus label="Project name" required value={name} onChange={event => { setName(event.target.value); setFormError(''); }} error={touched && Boolean(nameError)} helperText={touched && nameError ? nameError : ' '} slotProps={{ htmlInput: { maxLength: 120 } }} placeholder="e.g. MAP 4 — Reverse Engineering" />
      <TextField fullWidth select label="Project type" required value={type} onChange={event => changeType(event.target.value as ProjectType)}>{PROJECT_TYPES.map(item => <MenuItem value={item} key={item}>{item}</MenuItem>)}</TextField>
      <TextField fullWidth label="Code" required={!project} value={code} onChange={event => { setCode(event.target.value.toUpperCase()); setCodeEdited(true); setFormError(''); }} error={Boolean(codeError) && (touched || codeEdited)} helperText={codeError && (touched || codeEdited) ? codeError : project ? 'A short reference used where the name won\'t fit, such as the weekly meeting deck.' : 'Generated for you from the project type. You can edit it.'} slotProps={{ htmlInput: { maxLength: PROJECT_CODE_MAX, style: { textTransform: 'uppercase' } } }} />
      <Alert severity="info">Project type is applied automatically to every task linked to this project.</Alert>
      {formError && <Alert severity="error">{formError}</Alert>}
    </Stack></DialogContent><DialogActions><Button onClick={onClose} color="inherit">Cancel</Button><Button variant="contained" type="submit">{project ? 'Save changes' : 'Create project'}</Button></DialogActions></Box>
  </ModalShell>;
}

const CREATE_PROJECT = '__create-project__';
type Field = 'date' | 'projectId' | 'task' | 'category' | 'hours' | 'status' | 'output';
type TaskModalProps = {
  log?: WorkLog; defaultDate?: string;
  /** A status to pre-select, when the dialog opens because a status change needs more information. */
  initialStatus?: string;
  projects: Project[]; categories: string[]; statuses: string[];
  suggestCode: (type: ProjectType) => string;
  /** Creates a project from inside this dialog; `onCreated` receives its id so it can be selected. */
  onCreateProject: (input: Omit<Project, 'id'>, onCreated: (id: string) => void) => string | null;
  onClose: () => void; onSave: (input: Omit<WorkLog, 'id'>) => void;
};

export function TaskModal({ log, defaultDate, initialStatus, projects, categories, statuses, suggestCode, onCreateProject, onClose, onSave }: TaskModalProps) {
  // All fields are held in state (not read from the DOM on submit) so that opening the nested "create project" dialog
  // and coming back leaves everything exactly as it was.
  const [values, setValues] = useState({
    date: log?.date ?? defaultDate ?? today(), projectId: log?.projectId ?? '', task: log?.task ?? '', category: log?.category ?? categories[0],
    hours: log ? String(log.hours) : '', status: initialStatus && statuses.includes(initialStatus) ? initialStatus : log?.status ?? statuses[0], output: log?.output ?? '', notes: log?.notes ?? ''
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);
  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => { setValues(current => ({ ...current, [key]: value })); setErrors(current => ({ ...current, [key]: undefined })); };

  const validate = () => {
    const next: Partial<Record<Field, string>> = {};
    const hours = values.hours.trim() === '' ? NaN : Number(values.hours);
    // 0 is allowed only for work that hasn't taken time yet; everything else needs real half-hour steps.
    const minimum = isNotStarted(values.status) || values.status.trim().toLowerCase() === 'in progress' ? 0 : 0.5;
    if (!values.date) next.date = 'Choose a date.';
    if (!values.projectId || !projects.some(project => project.id === values.projectId)) next.projectId = 'Choose a project, or create one.';
    if (!values.task.trim()) next.task = 'Describe the task.';
    if (!categories.includes(values.category)) next.category = 'Choose a category.';
    if (!statuses.includes(values.status)) next.status = 'Choose a status.';
    if (!Number.isFinite(hours) || hours < minimum || hours > 24 || !Number.isInteger(hours * 2)) next.hours = minimum === 0 ? 'Enter hours from 0 to 24 in half-hour steps.' : 'Enter hours from 0.5 to 24 in half-hour steps.';
    if (outputRequired(values.status, values.output)) next.output = OUTPUT_REQUIRED_MESSAGE;
    return next;
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) { setFormError('Fix the highlighted fields to continue.'); return; }
    setFormError('');
    onSave({ ...(log?.trackedMs ? { trackedMs: log.trackedMs } : {}), date: values.date, projectId: values.projectId, task: values.task.trim(), category: values.category, hours: Number(values.hours), status: values.status, output: values.output.trim(), notes: values.notes.trim() });
  };

  return <>
    <ModalShell title={log ? 'Edit work entry' : 'Log your work'} description="Keep it brief. Your reports will update automatically." onClose={onClose}>
      <Box component="form" onSubmit={submit} noValidate><DialogContent dividers><Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}><IsoDatePicker label="Date" value={values.date} onChange={value => set('date', value)} required fullWidth weekNumbers /></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Hours spent" type="number" required value={values.hours} onChange={event => set('hours', event.target.value)} error={Boolean(errors.hours)} slotProps={{ htmlInput: { min: 0, max: 24, step: .5 } }} helperText={errors.hours ?? 'Use 0.5-hour increments.'} /></Grid>
        <Grid size={12}><TextField fullWidth select label="Project" required value={values.projectId} error={Boolean(errors.projectId)} helperText={errors.projectId}
          onChange={event => { if (event.target.value === CREATE_PROJECT) setCreating(true); else set('projectId', event.target.value); }}>
          <MenuItem value="">Select project</MenuItem>
          {projects.map(project => <MenuItem value={project.id} key={project.id}>{project.name} · {project.type}</MenuItem>)}
          <Divider component="li" />
          <MenuItem value={CREATE_PROJECT} sx={{ color: 'primary.main', fontWeight: 700 }}>+ Create Project</MenuItem>
        </TextField></Grid>
        <Grid size={12}><TextField fullWidth label="Task description" required value={values.task} onChange={event => set('task', event.target.value)} error={Boolean(errors.task)} helperText={errors.task} slotProps={{ htmlInput: { maxLength: 300 } }} placeholder="What did you work on?" /></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth select label="Task category" required value={values.category} onChange={event => set('category', event.target.value)} error={Boolean(errors.category)} helperText={errors.category}>{categories.map(category => <MenuItem value={category} key={category}>{category}</MenuItem>)}</TextField></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth select label="Status" required value={values.status} onChange={event => set('status', event.target.value)} error={Boolean(errors.status)} helperText={errors.status}>{statuses.map(status => <MenuItem value={status} key={status}>{status}</MenuItem>)}</TextField></Grid>
        <Grid size={12}><TextField fullWidth label="Output / deliverable" required={outputRequired(values.status, '')} value={values.output} onChange={event => set('output', event.target.value)} error={Boolean(errors.output)} helperText={errors.output ?? (outputRequired(values.status, '') ? 'Required when a task is Done.' : 'Optional until the task is Done.')} slotProps={{ htmlInput: { maxLength: 300 } }} /></Grid>
        <Grid size={12}><TextField fullWidth multiline minRows={3} label="Notes / challenges" value={values.notes} onChange={event => set('notes', event.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }} /></Grid>
        {formError && <Grid size={12}><Alert severity="error">{formError}</Alert></Grid>}
      </Grid></DialogContent><DialogActions><Button onClick={onClose} color="inherit">Cancel</Button><Button variant="contained" type="submit" startIcon={<CheckCircleOutlineRoundedIcon />}>{log ? 'Save changes' : 'Save work entry'}</Button></DialogActions></Box>
    </ModalShell>
    {/* A sibling of the form, not inside it, so its submit can never reach the entry form. */}
    {creating && <ProjectModal projects={projects} suggestCode={suggestCode} onClose={() => setCreating(false)} onSave={input => { let created = ''; const problem = onCreateProject(input, id => { created = id; }); if (problem) return problem; setValues(current => ({ ...current, projectId: created })); setErrors(current => ({ ...current, projectId: undefined })); setCreating(false); return null; }} />}
  </>;
}

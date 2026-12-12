'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, closestCorners, useDroppable, useSensor, useSensors, type Announcements, type DragEndEvent, type DragOverEvent, type DragStartEvent, type UniqueIdentifier } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Clock, FolderOpen, GripVertical, MoreHorizontal, Pencil, Play, Plus, Timer as TimerIcon, Trash2, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { ESTIMATE_MAX_MINUTES, TASK_STATUSES, type Milestone, type Project, type ProjectTask, type TaskStatus, type WorkLog } from '../model';
import { NO_MILESTONE, boardColumns, boardProgress, isMilestoneOverdue, taskLoggedMinutes, type BoardColumn } from '../lib/board';
import { fmtDate, today } from '../lib/date';
import { formatMinutes } from '../lib/duration';
import { DurationInput, draftFromMinutes, draftToMinutes, type DurationDraft } from './DurationInput';
import { IsoDatePicker } from './IsoDatePicker';
import { SelectField, TextField } from './fields';
import { StatusChip } from './StatusChip';
import { StatusSelect } from './StatusSelect';
import { EmptyState, PageHeading, Panel } from './ui';

type TaskInput = Omit<ProjectTask, 'id'>;
type Props = {
  project: Project | undefined;
  milestones: Milestone[]; tasks: ProjectTask[]; logs: WorkLog[]; categories: string[];
  /** Cards with a timer running right now, so the card can say so. */
  timedTaskIds: ReadonlySet<string>;
  creatingTask: boolean; onCloseCreateTask: () => void;
  onAddMilestone: (input: Omit<Milestone, 'id'>) => void; onEditMilestone: (id: string, change: Pick<Milestone, 'name' | 'dueDate'>) => void;
  onMoveMilestone: (id: string, step: -1 | 1) => void; onRequestDeleteMilestone: (milestone: Milestone, taskCount: number) => void;
  onAddTask: (input: TaskInput) => boolean; onEditTask: (id: string, input: TaskInput) => boolean; onSetStatus: (id: string, status: TaskStatus) => void;
  onMoveTask: (id: string, milestoneId: string, index: number) => void; onRequestDeleteTask: (task: ProjectTask) => void;
  onStart: (task: ProjectTask) => void; onLogTime: (task: ProjectTask) => void;
};

const COLUMN_PREFIX = 'column:';
const columnDropId = (id: string) => `${COLUMN_PREFIX}${id}`;
const columnName = (column: Pick<BoardColumn, 'milestone'>) => column.milestone?.name ?? 'No milestone';

/**
 * A project split into milestones (columns) and predefined task cards. Cards aren't in the daily log until they're
 * used: Start runs a timer (finishing it logs an entry linked to the card) and Log time opens a pre-filled entry.
 * Cards can be dragged between and within columns by their handle (pointer, touch or keyboard), and every move is also
 * in the card's menu. A move changes only the card's milestone and position.
 */
export function ProjectBoardView(props: Props) {
  const { project, milestones, tasks, logs, categories, timedTaskIds, creatingTask, onCloseCreateTask } = props;
  const [editingMilestone, setEditingMilestone] = useState<Milestone | 'new' | null>(null);
  const [editingTask, setEditingTask] = useState<{ task?: ProjectTask; milestoneId: string } | null>(null);
  const projectId = project?.id ?? '';
  const columns = useMemo(() => boardColumns({ milestones, tasks }, projectId), [milestones, tasks, projectId]);
  const projectTasks = useMemo(() => tasks.filter(task => task.projectId === projectId), [tasks, projectId]);
  const progress = boardProgress(projectTasks, logs);
  const projectMilestones = milestones.filter(item => item.projectId === projectId);

  if (!project) return <><PageHeading title="Project not found" subtitle="It may have been deleted or moved to the Recycle Bin." />
    <Panel><EmptyState icon={FolderOpen} title="This project isn't in your workspace" description="Open the Projects page to choose another project, or restore it from the Recycle Bin." action={<Button asChild variant="outline"><Link href="/projects"><ArrowLeft data-icon="inline-start" />All projects</Link></Button>} /></Panel></>;

  const taskDialog = creatingTask ? { milestoneId: columns.find(column => column.milestone)?.id ?? NO_MILESTONE } : editingTask;
  const closeTaskDialog = () => { if (creatingTask) onCloseCreateTask(); setEditingTask(null); };

  return <>
    <PageHeading title={project.name} subtitle={`${project.code ? `${project.code} · ` : ''}${project.type} project · plan the work as milestones and task cards. A card joins your daily log when you start it or log time for it.`}
      action={<div className="flex flex-wrap gap-2"><Button variant="ghost" asChild><Link href="/projects"><ArrowLeft data-icon="inline-start" />All projects</Link></Button><Button variant="outline" onClick={() => setEditingMilestone('new')}><Plus data-icon="inline-start" />Add milestone</Button></div>} />
    <Panel className="mb-(--wl-gap) p-(--wl-pad)">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex justify-between gap-2"><span className="text-sm font-medium">{progress.done} of {progress.total} task{progress.total === 1 ? '' : 's'} done</span><span className="text-sm text-muted-foreground">{progress.percent}%</span></div>
          <Progress value={progress.percent} aria-label={`${progress.percent}% of tasks done`} className="h-2" indicatorClassName="bg-success" />
        </div>
        <p className="text-sm text-muted-foreground"><b className="text-foreground">{formatMinutes(progress.loggedMinutes)}</b> logged{progress.estimateMinutes ? <> of <b className="text-foreground">{formatMinutes(progress.estimateMinutes)}</b> estimated</> : null} · {projectMilestones.length} milestone{projectMilestones.length === 1 ? '' : 's'}</p>
      </div>
    </Panel>
    <Board {...props} columns={columns} openMilestone={setEditingMilestone} openTask={task => setEditingTask({ task, milestoneId: task.milestoneId })} newTask={milestoneId => setEditingTask({ milestoneId })} />
    <p className="mt-3 text-xs text-muted-foreground">Drag a card by its handle to reorder it or move it to another milestone. From the keyboard: focus the handle, press Space, use the arrow keys, then press Space again. Each card&apos;s menu has the same moves.</p>
    {editingMilestone && <MilestoneDialog milestone={editingMilestone === 'new' ? undefined : editingMilestone} onClose={() => setEditingMilestone(null)}
      onSave={change => { if (editingMilestone === 'new') props.onAddMilestone({ projectId, ...change }); else props.onEditMilestone(editingMilestone.id, change); setEditingMilestone(null); }} />}
    {taskDialog && <TaskCardDialog key={taskDialog.task?.id ?? 'new'} task={taskDialog.task} projectId={projectId} milestoneId={taskDialog.milestoneId} milestones={projectMilestones} categories={categories} onClose={closeTaskDialog}
      onSave={input => { const ok = taskDialog.task ? props.onEditTask(taskDialog.task.id, input) : props.onAddTask(input); if (ok) closeTaskDialog(); }} />}
  </>;
}

function Board({ columns, logs, timedTaskIds, onMoveTask, onMoveMilestone, onRequestDeleteMilestone, onRequestDeleteTask, onSetStatus, onStart, onLogTime, openMilestone, openTask, newTask }: Props & {
  columns: BoardColumn[]; openMilestone: (milestone: Milestone) => void; openTask: (task: ProjectTask) => void; newTask: (milestoneId: string) => void;
}) {
  // While dragging, the board shows a working copy of each column's card ids; the workspace changes only on drop.
  const [dragItems, setDragItems] = useState<Record<string, string[]> | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const byId = useMemo(() => new Map(columns.flatMap(column => column.tasks).map(task => [task.id, task])), [columns]);
  const items = dragItems ?? Object.fromEntries(columns.map(column => [column.id, column.tasks.map(task => task.id)]));
  const columnOf = (id: UniqueIdentifier) => { const key = String(id); if (key.startsWith(COLUMN_PREFIX)) return key.slice(COLUMN_PREFIX.length); return Object.keys(items).find(column => items[column].includes(key)); };
  const nameOf = (id: UniqueIdentifier | undefined) => { if (id === undefined) return ''; const column = columnOf(id); return columnName(columns.find(item => item.id === column) ?? { milestone: null }); };
  const titleOf = (id: UniqueIdentifier) => byId.get(String(id))?.title ?? 'task';
  const positionIn = (id: UniqueIdentifier) => { const column = columnOf(id); return column === undefined ? 0 : items[column].indexOf(String(id)) + 1; };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up "${titleOf(active.id)}" in ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `"${titleOf(active.id)}" is over ${nameOf(over.id)}, position ${positionIn(active.id)}.` : `"${titleOf(active.id)}" is no longer over a column.`),
    onDragEnd: ({ active, over }) => (over ? `Dropped "${titleOf(active.id)}" in ${nameOf(over.id)}.` : `"${titleOf(active.id)}" was put back.`),
    onDragCancel: ({ active }) => `Moving "${titleOf(active.id)}" was cancelled. It is back where it was.`
  };

  const onDragStart = ({ active }: DragStartEvent) => { setActiveId(String(active.id)); setDragItems(Object.fromEntries(columns.map(column => [column.id, column.tasks.map(task => task.id)]))); };
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !dragItems) return;
    const from = columnOf(active.id); const to = columnOf(over.id);
    if (from === undefined || to === undefined || from === to) return;
    setDragItems(current => {
      if (!current) return current;
      const target = current[to].filter(id => id !== active.id);
      const overIndex = target.indexOf(String(over.id));
      const at = overIndex >= 0 ? overIndex : target.length;
      return { ...current, [from]: current[from].filter(id => id !== active.id), [to]: [...target.slice(0, at), String(active.id), ...target.slice(at)] };
    });
  };
  const reset = () => { setDragItems(null); setActiveId(null); };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const id = String(active.id);
    const to = over ? columnOf(over.id) : undefined;
    if (!over || to === undefined || !dragItems) { reset(); return; }
    let list = dragItems[to];
    const overIndex = list.indexOf(String(over.id)); const activeIndex = list.indexOf(id);
    if (overIndex >= 0 && activeIndex >= 0 && overIndex !== activeIndex) { list = [...list]; list.splice(activeIndex, 1); list.splice(overIndex, 0, id); }
    const index = list.indexOf(id);
    const home = columns.find(column => column.tasks.some(task => task.id === id));
    reset();
    // A drop where it started changes nothing; anything else saves the new milestone and position.
    if (index >= 0 && home && !(home.id === to && home.tasks.findIndex(task => task.id === id) === index)) onMoveTask(id, to, index);
  };

  const active = activeId ? byId.get(activeId) : undefined;
  const movableMilestones = columns.filter(column => column.milestone);
  return <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={reset} accessibility={{ announcements, screenReaderInstructions: { draggable: 'To move this card, press Space. Use the arrow keys to move it within or between milestones, Space to drop it, or Escape to cancel.' } }}>
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:overflow-x-auto sm:overscroll-x-contain sm:pb-3" role="list" aria-label="Milestones">
      {columns.map(column => {
        const ids = items[column.id] ?? [];
        const milestone = column.milestone;
        const columnTasks = column.tasks;
        const done = columnTasks.filter(task => task.status === 'Done').length;
        const overdue = milestone ? isMilestoneOverdue(milestone, columnTasks, today()) : false;
        const position = milestone ? movableMilestones.findIndex(item => item.id === milestone.id) : -1;
        return <BoardColumnShell key={column.id || 'none'} id={column.id} label={columnName(column)}>
          <div className="flex items-start gap-2 px-3 pt-3 pb-2">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold [overflow-wrap:anywhere]">{columnName(column)}</h2>
              <p className={cn('flex flex-wrap items-center gap-1 text-xs', overdue ? 'font-medium text-[var(--wl-chip-hold-fg)]' : 'text-muted-foreground')}>
                {overdue && <TriangleAlert className="size-3.5" aria-hidden />}
                {milestone?.dueDate ? `${overdue ? 'Overdue · ' : 'Due '}${fmtDate(milestone.dueDate, { month: 'short', day: 'numeric', year: 'numeric' })} · ` : ''}{done}/{columnTasks.length} done
              </p>
            </div>
            {milestone && <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Milestone actions for "${milestone.name}"`}><MoreHorizontal /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => openMilestone(milestone)}><Pencil />Edit milestone</DropdownMenuItem>
                <DropdownMenuItem disabled={position <= 0} onSelect={() => onMoveMilestone(milestone.id, -1)}><ArrowLeft />Move left</DropdownMenuItem>
                <DropdownMenuItem disabled={position < 0 || position >= movableMilestones.length - 1} onSelect={() => onMoveMilestone(milestone.id, 1)}><ArrowRight />Move right</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => onRequestDeleteMilestone(milestone, columnTasks.length)}><Trash2 />Delete milestone</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>}
          </div>
          <SortableContext id={column.id} items={ids} strategy={verticalListSortingStrategy}>
            <ul className="m-0 flex min-h-16 list-none flex-col gap-2 px-3 pb-2" aria-label={`Tasks in ${columnName(column)}`}>
              {ids.map((id, index) => { const task = byId.get(id); if (!task) return null; return <SortableCard key={id} task={task} logged={taskLoggedMinutes(logs, id)} timed={timedTaskIds.has(id)}
                columns={columns} columnId={column.id} index={index} count={ids.length}
                onMoveTask={onMoveTask} onEdit={() => openTask(task)} onDelete={() => onRequestDeleteTask(task)} onSetStatus={status => onSetStatus(task.id, status)} onStart={() => onStart(task)} onLogTime={() => onLogTime(task)} />; })}
              {!ids.length && <li className="rounded-xl border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">No tasks yet. Add one, or drag a card here.</li>}
            </ul>
          </SortableContext>
          <div className="px-3 pb-3"><Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => newTask(column.id)}><Plus data-icon="inline-start" />Add task{milestone ? '' : ' without a milestone'}</Button></div>
        </BoardColumnShell>;
      })}
    </div>
    <DragOverlay dropAnimation={{ duration: 160, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>{active ? <CardBody task={active} logged={taskLoggedMinutes(logs, active.id)} timed={timedTaskIds.has(active.id)} lifted /> : null}</DragOverlay>
  </DndContext>;
}

function BoardColumnShell({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: columnDropId(id) });
  return <section ref={setNodeRef} role="listitem" aria-label={label} data-column={id || 'none'}
    className={cn('flex w-full shrink-0 flex-col rounded-3xl border bg-card transition-colors sm:w-[18.75rem]', isOver && 'border-primary bg-[var(--wl-tint-primary)]')}>{children}</section>;
}

type CardProps = {
  task: ProjectTask; logged: number; timed: boolean; columns: BoardColumn[]; columnId: string; index: number; count: number;
  onMoveTask: (id: string, milestoneId: string, index: number) => void; onEdit: () => void; onDelete: () => void;
  onSetStatus: (status: TaskStatus) => void; onStart: () => void; onLogTime: () => void;
};

function SortableCard({ task, logged, timed, columns, columnId, index, count, onMoveTask, onEdit, onDelete, onSetStatus, onStart, onLogTime }: CardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  return <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} data-task-id={task.id} className={cn(isDragging && 'opacity-40')}>
    <CardBody task={task} logged={logged} timed={timed}
      handle={<Button ref={setActivatorNodeRef} variant="ghost" size="icon-sm" className="-ml-1 shrink-0 cursor-grab touch-none text-muted-foreground active:cursor-grabbing" aria-label={`Drag "${task.title}"`} {...attributes} {...listeners}><GripVertical /></Button>}
      status={<StatusSelect value={task.status} options={TASK_STATUSES} label={`Status of "${task.title}"`} onChange={status => onSetStatus(status as TaskStatus)} />}
      actions={<>
        <Button size="sm" variant={task.status === 'Done' ? 'ghost' : 'outline'} onClick={onStart} aria-label={`Start a timer for "${task.title}"`}>{timed ? <TimerIcon data-icon="inline-start" /> : <Play data-icon="inline-start" />}{timed ? 'Timing' : 'Start'}</Button>
        <Button size="sm" variant="ghost" onClick={onLogTime} aria-label={`Log time for "${task.title}"`}><Clock data-icon="inline-start" />Log time</Button>
        <span className="flex-1" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`More actions for "${task.title}"`}><MoreHorizontal /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onEdit}><Pencil />Edit task</DropdownMenuItem>
            <DropdownMenuItem disabled={index === 0} onSelect={() => onMoveTask(task.id, columnId, index - 1)}><ArrowUp />Move up</DropdownMenuItem>
            <DropdownMenuItem disabled={index >= count - 1} onSelect={() => onMoveTask(task.id, columnId, index + 1)}><ArrowDown />Move down</DropdownMenuItem>
            {columns.length > 1 && <DropdownMenuSub>
              <DropdownMenuSubTrigger><ArrowRight />Move to milestone</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuLabel className="text-xs">Added at the end</DropdownMenuLabel>
                {columns.filter(column => column.id !== columnId).map(column => <DropdownMenuItem key={column.id || 'none'} onSelect={() => onMoveTask(task.id, column.id, column.tasks.length)}>{columnName(column)}</DropdownMenuItem>)}
              </DropdownMenuSubContent>
            </DropdownMenuSub>}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 />Delete task</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </>} />
  </li>;
}

/** The card's face, shared by the list and the drag overlay. */
function CardBody({ task, logged, timed, lifted = false, handle, status, actions }: { task: ProjectTask; logged: number; timed: boolean; lifted?: boolean; handle?: React.ReactNode; status?: React.ReactNode; actions?: React.ReactNode }) {
  const percent = task.estimateMinutes ? Math.min(100, Math.round(logged / task.estimateMinutes * 100)) : 0;
  const over = task.estimateMinutes > 0 && logged > task.estimateMinutes;
  return <article aria-label={task.title} className={cn('rounded-2xl border bg-background p-2.5', lifted && 'rotate-[1.5deg] cursor-grabbing border-primary shadow-lg', timed && !lifted && 'border-warning')}>
    <div className="flex items-start gap-1">
      {handle ?? <span className="grid size-8 shrink-0 place-items-center text-muted-foreground"><GripVertical className="size-4" /></span>}
      <div className="min-w-0 flex-1 pt-1">
        <p className={cn('text-sm font-semibold [overflow-wrap:anywhere]', task.status === 'Done' && 'text-muted-foreground line-through')}>{task.title}</p>
        <p className="truncate text-xs text-muted-foreground">{task.category}</p>
      </div>
      {status ?? <StatusChip label={task.status} />}
    </div>
    <div className="mt-2 pl-9">
      <p className={cn('text-xs', over ? 'font-medium text-[var(--wl-chip-hold-fg)]' : 'text-muted-foreground')}>
        {task.estimateMinutes ? <>{formatMinutes(logged)} of {formatMinutes(task.estimateMinutes)}{over ? ' · over estimate' : ''}</> : <>{formatMinutes(logged)} logged</>}
        {timed && <span className="ml-1.5 font-medium text-warning">· timer running</span>}
      </p>
      {task.estimateMinutes > 0 && <Progress value={percent} aria-label={`${percent}% of the estimate used`} className="mt-1 h-1.5" indicatorClassName={over ? 'bg-[var(--wl-chip-hold-fg)]' : 'bg-primary'} />}
      {task.notes && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground [overflow-wrap:anywhere]">{task.notes}</p>}
    </div>
    {actions && <div className="mt-2 flex items-center gap-1 pl-8">{actions}</div>}
  </article>;
}

function MilestoneDialog({ milestone, onClose, onSave }: { milestone?: Milestone; onClose: () => void; onSave: (change: Pick<Milestone, 'name' | 'dueDate'>) => void }) {
  const [name, setName] = useState(milestone?.name ?? '');
  const [dueDate, setDueDate] = useState(milestone?.dueDate ?? '');
  const [touched, setTouched] = useState(false);
  const submit = (event: FormEvent) => { event.preventDefault(); setTouched(true); if (name.trim()) onSave({ name: name.trim(), dueDate }); };
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle className="text-[1.05rem]">{milestone ? 'Edit milestone' : 'Add a milestone'}</DialogTitle><DialogDescription>A milestone is a stage of the project. It becomes a column on the board.</DialogDescription></DialogHeader>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <TextField label="Milestone name" required autoFocus value={name} onChange={event => setName(event.target.value)} maxLength={120} error={touched && !name.trim() ? 'Name the milestone.' : undefined} placeholder="e.g. Phase 1 — Discovery" />
        <IsoDatePicker label="Due date" value={dueDate} onChange={setDueDate} clearable fullWidth />
        <DialogFooter><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit">{milestone ? 'Save' : 'Add milestone'}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

function TaskCardDialog({ task, projectId, milestoneId, milestones, categories, onClose, onSave }: { task?: ProjectTask; projectId: string; milestoneId: string; milestones: Milestone[]; categories: string[]; onClose: () => void; onSave: (input: TaskInput) => void }) {
  const [draft, setDraft] = useState({ title: task?.title ?? '', milestoneId: task?.milestoneId ?? milestoneId, category: task?.category && categories.includes(task.category) ? task.category : categories[0] ?? '', status: task?.status ?? 'To do' as TaskStatus, notes: task?.notes ?? '' });
  const [estimate, setEstimate] = useState<DurationDraft>(task?.estimateMinutes ? draftFromMinutes(task.estimateMinutes) : { hours: '', minutes: '0' });
  const [touched, setTouched] = useState(false);
  const minutes = draftToMinutes(estimate);
  const errors = { title: draft.title.trim() ? undefined : 'Describe the task.', category: categories.includes(draft.category) ? undefined : 'Choose a category.', estimate: minutes === null || minutes > ESTIMATE_MAX_MINUTES ? `Enter whole hours and minutes, up to ${formatMinutes(ESTIMATE_MAX_MINUTES)}.` : undefined };
  const set = (change: Partial<typeof draft>) => setDraft(current => ({ ...current, ...change }));
  const submit = (event: FormEvent) => {
    event.preventDefault(); setTouched(true);
    if (errors.title || errors.category || errors.estimate) return;
    onSave({ projectId, milestoneId: milestones.some(item => item.id === draft.milestoneId) ? draft.milestoneId : NO_MILESTONE, title: draft.title.trim(), category: draft.category, estimateMinutes: minutes ?? 0, status: draft.status, notes: draft.notes.trim() });
  };
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="sm:max-w-xl">
      <DialogHeader><DialogTitle className="text-[1.05rem]">{task ? 'Edit task' : 'New task'}</DialogTitle><DialogDescription>Plan it now; it reaches your daily log only when you start it or log time for it.</DialogDescription></DialogHeader>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <TextField label="Task" required autoFocus value={draft.title} onChange={event => set({ title: event.target.value })} maxLength={300} error={touched ? errors.title : undefined} placeholder="What needs doing?" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label="Milestone" value={draft.milestoneId} onValueChange={value => set({ milestoneId: value })} noneLabel="No milestone" placeholder="No milestone" options={milestones.map(item => ({ value: item.id, label: item.name }))} />
          <SelectField label="Task category" required value={draft.category} onValueChange={value => set({ category: value })} error={touched ? errors.category : undefined} options={categories.map(item => ({ value: item, label: item }))} />
          <DurationInput label="Estimate" value={estimate} onChange={setEstimate} maxHours={Math.floor(ESTIMATE_MAX_MINUTES / 60)} error={touched ? errors.estimate : undefined} hint="Optional. The card compares logged time with it." />
          <SelectField label="Status" value={draft.status} onValueChange={value => set({ status: value as TaskStatus })} options={TASK_STATUSES.map(item => ({ value: item, label: item }))} />
        </div>
        <TextField multiline label="Notes" value={draft.notes} onChange={event => set({ notes: event.target.value })} maxLength={2000} rows={2} />
        <DialogFooter><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit">{task ? 'Save' : 'Add task'}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

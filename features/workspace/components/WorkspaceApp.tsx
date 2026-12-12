'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowRight, CalendarCheck, CalendarDays, ChartColumn, ChevronLeft, ChevronRight, CircleCheck, Download, CircleHelp, ClipboardList, CloudDownload, CloudUpload, Loader2,
  Filter, FolderOpen, Info, LayoutGrid, ListChecks, type LucideIcon, Menu, Moon, Pencil, Play, Plus, Printer, Search, Settings, Sun, Trash2, TrendingUp, TriangleAlert
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useColorMode } from '@/components/providers/color-mode';
import { SIDEBAR_STORAGE_KEY } from '@/components/providers/preferences';
import { useMediaQuery } from '@/hooks/use-media-query';
import { cn } from '@/lib/utils';
import { isDesktopApp, saveFile, softLink } from '../lib/desktop';
import { DesktopUpdates } from './DesktopUpdates';
import { InterfaceScalePanel } from './InterfaceScalePanel';
import { IsoDatePicker } from './IsoDatePicker';
import { SECTIONS, TITLES, dailyAttentionHref, hrefFor, parsePath, projectHref, rangeHref, type Page, type PeriodPage, type ReportPage } from '../routes';
import { ActionPlanView } from './ActionPlanView';
import { PeriodStepper } from './PeriodStepper';
import { findOrphanPlanProjects, nextPeriod, planToActions, planToPriorities, previousPeriod } from '../lib/plans';
import { MissingProjectsDialog } from './MissingProjectsDialog';
import { PlanReportPanel } from './PlanReportPanel';
import { ReportDataModal } from './ReportDataModal';
import { DateRangeInput } from './DateRangeInput';
import { StatusChip } from './StatusChip';
import { FilterValue, WorkFilterContext, useFacetOptions, useWorkFilterBar, useWorkFilters, type ExtraFilter } from './WorkFilters';
import { OnboardingTour } from './OnboardingTour';
import { ProjectModal, TaskModal } from './EntryDialogs';
import { ProjectBoardView } from './ProjectBoardView';
import { ArrangeableSections, type Section } from './ArrangeableSections';
import { RecycleBinView } from './RecycleBinView';
import { CLOSED_DELETE, ConfirmDeleteDialog, type DeleteRequest } from './ConfirmDeleteDialog';
import { countsTowardHours, loggedHours, sumHours, sumMinutes } from '../lib/hours';
import { durationWords, formatHours, formatMinutes, toMinutes } from '../lib/duration';
import { nextProjectCode } from '../lib/projectCode';
import { isOnboardingComplete, markOnboardingComplete, resetOnboarding } from '../lib/onboarding';
import { StatusSelect } from './StatusSelect';
import { TextField } from './fields';
import { SortableTable, type SortableColumn } from './SortableTable';
import { PeriodSummaryTable, ProjectHoursTable } from './ReportTables';
import { StandupAttendance } from './StandupAttendance';
import { facetsFor, filterWorkspace, logFacetValue, projectFacetValue, workFilterOptions, type WorkFacet, type WorkFilters } from '../lib/workFilters';
import { ChartPanel, EmptyState, PageHeading, Panel, TokenChip, rem } from './ui';
import { TimerControls } from './TimerControls';
import { useTimers } from '../hooks/useTimers';
import { useAppUpdate } from '../hooks/useAppUpdate';
import { MIN_LOGGABLE_MS, elapsed, isRunning, timerToLog, type Timer, type TimerInput } from '../lib/timers';
import { CountLines, HoursColumns, RankedBars, ShareDonut, StackedColumns, type StackSeries } from './ReportCharts';
import { OTHER_COLOR, colorAt, foldSlices, type Slice } from '../lib/chartData';
import { EMPTY_RANGE, formatRange, inRange, rangeBuckets, rangePresets, reportMonthRange, sameRange, type DateRange } from '../lib/dateRange';
import { type Milestone, type ProjectTask, type MonthlyReport, type PlanItem, type Project, type ProjectType, type PersonalAttendance, type ReportProfile, type WeeklyReport, type WorkLog, type Workspace } from '../model';
import { useWorkspace } from '../hooks/useWorkspace';
import { addDays, fmtDate, longMonth, monday, monthMondays, reportMonth, reportYear, today } from '../lib/date';
import { MAX_IMPORT_BYTES, parseJsonBackup, toCsv } from '../lib/export';
import { importCsvEntries } from '../lib/csvImport';
import { emptyMonthlyReport, emptyWeeklyReport, getPersonalAttendance } from '../lib/reports';
import { downloadMonthlyTemplateReport, downloadWeeklyTemplateReport } from '../lib/template-export';

// `date` pre-fills a new entry (the day being viewed in the daily log).
// `status` opens an existing entry with that status already chosen (a change attempted from the table).
// `prefill` starts a new entry from a project-board card ("Log time").
type Modal = { kind: 'task' | 'project'; id?: string; date?: string; status?: string; prefill?: Partial<Pick<WorkLog, 'projectId' | 'task' | 'category' | 'status' | 'taskId'>> } | null;
type ReportModal = { kind: 'weekly' | 'monthly' } | null;
// Kept after closing so the dialog's text doesn't blank out during its exit transition.
type Confirm = { open: boolean; title: string; body: string; confirmLabel: string; onConfirm: () => void };
const NAV = [{ id: 'overview', label: 'Overview', icon: LayoutGrid }, { id: 'daily', label: 'Daily log', icon: ClipboardList }, { id: 'week-plan', label: 'Action plans', icon: ListChecks, also: ['month-plan'] }, { id: 'weekly', label: 'Reports', icon: ChartColumn, also: ['monthly', 'yearly', 'range'] }] as const;
const MANAGE = [{ id: 'projects', label: 'Projects', icon: FolderOpen, also: ['project'] }, { id: 'trash', label: 'Recycle Bin', icon: Trash2 }, { id: 'settings', label: 'Settings & data', icon: Settings }, { id: 'guide', label: 'How it works', icon: CircleHelp }] as const;

// Hours always go through lib/hours: Not started work is recorded but never counted.
const totalHours = (logs: WorkLog[]) => sumHours(logs);
const countOutputs = (logs: WorkLog[]) => logs.filter(log => log.output.trim()).length;
const countDays = (logs: WorkLog[]) => new Set(logs.filter(countsTowardHours).map(log => log.date)).size;
const totalFor = (logs: WorkLog[], predicate: (log: WorkLog) => boolean) => totalHours(logs.filter(predicate));
function groupHours(logs: WorkLog[], key: (log: WorkLog) => string) {
  const grouped = new Map<string, number>();
  for (const log of logs) {
    const value = key(log);
    grouped.set(value, (grouped.get(value) ?? 0) + loggedHours(log));
  }
  return [...grouped.entries()].filter(([, hours]) => hours > 0).sort((a, b) => b[1] - a[1]);
}
// Work that isn't finished: shown in amber with a warning icon wherever it's listed, so it's never colour alone.
const needsAttention = (log: WorkLog) => log.status === 'In progress' || log.status === 'On hold';
const ATTENTION_ROW = 'bg-[var(--wl-chip-hold-bg)] hover:bg-[var(--wl-chip-hold-bg)]';
const sortedLogs = (logs: WorkLog[]) => [...logs].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
const typeColor = (type: string) => `var(--wl-type-${type === 'Internal' ? 'internal' : type === 'External' ? 'external' : 'admin'})`;
const PROJECT_TYPE_KEYS = ['Internal', 'External', 'Admin'] as const;
const typeLabel = (type: string) => (type === 'Admin' ? 'Admin & other' : type);
const typeSlices = (logs: WorkLog[], projectType: (id: string) => string): Slice[] => PROJECT_TYPE_KEYS.map(type => ({ id: type, label: typeLabel(type), value: totalFor(logs, log => projectType(log.projectId) === type), color: typeColor(type) })).filter(slice => slice.value > 0);
// Projects and categories take their colour from their position in the workspace list, so it never follows rank.
const projectSlices = (logs: WorkLog[], projects: Project[]) => foldSlices(projects.map((project, index) => ({ id: project.id, label: project.name, value: totalFor(logs, log => log.projectId === project.id), color: colorAt(index) })));
const typeSeries = (groups: WorkLog[][], projectType: (id: string) => string): StackSeries[] => PROJECT_TYPE_KEYS.map(type => ({ label: typeLabel(type), color: typeColor(type), filterValue: type, data: groups.map(group => totalFor(group, log => projectType(log.projectId) === type)) }));
/** One stacked series per leading project in `logs` (up to five), the rest folded into "Other projects". */
function projectSeries(groups: WorkLog[][], logs: WorkLog[], projects: Project[]): StackSeries[] {
  const lead = projectSlices(logs, projects).filter(slice => !slice.aggregate);
  const leadIds = new Set(lead.map(slice => slice.id));
  const series = lead.map(slice => ({ label: slice.label, color: slice.color, filterValue: slice.id, data: groups.map(group => totalFor(group, log => log.projectId === slice.id)) }));
  const other = groups.map(group => totalFor(group, log => !leadIds.has(log.projectId)));
  return other.some(value => value > 0) ? [...series, { label: 'Other projects', color: OTHER_COLOR, data: other }] : series;
}

function StatCard({ title, value, foot, icon: Icon }: { title: string; value: string | number; foot: string; icon: LucideIcon }) {
  return <Card className="h-full gap-0 rounded-lg border py-0 shadow-sm ring-0"><CardContent className="p-3">
    <div className="flex items-center justify-between"><p className="text-sm font-medium text-muted-foreground">{title}</p><Avatar className="hidden size-[2.125rem] sm:flex"><AvatarFallback className="bg-[var(--wl-tint-success)] text-success"><Icon className="size-[1.1875rem]" /></AvatarFallback></Avatar></div>
    <p className="mt-1 text-[1.5rem] leading-tight font-semibold sm:text-[1.75rem]">{value}</p>
    <p className="text-xs text-muted-foreground">{foot}</p>
  </CardContent></Card>;
}

/** The four headline numbers, each its own widget (3 of 12 columns by default), so each can be moved and resized. */
const statSections = (stats: [string, string | number, string, LucideIcon][]): Section[] => stats.map(([title, value, foot, icon], index) => ({ id: `stat-${index}`, label: title, w: 3, node: <StatCard title={title} value={value} foot={foot} icon={icon} /> }));
function metricSections(logs: WorkLog[]): Section[] {
  const days = countDays(logs);
  return statSections([['Total hours', formatHours(totalHours(logs)), 'For this reporting period', TrendingUp], ['Tasks logged', logs.length, 'Daily work entries', ClipboardList], ['Outputs delivered', countOutputs(logs), 'Entries with a deliverable', CircleCheck], ['Days worked', days, `${formatMinutes(days ? Math.round(sumMinutes(logs) / days) : 0)} average per day`, CalendarDays]]);
}

type LogTableProps = {
  logs: WorkLog[];
  projectName: (id: string) => string;
  actions?: boolean;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  statuses?: readonly string[];
  onStatusChange?: (id: string, status: string) => void;
  onStartTimer?: (log: WorkLog) => void;
};

function LogTable({ logs, projectName, actions = true, onEdit, onDelete, statuses, onStatusChange, onStartTimer }: LogTableProps) {
  const columns: SortableColumn<WorkLog>[] = [
    { key: 'date', label: 'Date', value: log => log.date, cellClassName: 'whitespace-nowrap', render: log => <>
      <div className="flex items-center gap-1">
        {needsAttention(log) && <TriangleAlert aria-label="Needs attention" role="img" className="size-[0.9375rem] text-[var(--wl-chip-hold-fg)]" />}
        <span className="text-xs font-medium">{fmtDate(log.date, { weekday: 'short' })}</span>
      </div>
      <span className="block text-xs text-muted-foreground">{fmtDate(log.date)}</span>
    </> },
    { key: 'task', label: 'Task description', value: log => log.task, cellClassName: 'min-w-40', render: log => <>
      <p className="text-sm font-semibold">{log.task}</p>
      {log.notes && <div className="mt-1 flex items-center gap-1">
        <Info className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="truncate text-xs text-muted-foreground">{log.notes}</span>
      </div>}
    </> },
    { key: 'project', label: 'Project', value: log => projectName(log.projectId), cellClassName: 'min-w-30 max-w-[11.875rem]', render: log =>
      <FilterValue facet="project" value={log.projectId}><span className="text-sm font-medium">{projectName(log.projectId)}</span></FilterValue> },
    { key: 'category', label: 'Category', value: log => log.category, cellClassName: 'min-w-30 max-w-[11.875rem]', render: log =>
      <FilterValue facet="category" value={log.category}><span className="text-xs">{log.category}</span></FilterValue> },
    { key: 'hours', label: 'Hours', value: log => log.hours, render: log => countsTowardHours(log) ? <span className="font-semibold">{formatHours(log.hours)}</span> : <><span className="font-semibold text-muted-foreground">{formatHours(log.hours)}</span><span className="block text-xs text-muted-foreground">Not counted</span></> },
    { key: 'status', label: 'Status', value: log => log.status, render: log =>
      statuses && onStatusChange ? <div className="flex items-center gap-1">
        <StatusSelect value={log.status} options={statuses.includes(log.status) ? statuses : [log.status, ...statuses]} label={`Status of "${log.task}"`} onChange={status => onStatusChange(log.id, status)} />
        <span className="no-print"><FilterValue facet="status" value={log.status}><Filter className="mx-1 size-[1.125rem]" /></FilterValue></span>
      </div> : <FilterValue facet="status" value={log.status}><StatusChip label={log.status} /></FilterValue> },
    { key: 'output', label: 'Output', value: log => log.output, cellClassName: 'max-w-[11.25rem]', render: log =>
      <span className="text-xs">{log.output || '—'}</span> },
  ];
  if (actions) columns.push({
    key: 'actions', label: 'Actions', align: 'right', cellClassName: 'no-print', render: log =>
      <div className="flex justify-end gap-1">
        {onStartTimer && <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Start a timer for "${log.task}"`} onClick={() => onStartTimer(log)}><Play /></Button></TooltipTrigger><TooltipContent>Start a timer for this task</TooltipContent></Tooltip>}
        <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Edit "${log.task}"`} onClick={() => onEdit?.(log.id)}><Pencil /></Button></TooltipTrigger><TooltipContent>Edit</TooltipContent></Tooltip>
        <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Delete "${log.task}"`} onClick={() => onDelete?.(log.id)}><Trash2 /></Button></TooltipTrigger><TooltipContent>Delete</TooltipContent></Tooltip>
      </div>
  });
  if (!logs.length) return <EmptyState title="No matching entries" description="Add a daily task or adjust your filters to see activity." />;
  return <SortableTable label="Work entries" rows={logs} columns={columns} rowKey={log => log.id}
    initialSort={{ key: 'date', direction: 'desc' }} rowClassName={log => needsAttention(log) ? ATTENTION_ROW : undefined} />;
}

function ProjectBars({ logs, projects }: { logs: WorkLog[]; projects: Project[] }) {
  const rows = projects.map(project => [project, totalFor(logs, log => log.projectId === project.id)] as [Project, number]).filter(([, hours]) => hours > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!rows.length) return <EmptyState title="No project hours yet" description="Your project breakdown appears as you log work." icon={FolderOpen} />;
  const total = totalHours(logs);
  return <div className="flex flex-col gap-(--wl-gap)">
    {rows.map(([project, hours]) => <div key={project.id}>
      <div className="mb-1.5 flex justify-between gap-4">
        <FilterValue facet="project" value={project.id}><span className="text-sm font-medium">{project.name}</span></FilterValue>
        <p className="text-sm font-semibold whitespace-nowrap">{formatHours(hours)} <span className="text-xs font-normal text-muted-foreground">({total ? Math.round(hours / total * 100) : 0}%)</span></p>
      </div>
      <Progress value={total ? hours / total * 100 : 0} aria-label={`${project.name}: ${durationWords(toMinutes(hours))}`} className="h-2 bg-background" indicatorClassName="bg-[var(--wl-bar-project)]" />
    </div>)}
    <Separator />
    <p className="text-xs text-muted-foreground">{formatHours(total)} in total across {rows.length} active project{rows.length !== 1 ? 's' : ''}</p>
  </div>;
}

// Shown until the saved workspace is read from this browser. The server can't know it, so it renders shapes, not
// sample data that would then visibly swap (and briefly show someone else's tasks).
function LoadingView() {
  const block = (height: number) => <Skeleton className="rounded-3xl" style={{ height: rem(height) }} />;
  return <div role="status" aria-label="Loading your workspace">
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div className="flex-1"><Skeleton className="mb-2 h-9 max-w-[26.25rem]" /><Skeleton className="h-5 max-w-[32.5rem]" /></div><Skeleton className="h-8 w-[7.5rem] rounded-full" /></div>
    <div className="mb-(--wl-gap) grid grid-cols-1 gap-(--wl-gap) lg:grid-cols-12">
      <div className="lg:order-2 lg:col-span-5">{block(180)}</div>
      <div className="grid grid-cols-2 gap-(--wl-gap) lg:order-1 lg:col-span-7">{[0, 1, 2, 3].map(index => <div key={index}>{block(128)}</div>)}</div>
    </div>
    <div className="mb-(--wl-gap) grid grid-cols-1 gap-(--wl-gap) lg:grid-cols-12"><div className="lg:col-span-7">{block(360)}</div><div className="lg:col-span-5">{block(360)}</div></div>
    {block(300)}
  </div>;
}

// What still needs action leads the overview, beside the period's numbers, so it's seen without scrolling.
function AttentionPanel({ pending, projectName }: { pending: WorkLog[]; projectName: (id: string) => string }) {
  if (!pending.length) return <Panel className="h-full"><div className="flex h-full items-center gap-3 p-(--wl-pad)"><Avatar className="size-[2.375rem]"><AvatarFallback className="bg-[var(--wl-chip-done-bg)] text-[var(--wl-chip-done-fg)]"><CircleCheck className="size-[1.3125rem]" /></AvatarFallback></Avatar><div><p className="text-base font-semibold">All clear</p><p className="text-sm text-muted-foreground">Nothing in progress or on hold in this period.</p></div></div></Panel>;
  return <section aria-labelledby="attention-title" className="flex h-full flex-col overflow-hidden rounded-3xl border border-[var(--wl-chip-hold-fg)] bg-[var(--wl-chip-hold-bg)]">
    <div className="flex items-center gap-2.5 px-(--wl-pad) pt-4 pb-2.5"><TriangleAlert className="text-[var(--wl-chip-hold-fg)]" aria-hidden /><h2 id="attention-title" className="flex-1 text-[1.05rem] font-medium">Needs your attention</h2><span className="rounded-full bg-[var(--wl-chip-hold-fg)] px-2 text-xs font-semibold text-card">{pending.length}</span></div>
    <p className="-mt-1.5 mb-2 px-(--wl-pad) text-xs text-muted-foreground">In progress or on hold in this period</p>
    <ul className="m-0 flex max-h-[10rem] min-h-0 flex-1 list-none flex-col gap-1.5 overflow-y-auto overscroll-y-contain px-3 pb-3">{pending.map(log => <li key={log.id} className="flex items-center gap-3 rounded-2xl bg-card px-2.5 py-2">
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{log.task}</p><p className="truncate text-xs text-muted-foreground"><FilterValue facet="project" value={log.projectId}>{projectName(log.projectId)}</FilterValue> · {fmtDate(log.date, { month: 'short', day: 'numeric' })}</p></div>
      <StatusChip label={log.status} /><span className="min-w-9 text-right text-sm font-semibold whitespace-nowrap">{formatHours(log.hours)}</span>
    </li>)}</ul>
    <div className="px-3 pb-2.5"><Button size="sm" variant="ghost" asChild><Link href={dailyAttentionHref()}>Update in daily log<ArrowRight data-icon="inline-end" /></Link></Button></div>
  </section>;
}

/** Logs grouped into the range's chart buckets (days, weeks or months; see lib/dateRange.ts). */
const bucketLogs = (logs: WorkLog[], range: DateRange) => rangeBuckets(range, logs.map(log => log.date), today()).map(bucket => ({ ...bucket, logs: logs.filter(log => log.date >= bucket.from && log.date <= bucket.to) }));

function OverviewView({ workspace, source, range, setRange, defaultRange, defaultLabel, projectName, projectType, go }: { workspace: ReturnType<typeof useWorkspace>['workspace']; source: Workspace; range: DateRange; setRange: (range: DateRange) => void; defaultRange: DateRange; defaultLabel: string; projectName: (id: string) => string; projectType: (id: string) => string; go: (page: Page) => void }) {
  const isDefault = sameRange(range, defaultRange);
  const available = useFacetOptions(source.logs.filter(log => inRange(log.date, range)), logFacetValue(projectType));
  const filterBar = useWorkFilterBar({ available, extra: isDefault ? [] : [{ label: `Period: ${formatRange(range) || 'All time'}`, onClear: () => setRange(defaultRange) }], children:
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <DateRangeInput label="Period" value={range} onChange={setRange} defaultValue={defaultRange} displayText={isDefault ? defaultLabel : undefined} width={300} />
      <p className="pb-2.5 text-xs text-muted-foreground">{isDefault ? 'The reporting month: whole weeks that start in this month, as in the Monthly report.' : 'Exact dates. Reports group whole weeks by their Monday, so totals can differ.'}</p>
    </div> });
  const logs = workspace.logs.filter(log => inRange(log.date, range));
  const pending = sortedLogs(logs.filter(needsAttention));
  const recent = sortedLogs(logs).slice(0, 5);
  const buckets = bucketLogs(logs, range);
  const days = countDays(logs);
  const periodText = isDefault ? defaultLabel : formatRange(range) || 'All time';
  const stats: [string, string | number, string, LucideIcon][] = [['Total hours', formatHours(totalHours(logs)), `Logged in ${isDefault ? 'this reporting month' : 'the selected period'}`, TrendingUp], ['Tasks logged', logs.length, 'In the selected period', ClipboardList], ['Outputs delivered', countOutputs(logs), 'Entries with a deliverable', CircleCheck], ['Days worked', days, `${formatMinutes(days ? Math.round(sumMinutes(logs) / days) : 0)} average per day`, CalendarDays]];
  // Attention comes first in the DOM (first on phones, first for screen readers) and sits right of the stats on wide screens.
  return <><PageHeading title="A clearer view of your work." subtitle="Track what you did, where your time went, and what you delivered." action={<div className="flex flex-wrap items-center gap-2"><Badge variant="outline" className="h-8 max-w-full truncate border-success px-3.5 text-[0.8125rem] text-success">{periodText}</Badge>{filterBar.toggle}</div>} />
    {filterBar.panel}
    <ArrangeableSections page="overview" sections={[
      ...statSections(stats),
      { id: 'attention', label: 'Needs your attention', w: 5, node: <AttentionPanel pending={pending} projectName={projectName} /> },
      { id: 'hours-over-time', label: 'Hours over time', w: 7, node: <ChartPanel title="Hours over time" caption={isDefault ? 'Each week belongs to the month of its Monday' : 'Split by project type'} action={<Button size="sm" variant="ghost" onClick={() => go(isDefault ? 'monthly' : 'range')} className="shrink-0">{isDefault ? 'Monthly report' : 'Custom report'}<ArrowRight data-icon="inline-end" /></Button>}><StackedColumns filter="type" buckets={buckets.map((bucket, index) => isDefault ? `Week ${index + 1}` : bucket.label)} series={typeSeries(buckets.map(bucket => bucket.logs), projectType)} height={230} /></ChartPanel> },
      { id: 'time-by-project', label: 'Time by project', w: 5, node: <ChartPanel title="Time by project" caption="Your project effort, ranked by hours" action={<Button size="sm" variant="ghost" onClick={() => go('projects')} className="shrink-0">All projects<ArrowRight data-icon="inline-end" /></Button>}><ProjectBars logs={logs} projects={workspace.projects} /></ChartPanel> },
      { id: 'recent', label: 'Recent activity', w: 7, node: <Panel><div className="flex items-center justify-between p-(--wl-pad) pb-3"><div><h2 className="text-[1.05rem] font-medium">Recent activity</h2><p className="text-xs text-muted-foreground">Latest tasks in this period</p></div><Button size="sm" variant="ghost" onClick={() => go('daily')}>Open log<ArrowRight data-icon="inline-end" /></Button></div><LogTable logs={recent} projectName={projectName} actions={false} /></Panel> }
    ]} /></>;
}

// Shows one day at a time (‹ › to step back through earlier days). A date range or "needs attention" widens the view.
function DailyView({ workspace, source, day, setDay, attentionOnly, setAttentionOnly, onNewEntry, projectName, projectType, onEdit, onDelete, onStatusChange, onStartTimer }: { workspace: ReturnType<typeof useWorkspace>['workspace']; source: Workspace; day: string; setDay: (value: string) => void; attentionOnly: boolean; setAttentionOnly: (value: boolean) => void; onNewEntry: (date: string) => void; projectName: (id: string) => string; projectType: (id: string) => string; onEdit: (id: string) => void; onDelete: (id: string) => void; onStatusChange: (id: string, status: string) => void; onStartTimer: (log: WorkLog) => void }) {
  const [search, setSearch] = useState(''); const hasWorkFilters = Object.values(useWorkFilters()?.filters ?? {}).some(Boolean); // null: one day at a time. A range (All time included) lists every matching entry instead.
  const [range, setRange] = useState<DateRange | null>(null);
  const searchId = useId();
  const attentionCount = workspace.logs.filter(needsAttention).length; const dayMode = range === null && !attentionOnly; const isToday = day === today();
  // What the view shows before the work filters: the day (or range), "needs attention" and the search.
  const inView = (log: WorkLog) => (!dayMode || log.date === day) && (!attentionOnly || needsAttention(log)) && (range === null || inRange(log.date, range)) && (!search || [log.task, log.output, log.notes, log.category, projectName(log.projectId)].join(' ').toLowerCase().includes(search.toLowerCase()));
  const filtered = sortedLogs(workspace.logs).filter(inView);
  const available = useFacetOptions(source.logs.filter(inView), logFacetValue(projectType));
  const filterBar = useWorkFilterBar({ available, extra: [...(range ? [{ label: `Dates: ${formatRange(range) || 'All time'}`, onClear: () => setRange(null) }] : []), ...(attentionOnly ? [{ label: 'Needs attention', onClear: () => setAttentionOnly(false) }] : [])] satisfies ExtraFilter[], children: <>
      <div className="flex flex-wrap items-end gap-2">
        <DateRangeInput value={range ?? EMPTY_RANGE} onChange={setRange} displayText={range ? undefined : 'One day (use the arrows)'} resettable={range !== null} onReset={() => setRange(null)} />
        <Button variant="ghost" disabled={!search && range === null && !attentionOnly}
          onClick={() => { setSearch(''); setRange(null); setAttentionOnly(false); }} className="h-10 whitespace-nowrap">Reset log view</Button>
      </div>
  </> });
  return <><PageHeading title="Daily work log" subtitle="One entry per task. Your date, day, week and project type are handled automatically." action={<div className="flex flex-wrap items-center justify-end gap-2">
    <InputGroup className="h-10 w-56 sm:w-72"><InputGroupAddon><Search aria-hidden /></InputGroupAddon><InputGroupInput id={searchId} aria-label="Search entries" placeholder="Search tasks, notes, deliverables…" value={search} onChange={event => setSearch(event.target.value)} /></InputGroup>{filterBar.toggle}</div>} />
    {filterBar.panel}
    {attentionCount > 0 && <Alert variant="warning" role="status" className="mb-(--wl-gap)"><TriangleAlert />
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-foreground"><b>{attentionCount} task{attentionCount === 1 ? ' needs' : 's need'} your attention</b> <span className="text-muted-foreground">· in progress or on hold, highlighted in amber</span></p>{!attentionOnly && <Button className="no-print shrink-0" size="sm" variant="outline" onClick={() => setAttentionOnly(true)}>Show them all</Button>}</div>
    </Alert>}
    <Panel>
      <div className="flex flex-col items-start justify-between gap-2 p-(--wl-pad) pb-3 sm:flex-row sm:items-center">
        {dayMode ? <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4"><PeriodStepper unit="day" className="-ml-3" onPrevious={() => setDay(addDays(day, -1))} onNext={() => setDay(addDays(day, 1))} nextDisabled={day >= today()} onCurrent={isToday ? undefined : () => setDay(today())} currentLabel="Today"><IsoDatePicker label="Day" value={day} onChange={setDay} width={180} /></PeriodStepper><div><h2 className="text-[1.05rem] font-medium">{isToday ? 'Today' : day === addDays(today(), -1) ? 'Yesterday' : fmtDate(day, { weekday: 'long' })}</h2><p className="text-xs text-muted-foreground">{fmtDate(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} · {filtered.length} task{filtered.length === 1 ? '' : 's'}</p></div></div>
          : <div className="flex items-center gap-3"><div><h2 className="text-[1.05rem] font-medium">{attentionOnly ? 'Needs your attention' : 'Entries in range'}</h2><p className="text-xs text-muted-foreground">{filtered.length} task{filtered.length === 1 ? '' : 's'} matching your filters</p></div><Button size="sm" variant="ghost" onClick={() => { setRange(null); setAttentionOnly(false); }}>Back to day view</Button></div>}
        <p className="text-sm text-muted-foreground"><span className="font-medium">{formatHours(totalHours(filtered))}</span> logged · {countOutputs(filtered)} outputs</p>
      </div>
      {dayMode && !filtered.length ? <EmptyState className="border-t" icon={CalendarCheck} title={search || hasWorkFilters ? 'No matching entries on this day' : `Nothing logged ${isToday ? 'today' : 'on this day'} yet`} description="Use the arrows to look at earlier days, or log work for this one." action={<Button variant="outline" onClick={() => onNewEntry(day)}><Plus data-icon="inline-start" />Log work for {isToday ? 'today' : fmtDate(day, { month: 'short', day: 'numeric' })}</Button>} />
        : attentionOnly && !attentionCount ? <EmptyState className="border-t" icon={CircleCheck} title="No tasks need your attention" description={hasWorkFilters ? 'No in-progress or on-hold tasks match your work filters.' : 'You have no tasks in progress or on hold.'} />
        : <LogTable logs={filtered} projectName={projectName} onEdit={onEdit} onDelete={onDelete} statuses={workspace.statuses} onStatusChange={onStatusChange} onStartTimer={onStartTimer} />}
    </Panel></>;
}

function ReportControls({ page, period, setPeriod, go, actions, picker, printLabel }: { page: ReportPage; period: string | number; setPeriod: (value: string) => void; go: (page: Page) => void; actions?: React.ReactNode; picker?: React.ReactNode; printLabel?: string }) {
  return <><p className="print-only mb-4 text-[1.05rem] font-medium">{printLabel ?? (page === 'weekly' ? `Week of ${fmtDate(String(period), { month: 'long', day: 'numeric', year: 'numeric' })}` : page === 'monthly' ? longMonth(String(period)) : String(period))}</p>
    <div className="no-print mb-(--wl-gap) flex flex-wrap items-end justify-between gap-3">
      <Tabs value={page} onValueChange={value => go(value as Page)} className="shrink-0"><TabsList className="h-10"><TabsTrigger value="weekly" className="px-4 sm:px-(--wl-pad)">Weekly</TabsTrigger><TabsTrigger value="monthly" className="px-4 sm:px-(--wl-pad)">Monthly</TabsTrigger><TabsTrigger value="yearly" className="px-4 sm:px-(--wl-pad)">Yearly</TabsTrigger><TabsTrigger value="range" className="px-4 sm:px-(--wl-pad)">Custom</TabsTrigger></TabsList></Tabs>
      <div className="flex flex-wrap items-end gap-2">{picker ?? (page === 'weekly' ? <IsoDatePicker label="Week of" value={String(period)} onChange={setPeriod} weekNumbers width={180} /> : page === 'monthly' ? <IsoDatePicker granularity="month" label="Month" value={String(period)} onChange={setPeriod} width={180} /> : <IsoDatePicker granularity="year" label="Year" value={String(period)} onChange={setPeriod} width={130} />)}{actions}<Button variant="outline" className="h-10" onClick={() => window.print()}><Printer data-icon="inline-start" />Print</Button></div>
    </div></>;
}

type ReportViewProps = {
  workspace: Workspace;
  /** The whole workspace before the page's filters, for counting filter choices. */
  source: Workspace;
  allProjects: Project[];
  projectType: (id: string) => string;
  go: (page: Page) => void;
};

function WeeklyView({ workspace, source, allProjects, week, setWeek, projectName, projectType, go, reportActions, onSaveAttendance }: ReportViewProps & {
  week: string;
  setWeek: (value: string) => void;
  projectName: (id: string) => string;
  reportActions: React.ReactNode;
  onSaveAttendance: (attendance: PersonalAttendance | null) => void;
}) {
  const start = monday(week);
  const logs = workspace.logs.filter(log => monday(log.date) === start);
  const available = useFacetOptions(source.logs.filter(log => monday(log.date) === start), logFacetValue(projectType));
  const filterBar = useWorkFilterBar({ available });
  const dateLabel = (date: string) => fmtDate(date, { month: 'short', day: 'numeric' });
  const byDay = Array.from({ length: 7 }, (_, index): [string, number] => {
    const date = addDays(start, index);
    return [fmtDate(date, { weekday: 'short' }), totalFor(logs, log => log.date === date)];
  });
  return <>
    <PageHeading title="Weekly performance" subtitle={`${dateLabel(start)} – ${fmtDate(addDays(start, 6), { month: 'short', day: 'numeric', year: 'numeric' })} · Monday through Sunday`}  action={filterBar.toggle} />
    <ReportControls page="weekly" period={start} setPeriod={value => setWeek(monday(value))} go={go} actions={reportActions} />
    {filterBar.panel}
    <ArrangeableSections page="weekly" sections={[
    ...metricSections(logs),
    { id: 'by-day', label: 'Time by day', w: 7, node: <ChartPanel title="Time by day" caption="Hours logged each day, Monday to Sunday"><HoursColumns entries={byDay} /></ChartPanel> },
    { id: 'by-type', label: 'Time by project type', w: 5, node: <ChartPanel title="Time by project type" caption="Internal, external and administrative work"><ShareDonut filter="type" slices={typeSlices(logs, projectType)} /></ChartPanel> },
    { id: 'by-project', label: 'Time by project', w: 5, node: <ChartPanel title="Time by project" caption="Share of the week's hours"><ShareDonut filter="project" slices={projectSlices(logs, allProjects)} /></ChartPanel> },
    { id: 'by-category', label: 'Time by task category', w: 7, node: <ChartPanel title="Time by task category" caption="Categories ranked by hours"><RankedBars filter="category" entries={groupHours(logs, log => log.category)} /></ChartPanel> },
    { id: 'attendance', label: 'Standup attendance', w: 12, node: <StandupAttendance key={start} attendance={getPersonalAttendance(workspace.reports.weekly[start], workspace.reports.profile.employeeName)} onSave={onSaveAttendance} /> },
    { id: 'plans', label: 'Action plan', w: 12, node: <PlanReportPanel title="Action plan" caption="These fill the meeting deck unless you type actions in Report inputs." projectName={projectName} projectType={projectType}
      columns={[
        { title: "This week's plan", caption: "Reviewed on slide 2 of this week's meeting deck", items: workspace.plans.weekly[start] ?? [], href: hrefFor('week-plan', start), showProgress: true },
        { title: "Next week's plan", caption: "Slide 8: next week's actions", items: workspace.plans.weekly[addDays(start, 7)] ?? [], href: hrefFor('week-plan', addDays(start, 7)) }
      ]} /> },
    { id: 'tasks', label: 'Tasks', w: 12, node: <Panel>
      <div className="p-(--wl-pad) pb-3"><h2 className="text-[1.05rem] font-medium">Tasks completed and in progress</h2><p className="text-xs text-muted-foreground">{logs.length} tasks · {formatHours(totalHours(logs))}</p></div>
      <LogTable logs={sortedLogs(logs)} projectName={projectName} actions={false} />
    </Panel> }
    ]} />
  </>;
}

function MonthlyView({ workspace, source, allProjects, month, setMonth, projectName, projectType, go, reportActions }: ReportViewProps & {
  month: string; setMonth: (value: string) => void; projectName: (id: string) => string; reportActions: React.ReactNode;
}) {
  const logs = workspace.logs.filter(log => reportMonth(log.date) === month);
  const available = useFacetOptions(source.logs.filter(log => reportMonth(log.date) === month), logFacetValue(projectType));
  const filterBar = useWorkFilterBar({ available });
  const dateLabel = (date: string) => fmtDate(date, { month: 'short', day: 'numeric' });
  const weeks = monthMondays(month).map((week, index) => ({
    id: week, label: `Week ${index + 1}`, logs: logs.filter(log => monday(log.date) === week),
    dates: `${dateLabel(week)} – ${dateLabel(addDays(week, 6))}`
  }));
  const buckets = weeks.map(week => week.label);
  const groups = weeks.map(week => week.logs);
  const nextMonth = nextPeriod('month', month);
  return <>
    <PageHeading title="Monthly performance" subtitle="Compare weekly effort, projects, categories and deliverables at a glance."  action={filterBar.toggle} />
    <ReportControls page="monthly" period={month} setPeriod={setMonth} go={go} actions={reportActions} />
    {filterBar.panel}
    <ArrangeableSections page="monthly" sections={[
    ...metricSections(logs),
    { id: 'weeks-chart', label: 'Hours by week', w: 12, node: <ChartPanel title="Hours by week" caption="Each week split by project type">
      <StackedColumns filter="type" buckets={buckets} series={typeSeries(groups, projectType)} />
    </ChartPanel> },
    { id: 'weeks-table', label: 'Weeks table', w: 12, node: <PeriodSummaryTable title={`Weeks of ${longMonth(month)}`} caption="Weeks belong to the month containing their Monday, even if they end in the next month."
      unit="Week" buckets={weeks} logs={logs} projectType={projectType} /> },
    { id: 'by-project', label: 'Hours by project', w: 6, node: <ChartPanel title="Hours by project" caption="Share of the month's hours"><ShareDonut filter="project" slices={projectSlices(logs, allProjects)} /></ChartPanel> },
    { id: 'by-category', label: 'Hours by task category', w: 6, node: <ChartPanel title="Hours by task category" caption="Categories ranked by hours"><RankedBars filter="category" entries={groupHours(logs, log => log.category)} /></ChartPanel> },
    { id: 'plans', label: 'Action plan', w: 12, node: <PlanReportPanel title="Action plan" caption="Next month's plan fills section 04 of the Word report unless you type priorities in Report inputs." projectName={projectName} projectType={projectType}
      columns={[
        { title: "This month's plan", caption: 'How the month went against plan', items: workspace.plans.monthly[month] ?? [], href: hrefFor('month-plan', month), showProgress: true },
        { title: "Next month's plan", caption: 'Section 04: Focus for next month', items: workspace.plans.monthly[nextMonth] ?? [], href: hrefFor('month-plan', nextMonth) }
      ]} /> },
    { id: 'project-weeks', label: 'Project hours by week', w: 12, node: <Panel>
      <div className="p-(--wl-pad) pb-3">
        <h2 className="text-[1.05rem] font-medium">Project hours by week</h2>
        <p className="text-xs text-muted-foreground">Equivalent to the workbook's monthly project-by-week table</p>
        <div className="mt-4"><StackedColumns filter="project" buckets={buckets} series={projectSeries(groups, logs, allProjects)} height={230} /></div>
      </div>
      <ProjectHoursTable label="Project hours by week" buckets={weeks} projects={workspace.projects} logs={logs} monthly />
    </Panel> }
    ]} />
  </>;
}

function YearlyView({ workspace, source, allProjects, year, setYear, projectType, go }: ReportViewProps & {
  year: number; setYear: (value: string) => void;
}) {
  const logs = workspace.logs.filter(log => reportYear(log.date) === String(year));
  const available = useFacetOptions(source.logs.filter(log => reportYear(log.date) === String(year)), logFacetValue(projectType));
  const filterBar = useWorkFilterBar({ available });
  const months = Array.from({ length: 12 }, (_, index) => {
    const id = `${year}-${String(index + 1).padStart(2, '0')}`;
    return { id, label: fmtDate(`${id}-01`, { month: 'short' }), logs: logs.filter(log => reportMonth(log.date) === id) };
  });
  const buckets = months.map(month => month.label);
  return <>
    <PageHeading title="Year at a glance" subtitle="An annual view of logged work, project allocation and delivered outputs."  action={filterBar.toggle} />
    <ReportControls page="yearly" period={year} setPeriod={setYear} go={go} />
    {filterBar.panel}
    <ArrangeableSections page="yearly" sections={[
    ...metricSections(logs),
    { id: 'by-month', label: 'Hours by month', w: 12, node: <ChartPanel title="Hours by month" caption="Each month split by project type"><StackedColumns filter="type" buckets={buckets} series={typeSeries(months.map(month => month.logs), projectType)} /></ChartPanel> },
    { id: 'tasks-outputs', label: 'Tasks and outputs', w: 7, node: <ChartPanel title="Tasks and outputs" caption="Entries logged and deliverables recorded each month">
      <CountLines buckets={buckets} series={[
        { label: 'Tasks', color: 'var(--wl-series-1)', data: months.map(month => month.logs.length) },
        { label: 'Outputs', color: 'var(--wl-series-2)', data: months.map(month => countOutputs(month.logs)) }
      ]} />
    </ChartPanel> },
    { id: 'by-project', label: 'Hours by project', w: 5, node: <ChartPanel title="Hours by project" caption="Share of the year's hours"><ShareDonut filter="project" slices={projectSlices(logs, allProjects)} /></ChartPanel> },
    { id: 'by-category', label: 'Hours by task category', w: 12, node: <ChartPanel title="Hours by task category" caption="Categories ranked by hours"><RankedBars filter="category" entries={groupHours(logs, log => log.category)} /></ChartPanel> },
    { id: 'months-table', label: 'Month-by-month summary', w: 12, node: <PeriodSummaryTable title={`Month-by-month summary · ${year}`} caption="Hours, work type, days worked, tasks and outputs"
      unit="Month" buckets={months.map(month => ({ ...month, label: fmtDate(`${month.id}-01`, { month: 'long' }) }))} logs={logs} projectType={projectType} /> },
    { id: 'project-months', label: 'Project hours by month', w: 12, node: <Panel>
      <div className="p-(--wl-pad) pb-3">
        <h2 className="text-[1.05rem] font-medium">Project hours by month</h2>
        <p className="text-xs text-muted-foreground">Navigate horizontally to inspect the full year</p>
      </div>
      <ProjectHoursTable label="Project hours by month" buckets={months} projects={workspace.projects} logs={logs} />
    </Panel> }
    ]} />
  </>;
}

// A report for any range of exact dates. Unlike the weekly/monthly/yearly reports it doesn't group whole weeks by their
// Monday, so its totals can differ from theirs at month edges (said on the page).
function RangeView({ workspace, source, allProjects, range, setRange, projectName, projectType, go, onExport }: ReportViewProps & {
  range: DateRange; setRange: (range: DateRange) => void; projectName: (id: string) => string; onExport: (range: DateRange) => void;
}) {
  const logs = workspace.logs.filter(log => inRange(log.date, range));
  const available = useFacetOptions(source.logs.filter(log => inRange(log.date, range)), logFacetValue(projectType));
  const filterBar = useWorkFilterBar({ available });
  const buckets = bucketLogs(logs, range);
  const groups = buckets.map(bucket => bucket.logs);
  const labels = buckets.map(bucket => bucket.label);
  const unit = buckets[0]?.unit ?? 'day';
  const text = formatRange(range) || 'All time';
  return <>
    <PageHeading title="Custom range report" subtitle={`${text} · exact dates, Monday-to-Sunday weeks. Weekly and monthly reports group whole weeks by their Monday, so totals at month edges can differ.`}  action={filterBar.toggle} />
    <ReportControls page="range" period={text} setPeriod={() => undefined} go={go} printLabel={text}
      picker={<DateRangeInput label="Date range" value={range} onChange={setRange} width={280} />}
      actions={<Button variant="outline" className="h-10" disabled={!logs.length} onClick={() => onExport(range)}><CloudDownload data-icon="inline-start" />Export CSV</Button>} />
    {filterBar.panel}
    <ArrangeableSections page="range" sections={[
    ...metricSections(logs),
    ...(logs.length ? [
    { id: 'chart', label: `Hours by ${unit}`, w: 12, node: <ChartPanel title={`Hours by ${unit}`} caption="Split by project type"><StackedColumns filter="type" buckets={labels} series={typeSeries(groups, projectType)} /></ChartPanel> },
    { id: 'by-project', label: 'Hours by project', w: 6, node: <ChartPanel title="Hours by project" caption="Share of the period's hours"><ShareDonut filter="project" slices={projectSlices(logs, allProjects)} /></ChartPanel> },
    { id: 'by-category', label: 'Hours by task category', w: 6, node: <ChartPanel title="Hours by task category" caption="Categories ranked by hours"><RankedBars filter="category" entries={groupHours(logs, log => log.category)} /></ChartPanel> },
    { id: 'project-table', label: `Project hours by ${unit}`, w: 12, node: <Panel>
        <div className="p-(--wl-pad) pb-3"><h2 className="text-[1.05rem] font-medium">Project hours by {unit}</h2><p className="text-xs text-muted-foreground">Navigate horizontally to see every {unit}</p></div>
        <ProjectHoursTable label={`Project hours by ${unit}`} buckets={buckets.map(bucket => ({ id: bucket.id, label: bucket.label, logs: bucket.logs }))} projects={workspace.projects} logs={logs} />
      </Panel> }
    ] : [{ id: 'empty', label: 'No work in range', w: 12, node: <Panel><EmptyState icon={CalendarDays} title="No work logged in this range" description="Pick another range, or clear your filters." /></Panel> }]),
    { id: 'entries', label: 'Entries', w: 12, node: <Panel>
      <div className="p-(--wl-pad) pb-3"><h2 className="text-[1.05rem] font-medium">Entries in this range</h2><p className="text-xs text-muted-foreground">{logs.length} task{logs.length === 1 ? '' : 's'} · {formatHours(totalHours(logs))}</p></div>
      <LogTable logs={sortedLogs(logs)} projectName={projectName} actions={false} />
    </Panel> }
    ]} />
  </>;
}

const boardText = (milestones: number, tasks: { status: string }[]) => {
  if (!milestones && !tasks.length) return 'No board yet: split it into milestones and tasks.';
  const done = tasks.filter(task => task.status === 'Done').length;
  return `Board: ${milestones} milestone${milestones === 1 ? '' : 's'} · ${done}/${tasks.length} task${tasks.length === 1 ? '' : 's'} done`;
};

function ProjectsView({ workspace, source, onAdd, onEdit, onDelete }: { workspace: ReturnType<typeof useWorkspace>['workspace']; source: Workspace; onAdd: () => void; onEdit: (id: string) => void; onDelete: (id: string) => void }) {
  const [range, setRange] = useState<DateRange>(EMPTY_RANGE);
  const ranged = !!(range.from || range.to);
  const available = useFacetOptions(source.projects, projectFacetValue);
  const filterBar = useWorkFilterBar({ available, extra: ranged ? [{ label: `Hours in: ${formatRange(range)}`, onClear: () => setRange(EMPTY_RANGE) }] : [], children: <DateRangeInput label="Hours in" value={range} onChange={setRange} width={280} /> });
  return <><PageHeading title="Your projects" subtitle="Maintain your internal, external and administrative projects in one place." action={filterBar.toggle} />
    {filterBar.panel}
    {workspace.projects.length ? <div className="grid grid-cols-1 gap-(--wl-gap) sm:grid-cols-2 lg:grid-cols-3">{workspace.projects.map(project => {
      const logs = workspace.logs.filter(log => log.projectId === project.id && inRange(log.date, range));
      return <Card key={project.id} className="h-full gap-0 rounded-lg border py-0 shadow-none ring-0"><CardContent className="p-(--wl-pad)">
        <div className="flex items-center justify-between"><Avatar className="size-10"><AvatarFallback className="bg-[var(--wl-tint-primary)] text-primary"><FolderOpen /></AvatarFallback></Avatar><FilterValue facet="type" value={project.type}><StatusChip label={project.type} type /></FilterValue></div>
        {project.code && <p className="mt-4 text-xs font-medium text-muted-foreground tabular-nums">{project.code}</p>}
        <h2 className={cn('text-[1.05rem] font-medium', !project.code && 'mt-4')}><FilterValue facet="project" value={project.id}>{project.name}</FilterValue></h2>
        <div className="mt-2 flex justify-between"><p className="text-sm text-muted-foreground">{logs.length} task{logs.length === 1 ? '' : 's'} logged{ranged ? ' in range' : ''}</p><p className="text-sm font-semibold">{formatHours(totalHours(logs))}</p></div>
        <p className="mt-1 text-xs text-muted-foreground">{boardText(workspace.milestones.filter(item => item.projectId === project.id).length, workspace.tasks.filter(task => task.projectId === project.id))}</p>
        <Separator className="my-4" />
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" className="mr-auto" asChild><Link {...softLink(projectHref(project.id))} aria-label={`Open the board for "${project.name}"`}><LayoutGrid data-icon="inline-start" />Open board</Link></Button>
          <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Edit project "${project.name}"`} onClick={() => onEdit(project.id)}><Pencil /></Button></TooltipTrigger><TooltipContent>Edit</TooltipContent></Tooltip>
          <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Delete project "${project.name}"`} onClick={() => onDelete(project.id)}><Trash2 /></Button></TooltipTrigger><TooltipContent>Delete</TooltipContent></Tooltip>
        </div>
      </CardContent></Card>;
    })}</div> : <Panel><EmptyState title="No projects yet" description="Add a project first: every work entry belongs to one." icon={FolderOpen} action={<Button onClick={onAdd}><Plus data-icon="inline-start" />Add project</Button>} /></Panel>}
    <Alert variant="info" className="mt-(--wl-gap)"><Info /><AlertDescription>Each entry picks up its project&apos;s type automatically. Renaming a project updates every past entry and report.</AlertDescription></Alert></>;
}

// Inline rename for a category or status: Enter or leaving the field saves, Escape cancels.
function RenameField({ kind, value, onDone }: { kind: 'category' | 'status'; value: string; onDone: (next: string | null) => void }) {
  const cancelled = useRef(false);
  return <div style={{ width: rem(Math.min(320, Math.max(180, value.length * 9 + 40))) }}>
    <Input autoFocus defaultValue={value} aria-label={`New name for ${kind} ${value}`} maxLength={kind === 'category' ? 120 : 60} onFocus={event => event.currentTarget.select()}
      onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } else if (event.key === 'Escape') { event.preventDefault(); cancelled.current = true; event.currentTarget.blur(); } }}
      onBlur={event => onDone(cancelled.current ? null : event.target.value.trim() || null)} />
    <p className="mt-1 text-xs text-muted-foreground">Enter to save · Esc to cancel</p>
  </div>;
}

function SettingsView({ workspace, onAdd, onRename, onDelete, onExportJson, onExportCsv, onImport, onReset, onRestartTour }: { onRestartTour: () => void; workspace: ReturnType<typeof useWorkspace>['workspace']; onAdd: (kind: 'category' | 'status', value: string) => void; onRename: (kind: 'category' | 'status', index: number, value: string) => void; onDelete: (kind: 'category' | 'status', index: number) => void; onExportJson: () => void; onExportCsv: (range: DateRange) => void; onImport: (file: File) => void; onReset: () => void }) {
  const input = useRef<HTMLInputElement>(null); const [csvRange, setCsvRange] = useState<DateRange>(EMPTY_RANGE); const [importKind, setImportKind] = useState<'json' | 'csv'>('json'); const [editing, setEditing] = useState<{ kind: 'category' | 'status'; index: number } | null>(null);
  const tokens = (kind: 'category' | 'status') => {
    const values = kind === 'category' ? workspace.categories : workspace.statuses;
    return <><p className="mb-2 text-xs text-muted-foreground">Select a name to rename it.</p>
      <div className="mb-4 flex flex-wrap items-center gap-2">{values.map((value, index) => editing?.kind === kind && editing.index === index
        ? <RenameField key={value} kind={kind} value={value} onDone={next => { setEditing(null); if (next && next !== value) onRename(kind, index, next); }} />
        : <TokenChip key={value} label={value} ariaLabel={`Rename ${kind} ${value}`} deleteLabel={`Delete ${kind} ${value}`} onDelete={() => onDelete(kind, index)} onClick={() => setEditing({ kind, index })} />)}</div></>;
  };
  const settingForm = (kind: 'category' | 'status', placeholder: string) => <form onSubmit={event => { event.preventDefault(); const value = String(new FormData(event.currentTarget).get('value') ?? '').trim(); if (value) { onAdd(kind, value); event.currentTarget.reset(); } }}>
    <div className="flex items-end gap-2"><TextField className="flex-1" name="value" label={placeholder} required maxLength={kind === 'category' ? 120 : 60} /><Button type="submit" className="h-10"><Plus data-icon="inline-start" />Add</Button></div>
  </form>;
  // Each panel is its own widget, so it can be moved and resized (Customize layout), like the dashboard pages.
  return <><PageHeading title="Settings & data" subtitle="Customize dropdowns, save backups and restore data safely." />
    <ArrangeableSections page="settings" sections={[
      { id: 'categories', label: 'Task categories', w: 6, node: <Panel><div className="p-(--wl-pad)"><div className="mb-4 flex justify-between"><div><h2 className="text-[1.05rem] font-medium">Task categories</h2><p className="text-xs text-muted-foreground">Categories available when logging a task.</p></div><Badge variant="secondary">{`${workspace.categories.length} categories`}</Badge></div>{tokens('category')}{settingForm('category', 'New category name')}</div></Panel> },
      { id: 'statuses', label: 'Task statuses', w: 6, node: <Panel><div className="p-(--wl-pad)"><div className="mb-4 flex justify-between"><div><h2 className="text-[1.05rem] font-medium">Task statuses</h2><p className="text-xs text-muted-foreground">Progress labels available for your entries.</p></div><Badge variant="secondary">{`${workspace.statuses.length} statuses`}</Badge></div>{tokens('status')}{settingForm('status', 'New status name')}</div></Panel> },
      ...(isDesktopApp() ? [{ id: 'updates', label: 'App updates', w: 12, node: <DesktopUpdates /> }] : []),
      { id: 'data', label: 'Your data', w: 6, node: <Panel><div className="p-(--wl-pad)">
      <div className="mb-4 flex justify-between"><div><h2 className="text-[1.05rem] font-medium">Your data, your control</h2><p className="text-xs text-muted-foreground">Create a backup, export the work log, or import a previous backup.</p></div><CloudDownload className="text-primary" aria-hidden /></div>
      <div className="flex flex-col flex-wrap gap-2 sm:flex-row">
        <Button onClick={onExportJson}><CloudDownload data-icon="inline-start" />Download JSON backup</Button>
        <Button variant="outline" onClick={() => { setImportKind('json'); input.current?.click(); }}><CloudUpload data-icon="inline-start" />Import JSON backup</Button>
        <Button variant="outline" onClick={() => { setImportKind('csv'); input.current?.click(); }}><CloudUpload data-icon="inline-start" />Import CSV entries</Button>
        <input ref={input} hidden type="file" accept={importKind === 'json' ? '.json,application/json' : '.csv,text/csv'} onChange={event => { const file = event.target.files?.[0]; if (file) onImport(file); event.currentTarget.value = ''; }} />
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <DateRangeInput label="Entries to export as CSV" value={csvRange} onChange={setCsvRange} width={280} />
        <Button variant="outline" className="h-10" onClick={() => onExportCsv(csvRange)}><CloudDownload data-icon="inline-start" />Export daily log CSV</Button>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">The JSON backup always holds everything. Backups include your projects, categories, statuses, tasks, report inputs and action plans. Imports are checked before they replace your data, and nothing is uploaded.</p>
    </div></Panel> },
      { id: 'scale', label: 'Interface scale', w: 6, node: <InterfaceScalePanel /> },
      { id: 'tour', label: 'Guided tour', w: 6, node: <Panel><div className="p-(--wl-pad)"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="text-[1.05rem] font-medium">Guided tour</h2><p className="text-xs text-muted-foreground">A short walkthrough of the daily log, projects, action plans, timers and reports.</p></div><Button variant="outline" onClick={onRestartTour} className="shrink-0">Restart guided tour</Button></div></div></Panel> },
      { id: 'storage', label: 'Local storage', w: 6, node: <Panel><div className="p-(--wl-pad)">
      <div className="mb-4 flex justify-between"><div><h2 className="text-[1.05rem] font-medium">Local storage</h2><p className="text-xs text-muted-foreground">Your workspace is saved locally on this device.</p></div><Badge variant="outline">Local only</Badge></div>
      <Alert variant="info"><Info /><AlertDescription>Your workspace stays on this device. Download a backup before clearing local app data.</AlertDescription></Alert>
      <Separator className="my-4" />
      <Alert variant="warning"><TriangleAlert /><AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><span>Reset removes all workspace data and restores the default category and status choices.</span><Button variant="destructive" size="sm" onClick={onReset} className="shrink-0">Reset workspace</Button></AlertDescription></Alert>
    </div></Panel> }
    ]} /></>;
}

const GUIDE: [string, string][] = [
  ['Set up your projects', "Create Internal, External or Admin projects. Every entry picks up its project's type automatically."],
  ['Plan a project on its board', 'Open a project\'s board to split it into milestones and task cards, with estimates. A card joins your daily log only when you press Start (a timer) or Log time. Drag cards between milestones, or use each card\'s menu.'],
  ["Log each day's work", "The daily log shows one day at a time; use ‹ › to look back. Change a status straight from the table. Work in progress or on hold is highlighted in amber until it's done."],
  ['Time it as you go', 'Start a timer from the header, or from ▶ on any entry. Several can run at once. Finishing one adds it to the daily log, rounded up to the next 5 minutes. Time is always shown in hours and minutes, like 1h 30m.'],
  ['Plan the week and month', 'Action plans list what you intend to finish, with due dates and priorities. Overdue items are flagged, and unfinished ones can be carried into the next week or month.'],
  ['Read your reports', 'Weekly, monthly and yearly reports chart where your time went. Weeks run Monday to Sunday, and a week counts toward the month its Monday falls in. Download them as Word or PowerPoint, or pick any date range under Custom. Customize layout lets you drag sections into your own order.'],
  ['Keep backups', 'Your work is saved on this device. Download a backup from Settings & data regularly; it includes report inputs and action plans.']
];

function GuideView() {
  return <><PageHeading title="A simple work log that stays useful." subtitle="Log the work, plan what's next, and let the reports do the arithmetic." />
    <div className="grid grid-cols-1 gap-(--wl-gap) sm:grid-cols-2">
      {GUIDE.map(([title, body], index) => <Card key={title} className="h-full gap-0 rounded-lg border py-0 shadow-none ring-0"><CardContent className="p-(--wl-pad)">
        <Avatar className="mb-4 size-10"><AvatarFallback className="bg-mint font-medium text-mint-foreground">{index + 1}</AvatarFallback></Avatar>
        <h2 className="text-[1.05rem] font-medium">{title}</h2>
        <p className="mt-2 text-muted-foreground">{body}</p>
      </CardContent></Card>)}
      <div className="sm:col-span-2"><Alert variant="info"><Info /><AlertDescription><b>Private by design.</b> Your data stays on this device. Imports are size-limited and checked, and the site blocks embedding and third-party scripts.</AlertDescription></Alert></div>
    </div></>;
}

function downloadFile(content: string, filename: string, type: string) { void saveFile(new Blob([content], { type }), filename); }

// `also` lists other pages the item stays highlighted on (Reports covers its Weekly/Monthly/Yearly tabs).
type NavItem = { id: Page; label: string; icon: LucideIcon; also?: readonly Page[] };

// Rail (collapsed) styles come from the `rail:` variant (globals.css), keyed on <html data-sidebar="collapsed">, which an
// init script sets before first paint. Only interaction details (tooltips, toggle labels) read the `collapsed` prop.
function Sidebar({ page, collapsed, mobile, logCount, trashCount, onToggleCollapsed }: { page: Page; collapsed: boolean; mobile: boolean; logCount?: number; trashCount?: number; onToggleCollapsed: () => void }) {
  const tips = collapsed && !mobile;
  const tip = (label: string, node: React.ReactElement, key?: string) => <Tooltip key={key}><TooltipTrigger asChild>{node}</TooltipTrigger>{tips && <TooltipContent side="right">{label}</TooltipContent>}</Tooltip>;
  const itemClass = 'mb-0.5 flex min-h-10 w-full items-center gap-2.5 rounded-2xl px-3 text-sm font-medium text-[var(--wl-nav-fg)] hover:bg-[var(--wl-nav-hover)] rail:justify-center rail:px-0';
  const chip = (count: number, aria?: string) => <span aria-label={aria} className="rounded-full bg-[var(--wl-nav-chip)] px-2 text-xs font-medium rail:hidden">{count}</span>;
  const renderItem = (item: NavItem) => {
    const Icon = item.icon; const active = page === item.id || !!item.also?.includes(page);
    return tip(item.label, <Link href={hrefFor(item.id)} aria-current={active ? 'page' : undefined} aria-label={item.label} data-tour={`nav-${item.id}`} className={cn(itemClass, active && 'bg-[var(--wl-nav-selected-bg)] text-[var(--wl-nav-selected-fg)] hover:bg-[var(--wl-nav-selected-bg)]')}>
      <Icon className="size-5 shrink-0" aria-hidden /><span className="min-w-0 flex-1 truncate rail:hidden">{item.label}</span>
      {item.id === 'daily' && logCount !== undefined && chip(logCount)}
      {item.id === 'trash' && !!trashCount && chip(trashCount, `${trashCount} deleted items`)}
    </Link>, item.id);
  };
  const section = (label: string, first = false) => <><p className={cn('mb-2 px-2 text-xs font-semibold tracking-[.14em] text-[var(--wl-nav-muted)] rail:hidden', first ? 'mt-0' : 'mt-6')}>{label}</p><Separator className={cn('mx-2 mb-3 hidden data-horizontal:w-auto bg-[var(--wl-nav-line)] rail:block', first ? 'mt-0' : 'mt-4')} /></>;
  return <div className="flex h-full flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain bg-[var(--wl-nav-bg)] p-4 text-[var(--wl-nav-fg)] rail:p-3">
    <Link href="/" aria-label="Intelligile Work Log, go to overview" className="mb-3 block rounded-2xl px-2 pt-2 pb-4 text-inherit no-underline rail:mb-0 rail:flex rail:h-[calc(var(--wl-header-h)-0.75rem)] rail:items-center rail:justify-center rail:rounded-none rail:p-0">
      {/* The white logo from the brand kit: full lockup in the sidebar, the pill mark alone in the rail. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/intelligile-logo-white.png" alt="" width={1055} height={424} className="block h-auto w-[9.25rem] rail:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/intelligile-mark-white.png" alt="" width={692} height={213} className="hidden h-auto w-10 rail:block" />
      <p className="mt-1.5 pl-[2.3125rem] text-xs font-medium text-[var(--wl-nav-muted)] rail:hidden">Work log</p>
    </Link>
    {section('YOUR WORKSPACE', true)}<ul className="m-0 list-none p-0">{(NAV as readonly NavItem[]).map(renderItem)}</ul>
    {section('MANAGE')}<ul className="m-0 list-none p-0">{(MANAGE as readonly NavItem[]).map(renderItem)}</ul>
    <div className="mt-auto pt-4">
      {tip('Expand sidebar', <button type="button" onClick={onToggleCollapsed} aria-expanded={!collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className={cn(itemClass, 'mt-2 mb-0 hidden text-[var(--wl-nav-muted)] md:flex')}>
        <span className="grid size-5 shrink-0 place-items-center"><ChevronLeft className="size-5 rail:hidden" aria-hidden /><ChevronRight className="hidden size-5 rail:block" aria-hidden /></span><span className="min-w-0 flex-1 truncate text-left text-[0.8125rem] font-medium rail:hidden">Collapse sidebar</span>
      </button>)}
    </div>
  </div>;
}

export function WorkspaceApp() {
  const data = useWorkspace();
  const appUpdate = useAppUpdate();
  const desktop = useMediaQuery('(min-width: 900px)'); const { toggleColorMode } = useColorMode(); const [drawerOpen, setDrawerOpen] = useState(false); const [collapsed, setCollapsed] = useState(false); const [modal, setModal] = useState<Modal>(null); const [confirm, setConfirm] = useState<Confirm>({ open: false, title: '', body: '', confirmLabel: '', onConfirm: () => undefined }); const [reportModal, setReportModal] = useState<ReportModal>(null); 
  // The init script has already applied the saved preference to <html>; mirror it into state for tooltips and labels.
  useEffect(() => { setCollapsed(document.documentElement.dataset.sidebar === 'collapsed'); }, []);
  const toggleCollapsed = () => { const next = !collapsed; setCollapsed(next); if (next) document.documentElement.dataset.sidebar = 'collapsed'; else delete document.documentElement.dataset.sidebar; try { window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0'); } catch { /* storage unavailable */ } };
  // The temporary drawer is hidden by CSS from `md` up; close it so its modal doesn't keep the page scroll-locked.
  useEffect(() => { if (desktop) setDrawerOpen(false); }, [desktop]);
  const { workspace, notice, setNotice, projectName, projectType } = data;
  // Notices (saved, errors, undo offers) are shown as toasts; a new notice takes the place of the current one. Errors stay
  // until dismissed, an undo offer lingers a little longer than a plain confirmation.
  useEffect(() => {
    if (!notice) return;
    const clear = () => setNotice(current => (current === notice ? null : current));
    const base = { id: 'workspace-notice', onDismiss: clear, onAutoClose: clear };
    if (notice.error) toast.error(notice.message, { ...base, duration: Infinity, closeButton: true });
    else if (notice.undo) toast(notice.message, { ...base, duration: 8000, closeButton: true, action: { label: 'Undo', onClick: () => notice.undo?.() } });
    else toast.success(notice.message, { ...base, duration: 4000 });
  }, [notice, setNotice]);
  // Each page keeps its own filter selections, and offers only the filters that make sense there (lib/workFilters
  // PAGE_FACETS), so a filter chosen on one page never silently changes another.
  const [pageFilters, setPageFilters] = useState<Record<string, WorkFilters>>({});
  const options = useMemo(() => workFilterOptions(workspace), [workspace]);
  // Selections pointing at a value that no longer exists (a deleted project, a renamed category) are dropped.
  const validFilters = (page: string): WorkFilters => { const raw = pageFilters[page] ?? {}; return Object.fromEntries(facetsFor(page).filter(facet => raw[facet] && options[facet].some(option => option.value === raw[facet])).map(facet => [facet, raw[facet]])); };
  // The URL is the source of truth for the page and report period, so Back, refresh and bookmarks restore the view.
  const pathname = usePathname(); const router = useRouter();
  const route = parsePath(pathname) ?? { page: 'overview' as Page };
  const page = route.page;
  const pageFacets = facetsFor(page);
  const filters = useMemo<WorkFilters>(() => validFilters(page), [pageFilters, options, page]); // eslint-disable-line react-hooks/exhaustive-deps
  const setFilter = (facet: WorkFacet, value: string) => setPageFilters(current => ({ ...current, [page]: { ...current[page], [facet]: value } }));
  const clearFilters = () => setPageFilters(current => ({ ...current, [page]: {} }));
  const filteredWorkspace = useMemo(() => filterWorkspace(workspace, filters), [workspace, filters]);
  const dailyFilters = useMemo(() => validFilters('daily'), [pageFilters, options]); // eslint-disable-line react-hooks/exhaustive-deps
  const dailyCount = useMemo(() => filterWorkspace(workspace, dailyFilters).logs.length, [workspace, dailyFilters]);
  const week = page === 'weekly' && route.period ? route.period : monday(today());
  const month = page === 'monthly' && route.period ? route.period : today().slice(0, 7);
  const year = Number(page === 'yearly' && route.period ? route.period : today().slice(0, 4));
  const day = page === 'daily' && route.period ? route.period : today();
  const attentionOnly = page === 'daily' && route.attentionOnly === true;
  const reportRange = page === 'range' && route.range ? route.range : (rangePresets(today()).find(preset => preset.label === 'This month')?.range ?? EMPTY_RANGE);
  const setReportRange = (value: DateRange) => window.history.replaceState(null, '', rangeHref(value));
  const weekPlan = page === 'week-plan' && route.period ? route.period : monday(today());
  const monthPlan = page === 'month-plan' && route.period ? route.period : today().slice(0, 7);
  // Each page keeps its own period: switching pages or report tabs opens the target at its default (the current
  // week, month or year) instead of carrying the previous selection across.
  const go = (next: Page) => router.push(hrefFor(next));
  // Changing the period replaces the history entry: Back returns to the previous page, not the previous week.
  // Uses the native History API (Next.js syncs it into usePathname) so the URL changes at once, with no router round
  // trip: stepping quickly through days with the arrows never reuses a stale period.
  const setPeriod = (target: PeriodPage) => (value: string) => window.history.replaceState(null, '', hrefFor(target, value));
  const setWeek = setPeriod('weekly'); const setMonth = setPeriod('monthly'); const setYear = setPeriod('yearly'); const setDay = setPeriod('daily');
  const setAttentionOnly = (value: boolean) => {
    if (value === attentionOnly) return;
    window.history.replaceState(null, '', value ? dailyAttentionHref(route.period) : hrefFor('daily', route.period));
  };
  // The overview's period: the current reporting month unless the person picks another range. Kept while moving between pages.
  const overviewDefault = useMemo(() => reportMonthRange(today().slice(0, 7)), []);
  const [overviewRange, setOverviewRange] = useState<DateRange>(overviewDefault);
  // Anything open belongs to the page it was opened on.
  const [planCreating, setPlanCreating] = useState(false); const [taskCreating, setTaskCreating] = useState(false);
  useEffect(() => { setDrawerOpen(false); setModal(null); setReportModal(null); setPlanCreating(false); setTaskCreating(false); }, [pathname]);
  // The page's main action: in the header on wider screens, a floating button within thumb reach on phones.
  // Each page's creation button makes that page's own kind of record. Pages that only show data (reports, bin, settings, guide) have none.
  const primary = page === 'projects' ? { label: 'Add project', open: () => setModal({ kind: 'project' }) }
    : page === 'daily' ? { label: 'New entry', open: () => setModal({ kind: 'task', date: day }) }
    : page === 'overview' ? { label: 'Log work', open: () => setModal({ kind: 'task' }) }
    : page === 'week-plan' || page === 'month-plan' ? { label: 'New action', open: () => setPlanCreating(true) }
    : page === 'project' && route.projectId && workspace.projects.some(project => project.id === route.projectId) ? { label: 'New task', open: () => setTaskCreating(true) }
    : null;
  const notify = (message: string, error = false) => setNotice({ message, error });
  // Deleting is a soft delete: after a confirmation the record moves to the Recycle Bin for 72 hours. Undo (and the Bin
  // page) restore it through the same checks, so a restore that would break something is explained instead.
  const latest = useRef(data.workspace); latest.current = data.workspace;
  const restoreFromBin = (trashId: string) => { try { const note = data.restoreTrash(trashId); notify(note ? `Restored. ${note}` : 'Restored.'); } catch (error) { notify(error instanceof Error ? error.message : 'Could not restore this item.', true); } };
  const offerUndo = (message: string, undo: () => void) => setNotice({ message, undo });
  const [deleting, setDeleting] = useState<DeleteRequest>(CLOSED_DELETE);
  const askDelete = (title: string, kind: string, name: string, details: string, onConfirm: () => void) => setDeleting({ open: true, title, kind, name, details, onConfirm });
  const selectedLog = modal?.kind === 'task' && modal.id ? workspace.logs.find(log => log.id === modal.id) : undefined;
  const selectedProject = modal?.kind === 'project' && modal.id ? workspace.projects.find(project => project.id === modal.id) : undefined;
  const saveLog = (input: Omit<WorkLog, 'id'>) => { try { if (selectedLog) data.editLog(selectedLog.id, input); else data.addLog(input); setModal(null); notify(selectedLog ? 'Work entry updated.' : 'Work entry saved.'); } catch (error) { notify(error instanceof Error ? error.message : 'Could not save work entry.', true); } };
  // Both the Projects page and the entry dialog's "Create Project" go through here. The checks run again inside the
  // workspace update, in the same step as the write, so two quick saves can't both claim a name or a code.
  const saveProject = (input: Omit<Project, 'id'>, onCreated?: (id: string) => void): string | null => {
    try {
      if (selectedProject) { data.editProject(selectedProject.id, input); notify('Project updated across your reports.'); }
      else { const id = data.addProject(input); onCreated?.(id); notify('Project created.'); }
      return null;
    } catch (error) { return error instanceof Error ? error.message : 'Could not save project.'; }
  };
  const suggestCode = (type: ProjectType) => nextProjectCode(type, [...workspace.projects.map(project => project.code), ...workspace.trash.flatMap(item => item.kind === 'project' ? [item.project.code] : [])]);
  // Timers: finishing one adds a daily-log entry (dated the day it started, time rounded up to the next 5 minutes) and offers Undo.
  const timers = useTimers(); const [timerDraft, setTimerDraft] = useState<TimerInput | null>(null);
  const pausedAt = (timer: Timer, ms: number): Timer => ({ ...timer, elapsedMs: ms, runningSince: null });
  const startTimer = (input: TimerInput) => { timers.start(input); setTimerDraft(null); notify(`Timer started for "${input.task}".`); };
  // The ▶ on a log row times that entry: it never makes a new one. A second press resumes the entry's own timer, not a duplicate.
  const startTimerForLog = (log: WorkLog) => {
    const existing = timers.timers.find(timer => timer.logId === log.id);
    if (existing) { if (!isRunning(existing)) timers.resume(existing.id); notify(`Timer ${isRunning(existing) ? 'is already running' : 'resumed'} for "${log.task}".`); return; }
    try { timers.start({ task: log.task, projectId: log.projectId, category: log.category, notes: log.notes, logId: log.id }); notify(`Timer started for "${log.task}". Stopping it adds the time to this entry.`); } catch (error) { notify(error instanceof Error ? error.message : 'Could not start the timer.', true); }
  };
  // A timer is finished at most once: the guard survives re-renders, so a double click can't add its time twice.
  const finishing = useRef(new Set<string>());
  const finishTimer = (timer: Timer) => {
    if (finishing.current.has(timer.id)) return;
    const ms = elapsed(timer, Date.now());
    if (ms < MIN_LOGGABLE_MS) { notify('This timer has run for less than a minute. Keep it going, or discard it.'); return; }
    finishing.current.add(timer.id);
    const release = () => finishing.current.delete(timer.id);
    if (timer.logId) {
      // Time goes onto the entry the timer was started from; its status, output and other details are untouched.
      const before = latest.current.logs.find(log => log.id === timer.logId);
      if (!before) { release(); notify(`Can't add time to "${timer.task}": that entry was deleted. Restore it from the Recycle Bin, or discard the timer.`, true); return; }
      try {
        const { log: after, capped } = data.addTrackedTime(before.id, ms); timers.remove(timer.id);
        setNotice({ message: `Added ${formatMinutes(toMinutes(after.hours) - toMinutes(before.hours))} to "${before.task}" (now ${formatHours(after.hours)})${capped ? '. Capped at 24h.' : '.'}`, undo: () => { data.update(current => ({ ...current, logs: current.logs.map(log => log.id === before.id ? before : log) })); timers.restore(pausedAt(timer, ms)); release(); notify('Time removed; the timer is back (paused).'); } });
      } catch (error) { release(); notify(error instanceof Error ? error.message : 'Could not add the time.', true); }
      return;
    }
    if (!workspace.projects.some(project => project.id === timer.projectId) || !workspace.categories.includes(timer.category)) { release(); notify(`Can't log "${timer.task}": its project or category was removed. Discard the timer and log it by hand.`, true); return; }
    // A new entry from a timer starts as work in progress: a timer can't know whether the work is finished.
    const status = workspace.statuses.find(item => item.toLowerCase() === 'in progress') ?? 'In progress';
    const entry = timerToLog(timer, Date.now(), status);
    try { if (!workspace.statuses.includes(status)) data.update(current => ({ ...current, statuses: [...current.statuses, status] })); const id = data.addLog(entry); timers.remove(timer.id); setNotice({ message: `Logged ${formatHours(entry.hours)} for "${timer.task}" as ${status}.`, undo: () => { data.update(current => ({ ...current, logs: current.logs.filter(log => log.id !== id) })); timers.restore(pausedAt(timer, ms)); release(); notify('Entry removed; the timer is back (paused).'); } }); } catch (error) { release(); notify(error instanceof Error ? error.message : 'Could not log this timer.', true); }
  };
  const discardTimer = (timer: Timer) => { const ms = elapsed(timer, Date.now()); timers.remove(timer.id); setNotice({ message: `Discarded the timer for "${timer.task}".`, undo: () => { timers.restore(pausedAt(timer, ms)); notify('Timer restored (paused).'); } }); };
  // Plan actions whose project is missing: the person decides (create, link or restore); the app never drops them.
  // "Decide later" hides the dialog until the set of missing projects changes (e.g. after an import) or the next launch.
  const orphans = useMemo(() => findOrphanPlanProjects(workspace), [workspace]);
  const orphanKey = orphans.map(group => `${group.projectId}:${group.items.length}`).join('|');
  const [orphansDeferred, setOrphansDeferred] = useState('');
  const createMissingProject = (input: Omit<Project, 'id'>, id: string) => { try { data.addProject(input, id); notify(`Created "${input.name.trim()}". Its actions are linked to it.`); return null; } catch (error) { return error instanceof Error ? error.message : 'Could not create the project.'; } };
  const linkMissingProject = (fromId: string, toId: string, count: number) => { try { data.linkPlanProject(fromId, toId); notify(`Linked ${count} action${count === 1 ? '' : 's'} to "${projectName(toId)}".`); } catch (error) { notify(error instanceof Error ? error.message : 'Could not link the actions.', true); } };
  // Guided tour: shown once per browser profile after the workspace loads; Settings can replay it.
  const [tourOpen, setTourOpen] = useState(false);
  useEffect(() => { if (data.hydrated && !isOnboardingComplete()) setTourOpen(true); }, [data.hydrated]);
  const closeTour = (completed: boolean) => { markOnboardingComplete(); setTourOpen(false); if (completed) notify('You can replay the tour any time from Settings & data.'); };
  // Action plans: saved per week (its Monday) or month. Undo applies to the latest plan so later edits survive.
  const planKey = page === 'month-plan' ? 'monthly' as const : 'weekly' as const;
  const planPeriod = page === 'month-plan' ? monthPlan : weekPlan;
  const planNotify = (message: string, options?: { error?: boolean; undo?: () => void }) => setNotice({ message, error: options?.error, undo: options?.undo });
  const planUndo = (kind: 'weekly' | 'monthly', period: string) => (change: (current: PlanItem[]) => PlanItem[]) => data.savePlan(kind, period, change(latest.current.plans[kind][period] ?? []));
  const changeStatus = (id: string, status: string) => {
    const log = workspace.logs.find(item => item.id === id); if (!log || log.status === status) return;
    try { data.setLogStatus(id, status); notify(`"${log.task}" marked ${status}.`); } catch (error) { notify(error instanceof Error ? error.message : 'Could not update status.', true); }
  };
  const deleteLog = (id: string) => {
    const log = workspace.logs.find(item => item.id === id); if (!log) return;
    askDelete('Delete this work entry?', 'Work entry', log.task, `${fmtDate(log.date)} · ${projectName(log.projectId)} · ${formatHours(log.hours)}. The entry moves to the Recycle Bin.`, () => {
      try { const trashId = data.deleteLog(id); offerUndo(`Deleted "${log.task}". It is in the Recycle Bin for 72 hours.`, () => restoreFromBin(trashId)); } catch (error) { notify(error instanceof Error ? error.message : 'Could not delete the entry.', true); }
    });
  };
  const deleteProject = (id: string) => {
    const project = workspace.projects.find(item => item.id === id); if (!project) return;
    if (workspace.logs.some(log => log.projectId === id)) { notify('Cannot delete a project with logged tasks. Reassign them first.', true); return; }
    const boardTasks = workspace.tasks.filter(task => task.projectId === id).length; const boardMilestones = workspace.milestones.filter(item => item.projectId === id).length;
    askDelete('Delete this project?', 'Project', project.name, `${project.code ? `${project.code} · ` : ''}${project.type}.${boardTasks || boardMilestones ? ` Its board (${boardMilestones} milestone${boardMilestones === 1 ? '' : 's'}, ${boardTasks} task${boardTasks === 1 ? '' : 's'}) goes with it and comes back if you restore it.` : ''} The project moves to the Recycle Bin.`, () => {
      try { const trashId = data.deleteProject(id); offerUndo(`Deleted project "${project.name}". It is in the Recycle Bin for 72 hours.`, () => restoreFromBin(trashId)); } catch (error) { notify(error instanceof Error ? error.message : 'Could not delete the project.', true); }
    });
  };
  const removePlanItem = (item: PlanItem) => {
    const scope = planKey; const period = planPeriod;
    askDelete('Delete this action?', 'Action', item.action, `${item.projectId ? `${projectName(item.projectId)} · ` : ''}${item.status}. The action moves to the Recycle Bin.`, () => {
      try { const trashId = data.trashPlanEntry(scope, period, item.id); offerUndo(`Deleted "${item.action}". It is in the Recycle Bin for 72 hours.`, () => restoreFromBin(trashId)); } catch (error) { notify(error instanceof Error ? error.message : 'Could not delete the action.', true); }
    });
  };
  // ---- Project boards ----
  const attempt = (action: () => void, failed: string, done?: string) => { try { action(); if (done) notify(done); return true; } catch (error) { notify(error instanceof Error ? error.message : failed, true); return false; } };
  const deleteMilestone = (milestone: Milestone, taskCount: number) => askDelete('Delete this milestone?', 'Milestone', milestone.name, `${taskCount ? `Its ${taskCount} task${taskCount === 1 ? '' : 's'} go${taskCount === 1 ? 'es' : ''} with it, and come${taskCount === 1 ? 's' : ''} back if you restore it.` : 'It has no tasks.'} Entries already logged stay in your daily log. The milestone moves to the Recycle Bin.`, () => {
    try { const trashId = data.deleteMilestone(milestone.id); offerUndo(`Deleted milestone "${milestone.name}". It is in the Recycle Bin for 72 hours.`, () => restoreFromBin(trashId)); } catch (error) { notify(error instanceof Error ? error.message : 'Could not delete the milestone.', true); }
  });
  const deleteTask = (task: ProjectTask) => askDelete('Delete this task?', 'Task', task.title, `${task.category}. Entries already logged for it stay in your daily log. The task moves to the Recycle Bin.`, () => {
    try { const trashId = data.deleteTask(task.id); offerUndo(`Deleted task "${task.title}". It is in the Recycle Bin for 72 hours.`, () => restoreFromBin(trashId)); } catch (error) { notify(error instanceof Error ? error.message : 'Could not delete the task.', true); }
  });
  // Start on a card: one timer per card. Finishing it logs an entry linked to the card (see finishTimer / timerToLog).
  const startTask = (task: ProjectTask) => {
    const existing = timers.timers.find(timer => timer.taskId === task.id && !timer.logId);
    if (existing) { if (!isRunning(existing)) timers.resume(existing.id); notify(`Timer ${isRunning(existing) ? 'is already running' : 'resumed'} for "${task.title}".`); return; }
    if (!workspace.categories.includes(task.category)) { notify(`"${task.category}" is no longer a category. Edit the task first.`, true); return; }
    try { timers.start({ task: task.title, projectId: task.projectId, category: task.category, notes: '', taskId: task.id }); data.markTaskStarted(task.id); notify(`Timer started for "${task.title}". Finishing it adds an entry to your daily log.`); } catch (error) { notify(error instanceof Error ? error.message : 'Could not start the timer.', true); }
  };
  const logTaskTime = (task: ProjectTask) => setModal({ kind: 'task', prefill: { projectId: task.projectId, task: task.title, category: task.category, status: workspace.statuses.find(item => item.toLowerCase() === 'done') ?? undefined, taskId: task.id } });
  const timedTaskIds = useMemo(() => new Set(timers.timers.flatMap(timer => (timer.taskId && isRunning(timer) ? [timer.taskId] : []))), [timers.timers]);
  const addSetting = (kind: 'category' | 'status', value: string) => { const values = kind === 'category' ? workspace.categories : workspace.statuses; if (values.some(item => item.toLowerCase() === value.toLowerCase())) { notify('Enter a unique name.', true); return; } data.addSetting(kind, value); notify(`${kind === 'category' ? 'Category' : 'Status'} added.`); };
  // The business rules key off these status names, so they can't be renamed or removed (that would silently switch the rules off).
  const RESERVED_STATUSES = ['done', 'not started', 'in progress'];
  const isReserved = (kind: 'category' | 'status', value: string | undefined) => kind === 'status' && value !== undefined && RESERVED_STATUSES.includes(value.trim().toLowerCase());
  const renameSetting = (kind: 'category' | 'status', index: number, value: string) => { const values = kind === 'category' ? workspace.categories : workspace.statuses; if (isReserved(kind, values[index])) { notify(`"${values[index]}" is used by the app's rules and can't be renamed.`, true); return; } if (kind === 'status' && isReserved(kind, value)) { notify(`"${value}" is reserved for the app's rules.`, true); return; } if (values.some((item, itemIndex) => itemIndex !== index && item.toLowerCase() === value.toLowerCase())) { notify('Use a unique name.', true); return; } data.renameSetting(kind, index, value); notify('Updated existing entries automatically.'); };
  const deleteSetting = (kind: 'category' | 'status', index: number) => { const values = kind === 'category' ? workspace.categories : workspace.statuses; const value = values[index]; if (!value) return; if (isReserved(kind, value)) { notify(`"${value}" is used by the app's rules and can't be deleted.`, true); return; } if (workspace.logs.some(log => (kind === 'category' ? log.category : log.status) === value)) { notify('This value is used by existing tasks and cannot be deleted.', true); return; } if (kind === 'category' && workspace.tasks.some(task => task.category === value)) { notify('This category is used by project board tasks and cannot be deleted.', true); return; } if (values.length <= 1) { notify('Keep at least one option in the list.', true); return; } data.deleteSetting(kind, index); const key = kind === 'category' ? 'categories' : 'statuses'; offerUndo(`Deleted ${kind} "${value}".`, () => { if (latest.current[key].some(item => item.toLowerCase() === value.toLowerCase())) { notify(`"${value}" is already in the list.`, true); return; } try { data.update(current => ({ ...current, [key]: [...current[key].slice(0, index), value, ...current[key].slice(index)] })); notify('Restored.'); } catch (error) { notify(error instanceof Error ? error.message : 'Could not restore.', true); } }); };
  const exportJson = () => { downloadFile(JSON.stringify({ ...workspace, exportedAt: new Date().toISOString() }, null, 2), `intelligile-worklog-backup-${today()}.json`, 'application/json'); notify('Complete backup downloaded.'); };
  const exportCsv = (range: DateRange = EMPTY_RANGE, source: Workspace = workspace) => {
    const scoped = { ...source, logs: source.logs.filter(log => inRange(log.date, range)) };
    if (!scoped.logs.length) { notify('No entries in that date range to export.', true); return; }
    const suffix = range.from || range.to ? `${range.from || 'start'}_to_${range.to || today()}` : today();
    downloadFile(toCsv(scoped, projectName, projectType, monday, date => fmtDate(date, { weekday: 'short' })), `intelligile-daily-log-${suffix}.csv`, 'text/csv;charset=utf-8');
    notify(`Exported ${scoped.logs.length} entr${scoped.logs.length === 1 ? 'y' : 'ies'}${range.from || range.to ? ` (${formatRange(range)})` : ''} as CSV.`);
  };
  const saveReport = (profile: ReportProfile, report: WeeklyReport | MonthlyReport) => { try { data.saveReportProfile(profile); if (reportModal?.kind === 'weekly') data.saveWeeklyReport(week, report as WeeklyReport); else if (reportModal?.kind === 'monthly') data.saveMonthlyReport(month, report as MonthlyReport); setReportModal(null); notify('Report inputs saved.'); } catch (error) { notify(error instanceof Error ? error.message : 'Could not save report inputs.', true); } };
  // A ref guards against a second click in the same tick; state drives the button's busy look.
  const exportingRef = useRef(false); const [exporting, setExporting] = useState(false);
  const runExport = async (build: () => Promise<void>, done: string, failed: string) => { if (exportingRef.current) return; exportingRef.current = true; setExporting(true); try { await build(); notify(done); } catch (error) { notify(error instanceof Error ? error.message : failed, true); } finally { exportingRef.current = false; setExporting(false); } };
  const exportWeekly = () => runExport(() => downloadWeeklyTemplateReport(workspace, week, workspace.reports.weekly[week] ?? emptyWeeklyReport(), workspace.reports.profile, projectName, projectType), 'Weekly PowerPoint report downloaded.', 'Could not create the weekly report.');
  const exportMonthly = () => runExport(() => downloadMonthlyTemplateReport(workspace, month, workspace.reports.monthly[month] ?? emptyMonthlyReport(), workspace.reports.profile, projectName, projectType), 'Monthly Word report downloaded.', 'Could not create the monthly report.');
  const reportActions = (kind: 'weekly' | 'monthly') => <><Button variant="outline" className="h-10" onClick={() => setReportModal({ kind })}>Report inputs</Button><Button variant="outline" className="h-10" disabled={exporting} onClick={kind === 'weekly' ? exportWeekly : exportMonthly}>{exporting ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <CloudDownload data-icon="inline-start" />}{exporting ? 'Preparing…' : 'Download report'}</Button></>;
  const importFile = async (file: File) => { if (file.size > MAX_IMPORT_BYTES) { notify('Import file is too large.', true); return; } try { const text = await file.text(); if (file.name.toLowerCase().endsWith('.json')) { const next = parseJsonBackup(text); setConfirm({ open: true, title: 'Replace your workspace?', body: `Your current ${workspace.logs.length} tasks and ${workspace.projects.length} projects will be replaced by ${next.logs.length} tasks and ${next.projects.length} projects from this backup. This can't be undone, so download a backup first if you might need the current data.`, confirmLabel: 'Replace workspace', onConfirm: () => { data.replaceWorkspace(next); notify('Workspace restored from JSON backup.'); } }); return; } let added = 0; let skipped = 0; data.update(current => { const result = importCsvEntries(current, text, () => crypto.randomUUID()); added = result.added; skipped = result.skipped; return result.workspace; }); notify(`Imported ${added} task${added === 1 ? '' : 's'}${skipped ? `; skipped ${skipped} invalid row${skipped === 1 ? '' : 's'}` : ''}.`, !added); } catch (error) { notify(error instanceof Error ? error.message : 'Could not read file.', true); } };

  const view = !data.hydrated ? <LoadingView /> : page === 'overview' ? <OverviewView workspace={filteredWorkspace} source={workspace} range={overviewRange} setRange={setOverviewRange} defaultRange={overviewDefault} defaultLabel={`${longMonth(month)} (reporting month)`} projectName={projectName} projectType={projectType} go={go} /> : page === 'daily' ? <DailyView workspace={filteredWorkspace} source={workspace} day={day} setDay={setDay} attentionOnly={attentionOnly} setAttentionOnly={setAttentionOnly} onNewEntry={date => setModal({ kind: 'task', date })} projectName={projectName} projectType={projectType} onEdit={id => setModal({ kind: 'task', id })} onDelete={deleteLog} onStatusChange={changeStatus} onStartTimer={startTimerForLog} /> : page === 'weekly' ? <WeeklyView workspace={filteredWorkspace} source={workspace} allProjects={workspace.projects} week={week} setWeek={setWeek} projectName={projectName} projectType={projectType} go={go} reportActions={reportActions('weekly')} onSaveAttendance={attendance => {
    data.saveAttendance(week, attendance);
    notify('Standup attendance saved.');
  }} /> : page === 'monthly' ? <MonthlyView workspace={filteredWorkspace} source={workspace} allProjects={workspace.projects} month={month} setMonth={setMonth} projectName={projectName} projectType={projectType} go={go} reportActions={reportActions('monthly')} /> : page === 'week-plan' || page === 'month-plan' ? <ActionPlanView key={page} kind={page === 'week-plan' ? 'week' : 'month'} period={planPeriod} setPeriod={setPeriod(page)} onSwitchKind={kind => go(kind === 'week' ? 'week-plan' : 'month-plan')} items={workspace.plans[planKey][planPeriod] ?? []} previousItems={workspace.plans[planKey][previousPeriod(page === 'week-plan' ? 'week' : 'month', planPeriod)] ?? []} projects={workspace.projects} projectName={projectName} projectType={projectType} onSave={items => data.savePlan(planKey, planPeriod, items)} onUndo={planUndo(planKey, planPeriod)} notify={planNotify} onRequestRemove={removePlanItem} creating={planCreating} onCloseCreate={() => setPlanCreating(false)} /> : page === 'range' ? <RangeView workspace={filteredWorkspace} source={workspace} allProjects={workspace.projects} range={reportRange} setRange={setReportRange} projectName={projectName} projectType={projectType} go={go} onExport={range => exportCsv(range, filteredWorkspace)} /> : page === 'yearly' ? <YearlyView workspace={filteredWorkspace} source={workspace} allProjects={workspace.projects} year={year} setYear={setYear} projectType={projectType} go={go} /> : page === 'project' ? <ProjectBoardView key={route.projectId} project={workspace.projects.find(project => project.id === route.projectId)} milestones={workspace.milestones} tasks={workspace.tasks} logs={workspace.logs} categories={workspace.categories} timedTaskIds={timedTaskIds}
      creatingTask={taskCreating} onCloseCreateTask={() => setTaskCreating(false)}
      onAddMilestone={input => attempt(() => data.addMilestone(input), 'Could not add the milestone.', `Milestone "${input.name.trim()}" added.`)} onEditMilestone={(id, change) => attempt(() => data.editMilestone(id, change), 'Could not save the milestone.', 'Milestone saved.')}
      onMoveMilestone={(id, step) => attempt(() => data.moveMilestone(id, step), 'Could not move the milestone.')} onRequestDeleteMilestone={deleteMilestone}
      onAddTask={input => attempt(() => data.addTask(input), 'Could not add the task.', `Task "${input.title.trim()}" added.`)} onEditTask={(id, input) => attempt(() => data.editTask(id, input), 'Could not save the task.', 'Task saved.')}
      onSetStatus={(id, status) => attempt(() => data.setTaskStatus(id, status), 'Could not change the status.')} onMoveTask={(id, milestoneId, index) => attempt(() => data.moveTask(id, milestoneId, index), 'Could not move the task.')}
      onRequestDeleteTask={deleteTask} onStart={startTask} onLogTime={logTaskTime} /> : page === 'projects' ? <ProjectsView workspace={filteredWorkspace} source={workspace} onAdd={() => setModal({ kind: 'project' })} onEdit={id => setModal({ kind: 'project', id })} onDelete={deleteProject} /> : page === 'trash' ? <RecycleBinView items={workspace.trash} onRestore={item => restoreFromBin(item.id)} /> : page === 'settings' ? <SettingsView onRestartTour={() => { resetOnboarding(); setTourOpen(true); }} workspace={workspace} onAdd={addSetting} onRename={renameSetting} onDelete={deleteSetting} onExportJson={exportJson} onExportCsv={exportCsv} onImport={importFile} onReset={() => setConfirm({ open: true, title: 'Reset the workspace?', body: 'All projects, tasks, reports, action plans, profile details, categories, and statuses will be removed. The default category and status choices will then be restored. This can\'t be undone, so download a backup first if you might need your data.', confirmLabel: 'Reset workspace', onConfirm: () => { data.reset(); notify('Workspace reset to a clean state.'); } })} /> : <GuideView />;
  const sidebar = (mobile: boolean) => <Sidebar page={page} collapsed={collapsed} mobile={mobile} trashCount={data.hydrated ? workspace.trash.length : undefined} logCount={data.hydrated ? dailyCount : undefined} onToggleCollapsed={toggleCollapsed} />;
  // An unknown URL renders the 404 page (app/not-found.tsx) from this same layout; don't draw the app behind it.
  if (!parsePath(pathname)) return null;
  const printedOn = data.hydrated ? fmtDate(today(), { month: 'long', day: 'numeric', year: 'numeric' }) : '';
  return <div className="flex min-h-screen bg-background">
    <nav aria-label="Main navigation" className="no-print md:w-[var(--wl-sidebar-width)] md:shrink-0 md:transition-[width] md:duration-200 md:ease-out">
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" showCloseButton={false} className="data-[side=left]:w-[16.25rem] data-[side=left]:sm:max-w-[16.25rem] gap-0 border-0 p-0 md:hidden">
          <SheetTitle className="sr-only">Navigation</SheetTitle><SheetDescription className="sr-only">Pages of your work log</SheetDescription>
          {sidebar(true)}
        </SheetContent>
      </Sheet>
      <div className="fixed inset-y-0 left-0 z-30 hidden w-[var(--wl-sidebar-width)] overflow-x-hidden border-r border-[var(--wl-nav-border)] transition-[width] duration-200 ease-out md:block">{sidebar(false)}</div>
    </nav>
    <main className="min-w-0 flex-1">
      <header className="no-print sticky top-0 z-20 border-b" style={{ background: 'var(--wl-appbar-bg)', backdropFilter: 'var(--wl-appbar-filter)' }}>
        <div className="flex min-h-(--wl-header-h) items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button variant="ghost" size="icon-lg" className="md:hidden" onClick={() => setDrawerOpen(true)} aria-label="Open navigation" data-tour="menu-button" aria-expanded={drawerOpen}><Menu /></Button>
            <p className="sr-only">{SECTIONS[page]}</p>
          </div>
          <div className="flex items-center gap-2">
            <p className="hidden text-sm text-muted-foreground lg:block">{printedOn || null}</p>
            {data.hydrated && timers.hydrated && <span data-tour="timers" className="inline-flex"><TimerControls timers={timers.timers} now={timers.now} projects={workspace.projects} categories={workspace.categories} projectName={projectName} draft={timerDraft} onDraftChange={setTimerDraft} onStart={startTimer} onPause={timers.pause} onResume={timers.resume} onFinish={finishTimer} onDiscard={discardTimer} /></span>}
            {appUpdate.update && <Button variant="outline" size="sm" disabled={appUpdate.installing} onClick={() => void appUpdate.install(appUpdate.update!)} aria-label={`Install version ${appUpdate.update.version} and restart`} className="border-primary text-primary"><Download data-icon="inline-start" /><span className="hidden sm:inline">{appUpdate.installing ? 'Updating…' : `Update to ${appUpdate.update.version}`}</span></Button>}
            <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-lg" onClick={toggleColorMode} aria-label="Switch between light and dark mode"><Moon className="dark:hidden" /><Sun className="hidden dark:block" /></Button></TooltipTrigger><TooltipContent>Switch light / dark mode</TooltipContent></Tooltip>
            {primary && <Button variant="mint" data-tour="primary-action" onClick={primary.open} className="hidden sm:inline-flex"><Plus data-icon="inline-start" />{primary.label}</Button>}
          </div>
        </div>
      </header>
      <div data-page-container aria-busy={!data.hydrated} className="mx-auto w-full max-w-[96rem] px-4 pt-4 pb-24 sm:px-6 sm:pb-6 md:pt-6 md:pb-8">
        {/* Printed pages carry the logo, the report name and when they were printed. */}
        <div className="print-only mb-6 border-b pb-3"><div className="flex items-end justify-between">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/intelligile-logo.png" alt="Intelligile" width={1055} height={424} className="block h-auto w-[7.5rem]" /><span className="text-xs text-muted-foreground">{TITLES[page]} · printed {printedOn}</span></div></div>
        <WorkFilterContext.Provider value={{ facets: pageFacets, filters, options, setFilter, clearFilters }}>{view}</WorkFilterContext.Provider>
      </div>
      {primary && <Button variant="mint" aria-label={primary.label} onClick={primary.open} className="no-print fixed right-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-40 size-14 rounded-full shadow-lg sm:hidden"><Plus className="size-6" /></Button>}
    </main>
    {modal?.kind === 'task' && <TaskModal key={modal.id ?? modal.prefill?.taskId ?? 'new'} log={selectedLog} defaultDate={modal.date} prefill={modal.prefill} initialStatus={modal.status} projects={workspace.projects} categories={workspace.categories} statuses={workspace.statuses} suggestCode={suggestCode} onCreateProject={(input, onCreated) => saveProject(input, onCreated)} onClose={() => setModal(null)} onSave={saveLog} />}
    {modal?.kind === 'project' && <ProjectModal project={selectedProject} projects={workspace.projects} suggestCode={suggestCode} onClose={() => setModal(null)} onSave={input => { const problem = saveProject(input); if (!problem) setModal(null); return problem; }} />}
    {data.hydrated && !tourOpen && orphans.length > 0 && orphanKey !== orphansDeferred && <MissingProjectsDialog orphans={orphans} projects={workspace.projects} trash={workspace.trash} suggestCode={suggestCode} onCreate={createMissingProject} onLink={linkMissingProject} onRestore={restoreFromBin} onLater={() => setOrphansDeferred(orphanKey)} />}
    {tourOpen && !!parsePath(pathname) && <OnboardingTour onClose={closeTour} onNavigate={go} />}
    {reportModal?.kind === 'weekly' && <ReportDataModal key={`weekly-${week}`} fromPlan={{ actions: planToActions(workspace.plans.weekly[week] ?? [], projectName, today(), 'review'), nextActions: planToActions(workspace.plans.weekly[addDays(week, 7)] ?? [], projectName, today(), 'next') }} mode="weekly" periodLabel={`Week of ${fmtDate(week, { month: 'short', day: 'numeric', year: 'numeric' })}`} profile={workspace.reports.profile} weekly={workspace.reports.weekly[week] ?? emptyWeeklyReport()} onClose={() => setReportModal(null)} onSave={saveReport} />}
    {reportModal?.kind === 'monthly' && <ReportDataModal key={`monthly-${month}`} fromPlan={{ priorities: planToPriorities(workspace.plans.monthly[nextPeriod('month', month)] ?? [], projectName) }} mode="monthly" periodLabel={longMonth(month)} profile={workspace.reports.profile} monthly={workspace.reports.monthly[month] ?? emptyMonthlyReport()} onClose={() => setReportModal(null)} onSave={saveReport} />}
    <ConfirmDeleteDialog request={deleting} onClose={() => setDeleting(current => ({ ...current, open: false }))} />
    <AlertDialog open={confirm.open} onOpenChange={open => { if (!open) setConfirm(current => ({ ...current, open: false })); }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>{confirm.title}</AlertDialogTitle><AlertDialogDescription>{confirm.body}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel autoFocus>Cancel</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={() => confirm.onConfirm()}>{confirm.confirmLabel}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}

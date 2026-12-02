'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, AppBar, Avatar, Box, Button, Card, CardContent, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, Drawer, Fab, Grid, IconButton, InputAdornment, LinearProgress, List, ListItemButton,
  ListItemIcon, ListItemText, MenuItem, Paper, Select, Skeleton, Snackbar, Stack, Tab, Tabs, TextField, Toolbar, Tooltip, Typography, useMediaQuery, useTheme
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import PrintRoundedIcon from '@mui/icons-material/PrintRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import CloudDownloadRoundedIcon from '@mui/icons-material/CloudDownloadRounded';
import CloudUploadRoundedIcon from '@mui/icons-material/CloudUploadRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import FolderOpenRoundedIcon from '@mui/icons-material/FolderOpenRounded';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ListAltRoundedIcon from '@mui/icons-material/ListAltRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import ReportProblemRoundedIcon from '@mui/icons-material/ReportProblemRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import TimelineRoundedIcon from '@mui/icons-material/TimelineRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import { useColorMode } from '@/components/providers/AppProviders';
import { DARK_SELECTOR, SIDEBAR_COLLAPSED_SELECTOR, SIDEBAR_RAIL_MEDIA, SIDEBAR_STORAGE_KEY } from '@/components/providers/preferences';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { IsoDatePicker } from './IsoDatePicker';
import { SECTIONS, TITLES, dailyAttentionHref, hrefFor, parsePath, type Page, type PeriodPage } from '../routes';
import { ActionPlanView } from './ActionPlanView';
import { PeriodStepper } from './PeriodStepper';
import { nextPeriod, planToActions, planToPriorities, previousPeriod } from '../lib/plans';
import { PlanReportPanel } from './PlanReportPanel';
import ChecklistRoundedIcon from '@mui/icons-material/ChecklistRounded';
import TodayRoundedIcon from '@mui/icons-material/TodayRounded';
import { ReportDataModal } from './ReportDataModal';
import { DateRangeInput } from './DateRangeInput';
import { StatusChip } from './StatusChip';
import { FilterValue, WorkFilterBar, WorkFilterContext, useWorkFilters, type ExtraFilter } from './WorkFilters';
import { OnboardingTour } from './OnboardingTour';
import { ProjectModal, TaskModal } from './EntryDialogs';
import { RecycleBinView } from './RecycleBinView';
import DeleteSweepRoundedIcon from '@mui/icons-material/DeleteSweepRounded';
import { outputRequired } from '../lib/logRules';
import { countsTowardHours, isDone, isNotStarted, loggedHours, sumHours } from '../lib/hours';
import { nextProjectCode } from '../lib/projectCode';
import { isOnboardingComplete, markOnboardingComplete, resetOnboarding } from '../lib/onboarding';
import { SortableTable, type SortableColumn } from './SortableTable';
import { PeriodSummaryTable, ProjectHoursTable } from './ReportTables';
import { StandupAttendance } from './StandupAttendance';
import { filterWorkspace, workFilterOptions, type WorkFacet, type WorkFilters } from '../lib/workFilters';
import { ChartPanel, EmptyState, PageHeading, Panel } from './ui';
import { TimerControls } from './TimerControls';
import { useTimers } from '../hooks/useTimers';
import { MIN_LOGGABLE_MS, elapsed, isRunning, timerToLog, type Timer, type TimerInput } from '../lib/timers';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import { CountLines, HoursColumns, RankedBars, ShareDonut, StackedColumns, type StackSeries } from './ReportCharts';
import { OTHER_COLOR, colorAt, foldSlices, type Slice } from '../lib/chartData';
import { EMPTY_RANGE, inRange, type DateRange } from '../lib/dateRange';
import { DEFAULT_CATEGORIES, DEFAULT_STATUSES, PROJECT_CODE_MAX, PROJECT_TYPES, type MonthlyReport, type PlanItem, type Project, type ProjectType, type PersonalAttendance, type ReportProfile, type WeeklyReport, type WorkLog, type Workspace } from '../model';
import { useWorkspace } from '../hooks/useWorkspace';
import { addDays, fmtDate, formatNumber, longMonth, monday, monthMondays, reportMonth, reportYear, today } from '../lib/date';
import { MAX_IMPORT_BYTES, normalizeImportedDate, parseCsv, parseJsonBackup, toCsv } from '../lib/export';
import { emptyMonthlyReport, emptyWeeklyReport, getPersonalAttendance } from '../lib/reports';
import { downloadMonthlyTemplateReport, downloadWeeklyTemplateReport } from '../lib/template-export';

// `date` pre-fills a new entry (the day being viewed in the daily log).
// `status` opens an existing entry with that status already chosen (a change attempted from the table).
type Modal = { kind: 'task' | 'project'; id?: string; date?: string; status?: string } | null;
type ReportModal = { kind: 'weekly' | 'monthly' } | null;
// Kept after closing so the dialog's text doesn't blank out during its exit transition.
type Confirm = { open: boolean; title: string; body: string; confirmLabel: string; onConfirm: () => void };
const NAV = [{ id: 'overview', label: 'Overview', icon: GridViewRoundedIcon }, { id: 'daily', label: 'Daily log', icon: ListAltRoundedIcon }, { id: 'week-plan', label: 'Action plans', icon: ChecklistRoundedIcon, also: ['month-plan'] }, { id: 'weekly', label: 'Reports', icon: AssessmentRoundedIcon, also: ['monthly', 'yearly'] }] as const;
const MANAGE = [{ id: 'projects', label: 'Projects', icon: FolderOpenRoundedIcon }, { id: 'trash', label: 'Recycle Bin', icon: DeleteSweepRoundedIcon }, { id: 'settings', label: 'Settings & data', icon: SettingsRoundedIcon }, { id: 'guide', label: 'How it works', icon: HelpOutlineRoundedIcon }] as const;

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
const attentionRowSx = { bgcolor: 'var(--wl-chip-hold-bg)' };
const sortedLogs = (logs: WorkLog[]) => [...logs].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
const iconSx = { fontSize: 20 };
// Row and card actions: 20px icon + 10px padding each side = 40px target, kept 8px apart (Fitts, WCAG 2.5.8).
const actionButtonSx = { p: 1.25 };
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

function StatCard({ title, value, foot, icon: Icon }: { title: string; value: string | number; foot: string; icon: typeof TimelineRoundedIcon }) { return <Card sx={{ height: '100%' }}><CardContent><Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="body2" color="text.secondary" fontWeight={700}>{title}</Typography><Avatar sx={{ bgcolor: 'var(--wl-tint-success)', color: 'success.main', width: 34, height: 34, display: { xs: 'none', sm: 'flex' } }}><Icon sx={{ fontSize: 19 }} /></Avatar></Stack><Typography variant="h4" sx={{ mt: 1, fontWeight: 900, fontSize: { xs: '1.75rem', sm: '2.125rem' } }}>{value}</Typography><Typography variant="caption" color="text.secondary">{foot}</Typography></CardContent></Card>; }

function MetricSummary({ logs }: { logs: WorkLog[] }) { const days = countDays(logs); return <Grid container spacing={2} sx={{ mb: 2.5 }}>{[["Total hours", `${formatNumber(totalHours(logs))}h`, 'For this reporting period', TimelineRoundedIcon], ["Tasks logged", logs.length, 'Daily work entries', ListAltRoundedIcon], ["Outputs delivered", countOutputs(logs), 'Entries with a deliverable', CheckCircleOutlineRoundedIcon], ["Days worked", days, `${formatNumber(days ? totalHours(logs) / days : 0)}h average per day`, CalendarMonthRoundedIcon]].map(([title, value, foot, Icon]) => <Grid key={String(title)} size={{ xs: 6, lg: 3 }}><StatCard title={String(title)} value={value as string | number} foot={String(foot)} icon={Icon as typeof TimelineRoundedIcon} /></Grid>)}</Grid>; }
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
    { key: 'date', label: 'Date', value: log => log.date, cellProps: { sx: { whiteSpace: 'nowrap' } }, render: log => <>
      <Stack direction="row" spacing={.5} alignItems="center">
        {needsAttention(log) && <ReportProblemRoundedIcon titleAccess="Needs attention" sx={{ fontSize: 15, color: 'var(--wl-chip-hold-fg)' }} />}
        <Typography variant="caption" color="text.primary" fontWeight={700}>{fmtDate(log.date, { weekday: 'short' })}</Typography>
      </Stack>
      <Typography variant="caption" display="block" color="text.secondary">{fmtDate(log.date)}</Typography>
    </> },
    { key: 'task', label: 'Task description', value: log => log.task, cellProps: { sx: { minWidth: 160 } }, render: log => <>
      <Typography variant="body2" fontWeight={800}>{log.task}</Typography>
      {log.notes && <Stack direction="row" spacing={.5} alignItems="center" sx={{ mt: .5 }}>
        <InfoOutlinedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
        <Typography variant="caption" color="text.secondary" noWrap>{log.notes}</Typography>
      </Stack>}
    </> },
    { key: 'project', label: 'Project', value: log => projectName(log.projectId), cellProps: { sx: { minWidth: 120, maxWidth: 190 } }, render: log =>
      <FilterValue facet="project" value={log.projectId}><Typography component="span" variant="body2" fontWeight={700}>{projectName(log.projectId)}</Typography></FilterValue> },
    { key: 'category', label: 'Category', value: log => log.category, cellProps: { sx: { minWidth: 120, maxWidth: 190 } }, render: log =>
      <FilterValue facet="category" value={log.category}><Typography variant="caption">{log.category}</Typography></FilterValue> },
    { key: 'hours', label: 'Hours', value: log => log.hours, render: log => countsTowardHours(log) ? <Typography fontWeight={800}>{formatNumber(log.hours)}h</Typography> : <><Typography fontWeight={800} color="text.secondary">{formatNumber(log.hours)}h</Typography><Typography variant="caption" color="text.secondary" display="block">Not counted</Typography></> },
    { key: 'status', label: 'Status', value: log => log.status, render: log =>
      statuses && onStatusChange ? <Stack direction="row" alignItems="center" spacing={.5}>
        <Select size="small" variant="standard" disableUnderline value={log.status}
          onChange={event => onStatusChange(log.id, event.target.value)} renderValue={value => <StatusChip label={value} />}
          inputProps={{ 'aria-label': `Status of "${log.task}"` }}
          sx={{ '& .MuiSelect-select': { py: .25, display: 'flex', alignItems: 'center' } }}>
          {(statuses.includes(log.status) ? statuses : [log.status, ...statuses]).map(item => <MenuItem value={item} key={item}><StatusChip label={item} /></MenuItem>)}
        </Select>
        <Box className="no-print"><FilterValue facet="status" value={log.status}><FilterAltOutlinedIcon sx={{ fontSize: 18, mx: .5 }} /></FilterValue></Box>
      </Stack> : <FilterValue facet="status" value={log.status}><StatusChip label={log.status} /></FilterValue> },
    { key: 'output', label: 'Output', value: log => log.output, cellProps: { sx: { maxWidth: 180 } }, render: log =>
      <Typography variant="caption">{log.output || '—'}</Typography> },
  ];
  if (actions) columns.push({
    key: 'actions', label: 'Actions', cellProps: { align: 'right', className: 'no-print' }, render: log =>
      <Stack direction="row" spacing={1} justifyContent="flex-end">
        {onStartTimer && <Tooltip title="Start a timer for this task"><IconButton aria-label={`Start a timer for "${log.task}"`} sx={actionButtonSx} onClick={() => onStartTimer(log)}><PlayArrowRoundedIcon sx={iconSx} /></IconButton></Tooltip>}
        <Tooltip title="Edit"><IconButton aria-label={`Edit "${log.task}"`} sx={actionButtonSx} onClick={() => onEdit?.(log.id)}><EditRoundedIcon sx={iconSx} /></IconButton></Tooltip>
        <Tooltip title="Delete"><IconButton aria-label={`Delete "${log.task}"`} color="error" sx={actionButtonSx} onClick={() => onDelete?.(log.id)}><DeleteOutlineRoundedIcon sx={iconSx} /></IconButton></Tooltip>
      </Stack>
  });
  if (!logs.length) return <EmptyState title="No matching entries" description="Add a daily task or adjust your filters to see activity." />;
  return <SortableTable label="Work entries" rows={logs} columns={columns} rowKey={log => log.id}
    initialSort={{ key: 'date', direction: 'desc' }} rowSx={log => needsAttention(log) ? attentionRowSx : undefined} />;
}

function ProjectBars({ logs, projects }: { logs: WorkLog[]; projects: Project[] }) { const rows = projects.map(project => [project, totalFor(logs, log => log.projectId === project.id)] as [Project, number]).filter(([, hours]) => hours > 0).sort((a, b) => b[1] - a[1]).slice(0, 6); if (!rows.length) return <EmptyState title="No project hours yet" description="Your project breakdown appears as you log work." icon={FolderOpenRoundedIcon} />; const total = totalHours(logs); return <Stack spacing={2.5}>{rows.map(([project, hours]) => <Box key={project.id}><Stack direction="row" justifyContent="space-between" spacing={2} sx={{ mb: .75 }}><FilterValue facet="project" value={project.id}><Typography component="span" variant="body2" fontWeight={700}>{project.name}</Typography></FilterValue><Typography variant="body2" fontWeight={800} whiteSpace="nowrap">{formatNumber(hours)}h <Typography component="span" variant="caption" color="text.secondary">({total ? Math.round(hours / total * 100) : 0}%)</Typography></Typography></Stack><LinearProgress variant="determinate" value={total ? hours / total * 100 : 0} sx={{ height: 8, borderRadius: 99, bgcolor: 'background.default', '& .MuiLinearProgress-bar': { bgcolor: 'var(--wl-bar-project)', borderRadius: 99 } }} /></Box>)}<Divider /><Typography variant="caption" color="text.secondary">{formatNumber(total)} total hours across {rows.length} active project{rows.length !== 1 ? 's' : ''}</Typography></Stack>; }


// Shown until the saved workspace is read from this browser. The server can't know it, so it renders shapes, not
// sample data that would then visibly swap (and briefly show someone else's tasks).
function LoadingView() { const block = (height: number) => <Skeleton variant="rounded" height={height} sx={{ borderRadius: 3 }} />; return <Box role="status" aria-label="Loading your workspace"><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'flex-end' }} spacing={2} sx={{ mb: 3 }}><Box flex={1}><Skeleton variant="text" sx={{ fontSize: '2.125rem', maxWidth: 420 }} /><Skeleton variant="text" sx={{ fontSize: '0.9375rem', maxWidth: 520 }} /></Box><Skeleton variant="rounded" width={120} height={32} sx={{ borderRadius: 99 }} /></Stack><Grid container spacing={2.5} sx={{ mb: 2.5 }}><Grid size={{ xs: 12, lg: 5 }} sx={{ order: { lg: 2 } }}>{block(180)}</Grid><Grid size={{ xs: 12, lg: 7 }} sx={{ order: { lg: 1 } }}><Grid container spacing={2.5}>{[0, 1, 2, 3].map(index => <Grid key={index} size={{ xs: 6 }}>{block(128)}</Grid>)}</Grid></Grid></Grid><Grid container spacing={2.5} sx={{ mb: 2.5 }}><Grid size={{ xs: 12, lg: 7 }}>{block(360)}</Grid><Grid size={{ xs: 12, lg: 5 }}>{block(360)}</Grid></Grid>{block(300)}</Box>; }

// What still needs action leads the overview, beside the month's numbers, so it's seen without scrolling.
function AttentionPanel({ pending, projectName }: { pending: WorkLog[]; projectName: (id: string) => string }) {
  if (!pending.length) return <Panel><Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 2.5, height: '100%' }}><Avatar sx={{ bgcolor: 'var(--wl-chip-done-bg)', color: 'var(--wl-chip-done-fg)', width: 38, height: 38 }}><CheckCircleOutlineRoundedIcon sx={{ fontSize: 21 }} /></Avatar><Box><Typography variant="subtitle1" fontWeight={800}>All clear</Typography><Typography variant="body2" color="text.secondary">Nothing in progress or on hold this month.</Typography></Box></Stack></Panel>;
  return <Paper variant="outlined" component="section" aria-labelledby="attention-title" sx={{ borderRadius: 3, display: 'flex', flexDirection: 'column', borderColor: 'var(--wl-chip-hold-fg)', bgcolor: 'var(--wl-chip-hold-bg)', overflow: 'hidden' }}>
    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ px: 2.5, pt: 2, pb: 1.25 }}><ReportProblemRoundedIcon sx={{ color: 'var(--wl-chip-hold-fg)' }} /><Typography id="attention-title" variant="h6" sx={{ flex: 1 }}>Needs your attention</Typography><Chip size="small" label={pending.length} sx={{ fontWeight: 800, bgcolor: 'var(--wl-chip-hold-fg)', color: 'background.paper' }} /></Stack>
    <Typography variant="caption" color="text.secondary" sx={{ px: 2.5, mt: -.75, mb: 1 }}>In progress or on hold this month</Typography>
    <Stack spacing={.75} sx={{ px: 1.5, pb: 1.5, flex: 1, minHeight: 0, maxHeight: 236, overflowY: 'auto', overscrollBehaviorY: 'contain' }}>{pending.map(log => <Stack key={log.id} direction="row" alignItems="center" spacing={1.5} sx={{ px: 1.25, py: 1, borderRadius: 2, bgcolor: 'background.paper' }}><Box flex={1} minWidth={0}><Typography variant="body2" fontWeight={800} noWrap>{log.task}</Typography><Typography variant="caption" color="text.secondary" noWrap component="p"><FilterValue facet="project" value={log.projectId}>{projectName(log.projectId)}</FilterValue> · {fmtDate(log.date, { month: 'short', day: 'numeric' })}</Typography></Box><StatusChip label={log.status} /><Typography variant="body2" fontWeight={800} sx={{ minWidth: 36, textAlign: 'right' }}>{formatNumber(log.hours)}h</Typography></Stack>)}</Stack>
    <Box sx={{ px: 1.5, pb: 1.25 }}><Button size="small" endIcon={<ArrowForwardRoundedIcon />} component={Link} href={dailyAttentionHref()}>Update in daily log</Button></Box>
  </Paper>;
}

function OverviewView({ workspace, month, projectName, projectType, go }: { workspace: ReturnType<typeof useWorkspace>['workspace']; month: string; projectName: (id: string) => string; projectType: (id: string) => string; go: (page: Page) => void }) {
  const logs = workspace.logs.filter(log => reportMonth(log.date) === month);
  const pending = sortedLogs(logs.filter(needsAttention));
  const recent = sortedLogs(workspace.logs).slice(0, 5);
  const weeks = monthMondays(month).map((week, index) => ({ week, index: index + 1, logs: workspace.logs.filter(log => monday(log.date) === week) }));
  const days = countDays(logs);
  const stats: [string, string | number, string, typeof TimelineRoundedIcon][] = [['Total hours', `${formatNumber(totalHours(logs))}h`, 'Logged for the selected month', TimelineRoundedIcon], ['Tasks logged', logs.length, 'For the selected month', ListAltRoundedIcon], ['Outputs delivered', countOutputs(logs), 'Entries with a deliverable', CheckCircleOutlineRoundedIcon], ['Days worked', days, `${formatNumber(days ? totalHours(logs) / days : 0)}h average per day`, CalendarMonthRoundedIcon]];
  // Attention comes first in the DOM (first on phones, first for screen readers) and sits right of the stats on wide screens.
  return <><PageHeading title="A clearer view of your work." subtitle="Track what you did, where your time went, and what you delivered." action={<Chip label={longMonth(month)} color="success" variant="outlined" />} />
    <WorkFilterBar />
    <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
      <Grid size={{ xs: 12, lg: 5 }} sx={{ order: { lg: 2 } }}><AttentionPanel pending={pending} projectName={projectName} /></Grid>
      <Grid size={{ xs: 12, lg: 7 }} sx={{ order: { lg: 1 } }}><Grid container spacing={2.5} sx={{ height: '100%' }}>{stats.map(([title, value, foot, Icon]) => <Grid key={title} size={{ xs: 6 }}><StatCard title={title} value={value} foot={foot} icon={Icon} /></Grid>)}</Grid></Grid>
    </Grid>
    <Grid container spacing={2.5} sx={{ mb: 2.5 }}><Grid size={{ xs: 12, lg: 7 }}><ChartPanel title="Hours across the month" caption="Each week belongs to the month of its Monday" action={<Button size="small" endIcon={<ArrowForwardRoundedIcon />} onClick={() => go('monthly')} sx={{ flexShrink: 0 }}>Monthly report</Button>}><StackedColumns filter="type" buckets={weeks.map(week => `Week ${week.index}`)} series={typeSeries(weeks.map(week => week.logs), projectType)} height={250} /></ChartPanel></Grid><Grid size={{ xs: 12, lg: 5 }}><ChartPanel title="Time by project" caption="Your project effort, ranked by hours" action={<Button size="small" endIcon={<ArrowForwardRoundedIcon />} onClick={() => go('projects')} sx={{ flexShrink: 0 }}>All projects</Button>}><ProjectBars logs={logs} projects={workspace.projects} /></ChartPanel></Grid></Grid>
    <Panel><Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2.5, pb: 1.5 }}><Box><Typography variant="h6">Recent activity</Typography><Typography variant="caption" color="text.secondary">Latest tasks from your daily log</Typography></Box><Button size="small" endIcon={<ArrowForwardRoundedIcon />} onClick={() => go('daily')}>Open log</Button></Stack><LogTable logs={recent} projectName={projectName} actions={false} /></Panel></>;
}

// Shows one day at a time (‹ › to step back through earlier days). A date range or "needs attention" widens the view.
function DailyView({ workspace, day, setDay, attentionOnly, setAttentionOnly, onNewEntry, projectName, onEdit, onDelete, onStatusChange, onStartTimer }: { workspace: ReturnType<typeof useWorkspace>['workspace']; day: string; setDay: (value: string) => void; attentionOnly: boolean; setAttentionOnly: (value: boolean) => void; onNewEntry: (date: string) => void; projectName: (id: string) => string; onEdit: (id: string) => void; onDelete: (id: string) => void; onStatusChange: (id: string, status: string) => void; onStartTimer: (log: WorkLog) => void }) { const [search, setSearch] = useState(''); const hasWorkFilters = Object.values(useWorkFilters()?.filters ?? {}).some(Boolean); const [range, setRange] = useState<DateRange>(EMPTY_RANGE); const attentionCount = workspace.logs.filter(needsAttention).length; const dayMode = !range.from && !range.to && !attentionOnly; const isToday = day === today(); const filtered = sortedLogs(workspace.logs).filter(log => (!dayMode || log.date === day) && (!attentionOnly || needsAttention(log)) && inRange(log.date, range) && (!search || [log.task, log.output, log.notes, log.category, projectName(log.projectId)].join(' ').toLowerCase().includes(search.toLowerCase()))); return <><PageHeading title="Daily work log" subtitle="One entry per task. Your date, day, week and project type are handled automatically." /><WorkFilterBar extra={[...(search.trim() ? [{ label: `Search: ${search.trim()}`, onClear: () => setSearch('') }] : []), ...(range.from || range.to ? [{ label: 'Date range', onClear: () => setRange(EMPTY_RANGE) }] : []), ...(attentionOnly ? [{ label: 'Needs attention', onClear: () => setAttentionOnly(false) }] : [])] satisfies ExtraFilter[]}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
        <TextField fullWidth label="Search entries" placeholder="Tasks, notes, deliverables…" value={search} onChange={event => setSearch(event.target.value)}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon color="disabled" /></InputAdornment> } }} />
        <DateRangeInput value={range} onChange={setRange} />
        <Button color="inherit" disabled={!search && !range.from && !range.to && !attentionOnly}
          onClick={() => { setSearch(''); setRange(EMPTY_RANGE); setAttentionOnly(false); }} sx={{ whiteSpace: 'nowrap' }}>Reset log view</Button>
      </Stack>
    </WorkFilterBar>{attentionCount > 0 && <Paper variant="outlined" role="status" sx={{ mb: 2, px: 2, py: 1.25, borderRadius: 3, borderColor: 'var(--wl-chip-hold-fg)', bgcolor: 'var(--wl-chip-hold-bg)' }}><Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between"><Stack direction="row" spacing={1.25} alignItems="center"><ReportProblemRoundedIcon sx={{ color: 'var(--wl-chip-hold-fg)' }} /><Typography variant="body2"><b>{attentionCount} task{attentionCount === 1 ? ' needs' : 's need'} your attention</b> <Typography component="span" variant="inherit" color="text.secondary">· in progress or on hold, highlighted in amber</Typography></Typography></Stack>{!attentionOnly && <Button className="no-print" size="small" variant="outlined" color="inherit" onClick={() => setAttentionOnly(true)} sx={{ flexShrink: 0 }}>Show them all</Button>}</Stack></Paper>}<Panel><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1} sx={{ p: 2.5, pb: 1.5 }}>{dayMode ? <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 1, md: 2 }} alignItems={{ md: 'center' }}><PeriodStepper unit="day" onPrevious={() => setDay(addDays(day, -1))} onNext={() => setDay(addDays(day, 1))} nextDisabled={day >= today()} onCurrent={isToday ? undefined : () => setDay(today())} currentLabel="Today"><IsoDatePicker label="Day" value={day} onChange={setDay} width={180} /></PeriodStepper><Box><Typography variant="h6">{isToday ? 'Today' : day === addDays(today(), -1) ? 'Yesterday' : fmtDate(day, { weekday: 'long' })}</Typography><Typography variant="caption" color="text.secondary">{fmtDate(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} · {filtered.length} task{filtered.length === 1 ? '' : 's'}</Typography></Box></Stack> : <Stack direction="row" spacing={1.5} alignItems="center"><Box><Typography variant="h6">{attentionOnly ? 'Needs your attention' : 'Entries in range'}</Typography><Typography variant="caption" color="text.secondary">{filtered.length} task{filtered.length === 1 ? '' : 's'} matching your filters</Typography></Box><Button size="small" onClick={() => { setRange(EMPTY_RANGE); setAttentionOnly(false); }}>Back to day view</Button></Stack>}<Typography variant="body2" color="text.secondary"><Typography component="span" variant="inherit" fontWeight={600}>{formatNumber(totalHours(filtered))}h</Typography> logged · {countOutputs(filtered)} outputs</Typography></Stack>{dayMode && !filtered.length ? <EmptyState sx={{ borderTop: 1, borderColor: 'divider' }} icon={TodayRoundedIcon} title={search || hasWorkFilters ? 'No matching entries on this day' : `Nothing logged ${isToday ? 'today' : 'on this day'} yet`} description="Use the arrows to look at earlier days, or log work for this one." action={<Button variant="outlined" startIcon={<AddRoundedIcon />} onClick={() => onNewEntry(day)}>Log work for {isToday ? 'today' : fmtDate(day, { month: 'short', day: 'numeric' })}</Button>} /> : attentionOnly && !attentionCount ? <EmptyState
        sx={{ borderTop: 1, borderColor: 'divider' }} icon={CheckCircleOutlineRoundedIcon}
        title="No tasks need your attention" description={hasWorkFilters ? 'No in-progress or on-hold tasks match your work filters.' : 'You have no tasks in progress or on hold.'} />
      : <LogTable logs={filtered} projectName={projectName} onEdit={onEdit} onDelete={onDelete} statuses={workspace.statuses} onStatusChange={onStatusChange} onStartTimer={onStartTimer} />}</Panel></>; }

function ReportControls({ page, period, setPeriod, go, actions }: { page: 'weekly' | 'monthly' | 'yearly'; period: string | number; setPeriod: (value: string) => void; go: (page: Page) => void; actions?: React.ReactNode }) { return <><Typography className="print-only" variant="h6" component="p" sx={{ mb: 2 }}>{page === 'weekly' ? `Week of ${fmtDate(String(period), { month: 'long', day: 'numeric', year: 'numeric' })}` : page === 'monthly' ? longMonth(String(period)) : String(period)}</Typography><Stack className="no-print" direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap spacing={1.5} sx={{ mb: 2.5 }}><Tabs value={page} onChange={(_, value) => go(value)} sx={{ flexShrink: 0 }}><Tab value="weekly" label="Weekly" /><Tab value="monthly" label="Monthly" /><Tab value="yearly" label="Yearly" /></Tabs><Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">{page === 'weekly' ? <IsoDatePicker label="Week of" value={String(period)} onChange={setPeriod} weekNumbers width={180} /> : page === 'monthly' ? <IsoDatePicker granularity="month" label="Month" value={String(period)} onChange={setPeriod} width={180} /> : <IsoDatePicker granularity="year" label="Year" value={String(period)} onChange={setPeriod} width={130} />}{actions}<Button variant="outlined" startIcon={<PrintRoundedIcon />} onClick={() => window.print()}>Print</Button></Stack></Stack></>; }

type ReportViewProps = {
  workspace: Workspace;
  allProjects: Project[];
  projectType: (id: string) => string;
  go: (page: Page) => void;
};

function WeeklyView({ workspace, allProjects, week, setWeek, projectName, projectType, go, reportActions, onSaveAttendance }: ReportViewProps & {
  week: string;
  setWeek: (value: string) => void;
  projectName: (id: string) => string;
  reportActions: React.ReactNode;
  onSaveAttendance: (attendance: PersonalAttendance | null) => void;
}) {
  const start = monday(week);
  const logs = workspace.logs.filter(log => monday(log.date) === start);
  const dateLabel = (date: string) => fmtDate(date, { month: 'short', day: 'numeric' });
  const byDay = Array.from({ length: 7 }, (_, index): [string, number] => {
    const date = addDays(start, index);
    return [fmtDate(date, { weekday: 'short' }), totalFor(logs, log => log.date === date)];
  });
  return <>
    <PageHeading title="Weekly performance" subtitle={`${dateLabel(start)} – ${fmtDate(addDays(start, 6), { month: 'short', day: 'numeric', year: 'numeric' })} · Monday through Sunday`} />
    <ReportControls page="weekly" period={start} setPeriod={value => setWeek(monday(value))} go={go} actions={reportActions} />
    <WorkFilterBar />
    <MetricSummary logs={logs} />
    <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
      <Grid size={{ xs: 12, lg: 7 }}><ChartPanel title="Time by day" caption="Hours logged each day, Monday to Sunday"><HoursColumns entries={byDay} /></ChartPanel></Grid>
      <Grid size={{ xs: 12, lg: 5 }}><ChartPanel title="Time by project type" caption="Internal, external and administrative work"><ShareDonut filter="type" slices={typeSlices(logs, projectType)} /></ChartPanel></Grid>
      <Grid size={{ xs: 12, lg: 5 }}><ChartPanel title="Time by project" caption="Share of the week's hours"><ShareDonut filter="project" slices={projectSlices(logs, allProjects)} /></ChartPanel></Grid>
      <Grid size={{ xs: 12, lg: 7 }}><ChartPanel title="Time by task category" caption="Categories ranked by hours"><RankedBars filter="category" entries={groupHours(logs, log => log.category)} /></ChartPanel></Grid>
    </Grid>
    <StandupAttendance key={start} attendance={getPersonalAttendance(workspace.reports.weekly[start], workspace.reports.profile.employeeName)} onSave={onSaveAttendance} />
    <PlanReportPanel title="Action plan" caption="These fill the meeting deck unless you type actions in Report inputs." projectName={projectName} projectType={projectType}
      columns={[
        { title: "This week's plan", caption: "Reviewed on slide 2 of this week's meeting deck", items: workspace.plans.weekly[start] ?? [], href: hrefFor('week-plan', start), showProgress: true },
        { title: "Next week's plan", caption: "Slide 8: next week's actions", items: workspace.plans.weekly[addDays(start, 7)] ?? [], href: hrefFor('week-plan', addDays(start, 7)) }
      ]} />
    <Panel>
      <Box sx={{ p: 2.5, pb: 1.5 }}><Typography variant="h6" component="h2">Tasks completed and in progress</Typography><Typography variant="caption" color="text.secondary">{logs.length} tasks · {formatNumber(totalHours(logs))}h</Typography></Box>
      <LogTable logs={sortedLogs(logs)} projectName={projectName} actions={false} />
    </Panel>
  </>;
}

function MonthlyView({ workspace, allProjects, month, setMonth, projectName, projectType, go, reportActions }: ReportViewProps & {
  month: string; setMonth: (value: string) => void; projectName: (id: string) => string; reportActions: React.ReactNode;
}) {
  const logs = workspace.logs.filter(log => reportMonth(log.date) === month);
  const dateLabel = (date: string) => fmtDate(date, { month: 'short', day: 'numeric' });
  const weeks = monthMondays(month).map((week, index) => ({
    id: week, label: `Week ${index + 1}`, logs: logs.filter(log => monday(log.date) === week),
    dates: `${dateLabel(week)} – ${dateLabel(addDays(week, 6))}`
  }));
  const buckets = weeks.map(week => week.label);
  const groups = weeks.map(week => week.logs);
  const nextMonth = nextPeriod('month', month);
  return <>
    <PageHeading title="Monthly performance" subtitle="Compare weekly effort, projects, categories and deliverables at a glance." />
    <ReportControls page="monthly" period={month} setPeriod={setMonth} go={go} actions={reportActions} />
    <WorkFilterBar />
    <MetricSummary logs={logs} />
    <ChartPanel title="Hours by week" caption="Each week split by project type" sx={{ mb: 2.5 }}>
      <StackedColumns filter="type" buckets={buckets} series={typeSeries(groups, projectType)} />
    </ChartPanel>
    <PeriodSummaryTable title={`Weeks of ${longMonth(month)}`} caption="Weeks belong to the month containing their Monday, even if they end in the next month."
      unit="Week" buckets={weeks} logs={logs} projectType={projectType} />
    <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
      <Grid size={{ xs: 12, md: 6 }}><ChartPanel title="Hours by project" caption="Share of the month's hours"><ShareDonut filter="project" slices={projectSlices(logs, allProjects)} /></ChartPanel></Grid>
      <Grid size={{ xs: 12, md: 6 }}><ChartPanel title="Hours by task category" caption="Categories ranked by hours"><RankedBars filter="category" entries={groupHours(logs, log => log.category)} /></ChartPanel></Grid>
    </Grid>
    <PlanReportPanel title="Action plan" caption="Next month's plan fills section 04 of the Word report unless you type priorities in Report inputs." projectName={projectName} projectType={projectType}
      columns={[
        { title: "This month's plan", caption: 'How the month went against plan', items: workspace.plans.monthly[month] ?? [], href: hrefFor('month-plan', month), showProgress: true },
        { title: "Next month's plan", caption: 'Section 04: Focus for next month', items: workspace.plans.monthly[nextMonth] ?? [], href: hrefFor('month-plan', nextMonth) }
      ]} />
    <Panel>
      <Box sx={{ p: 2.5, pb: 1.5 }}>
        <Typography variant="h6" component="h2">Project hours by week</Typography>
        <Typography variant="caption" color="text.secondary">Equivalent to the workbook's monthly project-by-week table</Typography>
        <Box sx={{ mt: 2 }}><StackedColumns filter="project" buckets={buckets} series={projectSeries(groups, logs, allProjects)} height={260} /></Box>
      </Box>
      <ProjectHoursTable label="Project hours by week" buckets={weeks} projects={workspace.projects} logs={logs} monthly />
    </Panel>
  </>;
}

function YearlyView({ workspace, allProjects, year, setYear, projectType, go }: ReportViewProps & {
  year: number; setYear: (value: string) => void;
}) {
  const logs = workspace.logs.filter(log => reportYear(log.date) === String(year));
  const months = Array.from({ length: 12 }, (_, index) => {
    const id = `${year}-${String(index + 1).padStart(2, '0')}`;
    return { id, label: fmtDate(`${id}-01`, { month: 'short' }), logs: logs.filter(log => reportMonth(log.date) === id) };
  });
  const buckets = months.map(month => month.label);
  return <>
    <PageHeading title="Year at a glance" subtitle="An annual view of logged work, project allocation and delivered outputs." />
    <ReportControls page="yearly" period={year} setPeriod={setYear} go={go} />
    <WorkFilterBar />
    <MetricSummary logs={logs} />
    <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
      <Grid size={12}><ChartPanel title="Hours by month" caption="Each month split by project type"><StackedColumns filter="type" buckets={buckets} series={typeSeries(months.map(month => month.logs), projectType)} /></ChartPanel></Grid>
      <Grid size={{ xs: 12, lg: 7 }}><ChartPanel title="Tasks and outputs" caption="Entries logged and deliverables recorded each month">
        <CountLines buckets={buckets} series={[
          { label: 'Tasks', color: 'var(--wl-series-1)', data: months.map(month => month.logs.length) },
          { label: 'Outputs', color: 'var(--wl-series-2)', data: months.map(month => countOutputs(month.logs)) }
        ]} />
      </ChartPanel></Grid>
      <Grid size={{ xs: 12, lg: 5 }}><ChartPanel title="Hours by project" caption="Share of the year's hours"><ShareDonut filter="project" slices={projectSlices(logs, allProjects)} /></ChartPanel></Grid>
      <Grid size={12}><ChartPanel title="Hours by task category" caption="Categories ranked by hours"><RankedBars filter="category" entries={groupHours(logs, log => log.category)} /></ChartPanel></Grid>
    </Grid>
    <PeriodSummaryTable title={`Month-by-month summary · ${year}`} caption="Hours, work type, days worked, tasks and outputs"
      unit="Month" buckets={months.map(month => ({ ...month, label: fmtDate(`${month.id}-01`, { month: 'long' }) }))} logs={logs} projectType={projectType} />
    <Panel>
      <Box sx={{ p: 2.5, pb: 1.5 }}>
        <Typography variant="h6" component="h2">Project hours by month</Typography>
        <Typography variant="caption" color="text.secondary">Navigate horizontally to inspect the full year</Typography>
      </Box>
      <ProjectHoursTable label="Project hours by month" buckets={months} projects={workspace.projects} logs={logs} />
    </Panel>
  </>;
}

function ProjectsView({ workspace, onAdd, onEdit, onDelete }: { workspace: ReturnType<typeof useWorkspace>['workspace']; onAdd: () => void; onEdit: (id: string) => void; onDelete: (id: string) => void }) { return <><PageHeading title="Your projects" subtitle="Maintain your internal, external and administrative projects in one place." /><WorkFilterBar projectsOnly /><Grid container spacing={2}>{workspace.projects.length ? workspace.projects.map(project => { const logs = workspace.logs.filter(log => log.projectId === project.id); return <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={project.id}><Card variant="outlined" sx={{ height: '100%' }}><CardContent><Stack direction="row" justifyContent="space-between" alignItems="center"><Avatar sx={{ bgcolor: 'var(--wl-tint-primary)', color: 'primary.main' }}><FolderOpenRoundedIcon /></Avatar><FilterValue facet="type" value={project.type}><StatusChip label={project.type} type /></FilterValue></Stack>{project.code && <Typography variant="caption" color="text.secondary" fontWeight={700} component="p" sx={{ mt: 2, fontVariantNumeric: 'tabular-nums' }}>{project.code}</Typography>}<Typography variant="h6" sx={{ mt: project.code ? 0 : 2 }}><FilterValue facet="project" value={project.id}>{project.name}</FilterValue></Typography><Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}><Typography variant="body2" color="text.secondary">{logs.length} task{logs.length === 1 ? '' : 's'} logged</Typography><Typography variant="body2" fontWeight={800}>{formatNumber(totalHours(logs))} hour{totalHours(logs) === 1 ? '' : 's'}</Typography></Stack><Divider sx={{ my: 2 }} /><Stack direction="row" justifyContent="flex-end" alignItems="center"><Stack direction="row" spacing={1}><Tooltip title="Edit" arrow><IconButton aria-label={`Edit project "${project.name}"`} sx={actionButtonSx} onClick={() => onEdit(project.id)}><EditRoundedIcon sx={iconSx} /></IconButton></Tooltip><Tooltip title="Delete" arrow><IconButton aria-label={`Delete project "${project.name}"`} color="error" sx={actionButtonSx} onClick={() => onDelete(project.id)}><DeleteOutlineRoundedIcon sx={iconSx} /></IconButton></Tooltip></Stack></Stack></CardContent></Card></Grid>; }) : <Grid size={12}><Panel><EmptyState title="No projects yet" description="Add a project first: every work entry belongs to one." icon={FolderOpenRoundedIcon} action={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={onAdd}>Add project</Button>} /></Panel></Grid>}</Grid><Alert severity="info" sx={{ mt: 2 }}>Each entry picks up its project's type automatically. Renaming a project updates every past entry and report.</Alert></>; }

// Inline rename for a category or status: Enter or leaving the field saves, Escape cancels.
function RenameField({ kind, value, onDone }: { kind: 'category' | 'status'; value: string; onDone: (next: string | null) => void }) {
  const cancelled = useRef(false);
  return <TextField autoFocus size="small" defaultValue={value} aria-label={`New name for ${kind} ${value}`} helperText="Enter to save · Esc to cancel" slotProps={{ htmlInput: { maxLength: kind === 'category' ? 120 : 60, onFocus: (event: React.FocusEvent<HTMLInputElement>) => event.currentTarget.select() } }} sx={{ width: Math.min(320, Math.max(180, value.length * 9 + 40)) }}
    onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); (event.target as HTMLInputElement).blur(); } else if (event.key === 'Escape') { event.preventDefault(); cancelled.current = true; (event.target as HTMLInputElement).blur(); } }}
    onBlur={event => onDone(cancelled.current ? null : event.target.value.trim() || null)} />;
}

function SettingsView({ workspace, onAdd, onRename, onDelete, onExportJson, onExportCsv, onImport, onReset, onRestartTour }: { onRestartTour: () => void; workspace: ReturnType<typeof useWorkspace>['workspace']; onAdd: (kind: 'category' | 'status', value: string) => void; onRename: (kind: 'category' | 'status', index: number, value: string) => void; onDelete: (kind: 'category' | 'status', index: number) => void; onExportJson: () => void; onExportCsv: () => void; onImport: (file: File) => void; onReset: () => void }) { const input = useRef<HTMLInputElement>(null); const [importKind, setImportKind] = useState<'json' | 'csv'>('json'); const [editing, setEditing] = useState<{ kind: 'category' | 'status'; index: number } | null>(null); const tokens = (kind: 'category' | 'status') => { const values = kind === 'category' ? workspace.categories : workspace.statuses; return <><Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>Select a name to rename it.</Typography><Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" alignItems="center" sx={{ mb: 2 }}>{values.map((value, index) => editing?.kind === kind && editing.index === index ? <RenameField key={value} kind={kind} value={value} onDone={next => { setEditing(null); if (next && next !== value) onRename(kind, index, next); }} /> : <Chip key={value} label={value} variant="outlined" aria-label={`Rename ${kind} ${value}`} onDelete={() => onDelete(kind, index)} deleteIcon={<DeleteOutlineRoundedIcon />} onClick={() => setEditing({ kind, index })} />)}</Stack></>; }; const settingForm = (kind: 'category' | 'status', placeholder: string) => <Box component="form" onSubmit={event => { event.preventDefault(); const value = String(new FormData(event.currentTarget).get('value') ?? '').trim(); if (value) { onAdd(kind, value); event.currentTarget.reset(); } }}><Stack direction="row" spacing={1}><TextField fullWidth name="value" label={placeholder} required inputProps={{ maxLength: kind === 'category' ? 120 : 60 }} /><Button variant="contained" type="submit" startIcon={<AddRoundedIcon />}>Add</Button></Stack></Box>; return <><PageHeading title="Settings & data" subtitle="Customize dropdowns, save backups and restore data safely." /><Grid container spacing={2.5} sx={{ mb: 2.5 }}><Grid size={{ xs: 12, md: 6 }}><Panel><Box sx={{ p: 2.5 }}><Stack direction="row" justifyContent="space-between" sx={{ mb: 2 }}><Box><Typography variant="h6">Task categories</Typography><Typography variant="caption" color="text.secondary">Categories available when logging a task.</Typography></Box><Chip label={`${workspace.categories.length} categories`} size="small" /></Stack>{tokens('category')}{settingForm('category', 'New category name')}</Box></Panel></Grid><Grid size={{ xs: 12, md: 6 }}><Panel><Box sx={{ p: 2.5 }}><Stack direction="row" justifyContent="space-between" sx={{ mb: 2 }}><Box><Typography variant="h6">Task statuses</Typography><Typography variant="caption" color="text.secondary">Progress labels available for your entries.</Typography></Box><Chip label={`${workspace.statuses.length} statuses`} size="small" /></Stack>{tokens('status')}{settingForm('status', 'New status name')}</Box></Panel></Grid></Grid><Panel sx={{ mb: 2.5 }}><Box sx={{ p: 2.5 }}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5}><Box><Typography variant="h6">Guided tour</Typography><Typography variant="caption" color="text.secondary">A short walkthrough of the daily log, projects, action plans, timers and reports.</Typography></Box><Button variant="outlined" onClick={onRestartTour} sx={{ flexShrink: 0 }}>Restart guided tour</Button></Stack></Box></Panel><Panel sx={{ mb: 2.5 }}><Box sx={{ p: 2.5 }}><Stack direction="row" justifyContent="space-between" sx={{ mb: 2 }}><Box><Typography variant="h6">Your data, your control</Typography><Typography variant="caption" color="text.secondary">Create a backup, export the work log, or import a previous backup.</Typography></Box><CloudDownloadRoundedIcon color="primary" /></Stack><Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} flexWrap="wrap"><Button variant="contained" startIcon={<CloudDownloadRoundedIcon />} onClick={onExportJson}>Download JSON backup</Button><Button variant="outlined" startIcon={<CloudDownloadRoundedIcon />} onClick={onExportCsv}>Export daily log CSV</Button><Button variant="outlined" startIcon={<CloudUploadRoundedIcon />} onClick={() => { setImportKind('json'); input.current?.click(); }}>Import JSON backup</Button><Button variant="outlined" startIcon={<CloudUploadRoundedIcon />} onClick={() => { setImportKind('csv'); input.current?.click(); }}>Import CSV entries</Button><input ref={input} hidden type="file" accept={importKind === 'json' ? '.json,application/json' : '.csv,text/csv'} onChange={event => { const file = event.target.files?.[0]; if (file) onImport(file); event.currentTarget.value = ''; }} /></Stack><Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>Backups include your projects, categories, statuses, tasks, report inputs and action plans. Imports are checked before they replace your data, and nothing is uploaded.</Typography></Box></Panel><Panel><Box sx={{ p: 2.5 }}><Stack direction="row" justifyContent="space-between" sx={{ mb: 2 }}><Box><Typography variant="h6">Local storage</Typography><Typography variant="caption" color="text.secondary">Your workspace is saved locally on this device.</Typography></Box><Chip label="Local only" variant="outlined" size="small" /></Stack><Alert severity="info">Your workspace stays on this device. Download a backup before clearing local app data.</Alert><Divider sx={{ my: 2.5 }} /><Alert severity="warning" action={<Button variant="outlined" color="error" size="small" onClick={onReset}>Reset workspace</Button>}>Reset removes all workspace data and restores the default category and status choices.</Alert></Box></Panel></>; }

function GuideView() { return <><PageHeading title="A simple work log that stays useful." subtitle="Log the work, plan what's next, and let the reports do the arithmetic." /><Grid container spacing={2}><Grid size={{ xs: 12, sm: 6 }}><Card variant="outlined" sx={{ height: '100%' }}><CardContent><Avatar sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', fontWeight: 700, mb: 2 }}>1</Avatar><Typography variant="h6" component="h2">Set up your projects</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Create Internal, External or Admin projects. Every entry picks up its project's type automatically.</Typography></CardContent></Card></Grid><Grid size={{ xs: 12, sm: 6 }}><Card variant="outlined" sx={{ height: '100%' }}><CardContent><Avatar sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', fontWeight: 700, mb: 2 }}>2</Avatar><Typography variant="h6" component="h2">Log each day's work</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>The daily log shows one day at a time; use ‹ › to look back. Change a status straight from the table. Work in progress or on hold is highlighted in amber until it's done.</Typography></CardContent></Card></Grid><Grid size={{ xs: 12, sm: 6 }}><Card variant="outlined" sx={{ height: '100%' }}><CardContent><Avatar sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', fontWeight: 700, mb: 2 }}>3</Avatar><Typography variant="h6" component="h2">Time it as you go</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Start a timer from the header, or from ▶ on any entry. Several can run at once. Finishing one adds it to the daily log, rounded to the nearest half hour.</Typography></CardContent></Card></Grid><Grid size={{ xs: 12, sm: 6 }}><Card variant="outlined" sx={{ height: '100%' }}><CardContent><Avatar sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', fontWeight: 700, mb: 2 }}>4</Avatar><Typography variant="h6" component="h2">Plan the week and month</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Action plans list what you intend to finish, with due dates and priorities. Overdue items are flagged, and unfinished ones can be carried into the next week or month.</Typography></CardContent></Card></Grid><Grid size={{ xs: 12, sm: 6 }}><Card variant="outlined" sx={{ height: '100%' }}><CardContent><Avatar sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', fontWeight: 700, mb: 2 }}>5</Avatar><Typography variant="h6" component="h2">Read your reports</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Weekly, monthly and yearly reports chart where your time went. Weeks run Monday to Sunday, and a week counts toward the month its Monday falls in. Download them as Word or PowerPoint.</Typography></CardContent></Card></Grid><Grid size={{ xs: 12, sm: 6 }}><Card variant="outlined" sx={{ height: '100%' }}><CardContent><Avatar sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', fontWeight: 700, mb: 2 }}>6</Avatar><Typography variant="h6" component="h2">Keep backups</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Your work is saved on this device. Download a backup from Settings & data regularly; it includes report inputs and action plans.</Typography></CardContent></Card></Grid><Grid size={12}><Alert severity="info"><b>Private by design.</b> Your data stays on this device. Imports are size-limited and checked, and the site blocks embedding and third-party scripts.</Alert></Grid></Grid></>; }

function downloadFile(content: string, filename: string, type: string) { const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); }

// `also` lists other pages the item stays highlighted on (Reports covers its Weekly/Monthly/Yearly tabs).
type NavItem = { id: Page; label: string; icon: typeof ListAltRoundedIcon; also?: readonly Page[] };

// Rail (collapsed) styles come from CSS keyed on <html data-sidebar="collapsed">, set before first paint by the
// init script in app/layout.tsx. Only interaction details (tooltips, toggle labels) read the `collapsed` prop.
const inRail = (styles: Record<string, unknown>) => ({ [SIDEBAR_RAIL_MEDIA]: { [`${SIDEBAR_COLLAPSED_SELECTOR} &`]: styles } });
const hideInRail = inRail({ display: 'none' });
const onlyInRail = (display: string) => ({ display: 'none', ...inRail({ display }) });

function Sidebar({ page, collapsed, mobile, logCount, trashCount, onToggleCollapsed }: { page: Page; collapsed: boolean; mobile: boolean; logCount?: number; trashCount?: number; onToggleCollapsed: () => void }) {
  const tips = collapsed && !mobile;
  const muted = 'var(--wl-nav-muted)';
  const itemSx = { borderRadius: 2, mb: .5, minHeight: 44, px: 1.5, color: 'var(--wl-nav-fg)', '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'var(--wl-nav-selected-bg)', color: 'var(--wl-nav-selected-fg)' }, '&:hover': { bgcolor: 'var(--wl-nav-hover)' }, ...inRail({ px: 0, justifyContent: 'center' }) };
  const iconBoxSx = { minWidth: 38, color: 'inherit', justifyContent: 'center', ...inRail({ minWidth: 0 }) };
  const tip = (label: string, node: React.ReactElement, key?: string) => <Tooltip key={key} title={tips ? label : ''} placement="right" arrow>{node}</Tooltip>;
  const renderItem = (item: NavItem) => { const Icon = item.icon; const active = page === item.id || !!item.also?.includes(page); return tip(item.label, <ListItemButton component={Link} href={hrefFor(item.id)} selected={active} aria-current={active ? 'page' : undefined} aria-label={item.label} data-tour={`nav-${item.id}`} sx={itemSx}><ListItemIcon sx={iconBoxSx}><Icon sx={{ fontSize: 20 }} /></ListItemIcon><ListItemText sx={hideInRail} primary={item.label} slotProps={{ primary: { fontSize: '0.875rem', fontWeight: 700, noWrap: true } }} />{item.id === 'daily' && logCount !== undefined && <Chip size="small" label={logCount} sx={{ bgcolor: 'var(--wl-nav-chip)', color: 'inherit', ...hideInRail }} />}{item.id === 'trash' && !!trashCount && <Chip size="small" label={trashCount} aria-label={`${trashCount} deleted items`} sx={{ bgcolor: 'var(--wl-nav-chip)', color: 'inherit', ...hideInRail }} />}</ListItemButton>, item.id); };
  const section = (label: string, first = false) => <><Typography variant="caption" sx={{ display: 'block', color: muted, px: 1, mt: first ? 0 : 3, mb: 1, letterSpacing: '.14em', fontWeight: 800, ...hideInRail }}>{label}</Typography><Divider sx={{ borderColor: 'var(--wl-nav-line)', mx: 1, mt: first ? 0 : 2, mb: 1.5, ...onlyInRail('block') }} /></>;
  return <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'var(--wl-nav-bg)', color: 'var(--wl-nav-fg)', p: 2, overflowX: 'hidden', overflowY: 'auto', overscrollBehaviorY: 'contain', ...inRail({ p: 1.5 }) }}>
    <Box component={Link} href="/" aria-label="Intelligile Work Log, go to overview" sx={{ display: 'block', px: 1, pt: 1, pb: 2, mb: 1.5, color: 'inherit', textDecoration: 'none', borderRadius: 2, ...inRail({ px: 0, display: 'flex', justifyContent: 'center' }) }}>{/* The white logo from the brand kit: full lockup in the sidebar, the pill mark alone in the rail. */}<Box component="img" src="/brand/intelligile-logo-white.png" alt="" width={1055} height={424} sx={{ display: 'block', width: 148, height: 'auto', ...hideInRail }} /><Box component="img" src="/brand/intelligile-mark-white.png" alt="" width={692} height={213} sx={{ display: 'none', width: 40, height: 'auto', ...inRail({ display: 'block' }) }} /><Typography variant="caption" component="p" sx={{ color: muted, mt: .75, pl: '37px', fontWeight: 600, ...hideInRail }}>Work log</Typography></Box>
    {section('YOUR WORKSPACE', true)}<List disablePadding>{(NAV as readonly NavItem[]).map(renderItem)}</List>
    {section('MANAGE')}<List disablePadding>{(MANAGE as readonly NavItem[]).map(renderItem)}</List>
    <Box sx={{ mt: 'auto', pt: 2 }}>
      {tip('Expand sidebar', <ListItemButton onClick={onToggleCollapsed} aria-expanded={!collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} sx={{ ...itemSx, mt: 1, mb: 0, color: muted, display: { xs: 'none', md: 'flex' } }}><ListItemIcon sx={iconBoxSx}><ChevronLeftRoundedIcon sx={{ fontSize: 20, ...hideInRail }} /><ChevronRightRoundedIcon sx={{ fontSize: 20, ...onlyInRail('block') }} /></ListItemIcon><ListItemText sx={hideInRail} primary="Collapse sidebar" slotProps={{ primary: { fontSize: '0.8125rem', fontWeight: 600 } }} /></ListItemButton>)}
    </Box>
  </Box>;
}

export function WorkspaceApp() {
  const data = useWorkspace();
  const theme = useTheme(); const desktop = useMediaQuery(theme.breakpoints.up('md')); const { toggleColorMode } = useColorMode(); const [drawerOpen, setDrawerOpen] = useState(false); const [collapsed, setCollapsed] = useState(false); const [modal, setModal] = useState<Modal>(null); const [confirm, setConfirm] = useState<Confirm>({ open: false, title: '', body: '', confirmLabel: '', onConfirm: () => undefined }); const [reportModal, setReportModal] = useState<ReportModal>(null); 
  // The init script has already applied the saved preference to <html>; mirror it into state for tooltips and labels.
  useEffect(() => { setCollapsed(document.documentElement.dataset.sidebar === 'collapsed'); }, []);
  const toggleCollapsed = () => { const next = !collapsed; setCollapsed(next); if (next) document.documentElement.dataset.sidebar = 'collapsed'; else delete document.documentElement.dataset.sidebar; try { window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0'); } catch { /* storage unavailable */ } };
  const sidebarWidth = 'var(--wl-sidebar-width)';
  const widthTransition = theme.transitions.create('width', { duration: theme.transitions.duration.shorter, easing: theme.transitions.easing.easeOut });
  // The temporary drawer is hidden by CSS from `md` up; close it so its modal doesn't keep the page scroll-locked.
  useEffect(() => { if (desktop) setDrawerOpen(false); }, [desktop]);
  const { workspace, notice, setNotice, projectName, projectType } = data;
  const [workFilters, setWorkFilters] = useState<WorkFilters>({});
  const options = useMemo(() => workFilterOptions(workspace), [workspace]);
  const filters = useMemo<WorkFilters>(() => Object.fromEntries(
    (Object.keys(workFilters) as WorkFacet[]).filter(facet => options[facet].some(option => option.value === workFilters[facet]))
      .map(facet => [facet, workFilters[facet]])
  ), [options, workFilters]);
  const setFilter = (facet: WorkFacet, value: string) => setWorkFilters(current => ({ ...current, [facet]: value }));
  const filteredWorkspace = useMemo(() => filterWorkspace(workspace, filters), [workspace, filters]);
  const scopedProjects = useMemo(() => filterWorkspace(workspace, { project: filters.project, type: filters.type }), [workspace, filters.project, filters.type]);
  // The URL is the source of truth for the page and report period, so Back, refresh and bookmarks restore the view.
  const pathname = usePathname(); const router = useRouter();
  const route = parsePath(pathname) ?? { page: 'overview' as Page };
  const page = route.page;
  const week = page === 'weekly' && route.period ? route.period : monday(today());
  const month = page === 'monthly' && route.period ? route.period : today().slice(0, 7);
  const year = Number(page === 'yearly' && route.period ? route.period : today().slice(0, 4));
  const day = page === 'daily' && route.period ? route.period : today();
  const attentionOnly = page === 'daily' && route.attentionOnly === true;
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
  // Anything open belongs to the page it was opened on.
  const [planCreating, setPlanCreating] = useState(false);
  useEffect(() => { setDrawerOpen(false); setModal(null); setReportModal(null); setPlanCreating(false); }, [pathname]);
  // The page's main action: in the header on wider screens, a floating button within thumb reach on phones.
  // Each page's creation button makes that page's own kind of record. Pages that only show data (reports, bin, settings, guide) have none.
  const primary = page === 'projects' ? { label: 'Add project', open: () => setModal({ kind: 'project' }) }
    : page === 'daily' ? { label: 'New entry', open: () => setModal({ kind: 'task', date: day }) }
    : page === 'overview' ? { label: 'Log work', open: () => setModal({ kind: 'task' }) }
    : page === 'week-plan' || page === 'month-plan' ? { label: 'New action', open: () => setPlanCreating(true) }
    : null;
  const notify = (message: string, error = false) => setNotice({ message, error });
  // Deleting is a soft delete: after a confirmation the record moves to the Recycle Bin for 72 hours. Undo (and the Bin
  // page) restore it through the same checks, so a restore that would break something is explained instead.
  const latest = useRef(data.workspace); latest.current = data.workspace;
  const restoreFromBin = (trashId: string) => { try { const note = data.restoreTrash(trashId); notify(note ? `Restored. ${note}` : 'Restored.'); } catch (error) { notify(error instanceof Error ? error.message : 'Could not restore this item.', true); } };
  const offerUndo = (message: string, undo: () => void) => setNotice({ message, undo });
  const askDelete = (title: string, body: string, onConfirm: () => void) => setConfirm({ open: true, title, body, confirmLabel: 'Delete', onConfirm });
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
  // Timers: finishing one adds a daily-log entry (dated the day it started, hours rounded to the half hour) and offers Undo.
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
        setNotice({ message: `Added ${formatNumber(after.hours - before.hours)}h to "${before.task}" (now ${formatNumber(after.hours)}h)${capped ? '. Capped at 24h.' : '.'}`, undo: () => { data.update(current => ({ ...current, logs: current.logs.map(log => log.id === before.id ? before : log) })); timers.restore(pausedAt(timer, ms)); release(); notify('Time removed; the timer is back (paused).'); } });
      } catch (error) { release(); notify(error instanceof Error ? error.message : 'Could not add the time.', true); }
      return;
    }
    if (!workspace.projects.some(project => project.id === timer.projectId) || !workspace.categories.includes(timer.category)) { release(); notify(`Can't log "${timer.task}": its project or category was removed. Discard the timer and log it by hand.`, true); return; }
    // A new entry from a timer starts as work in progress: Done needs its outputs written down, which a timer doesn't know.
    const status = workspace.statuses.find(item => item.toLowerCase() === 'in progress') ?? 'In progress';
    const entry = timerToLog(timer, Date.now(), status);
    try { if (!workspace.statuses.includes(status)) data.update(current => ({ ...current, statuses: [...current.statuses, status] })); const id = data.addLog(entry); timers.remove(timer.id); setNotice({ message: `Logged ${formatNumber(entry.hours)}h for "${timer.task}" as ${status}.`, undo: () => { data.update(current => ({ ...current, logs: current.logs.filter(log => log.id !== id) })); timers.restore(pausedAt(timer, ms)); release(); notify('Entry removed; the timer is back (paused).'); } }); } catch (error) { release(); notify(error instanceof Error ? error.message : 'Could not log this timer.', true); }
  };
  const discardTimer = (timer: Timer) => { const ms = elapsed(timer, Date.now()); timers.remove(timer.id); setNotice({ message: `Discarded the timer for "${timer.task}".`, undo: () => { timers.restore(pausedAt(timer, ms)); notify('Timer restored (paused).'); } }); };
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
    // Done needs outputs. Rather than just refusing, open the entry on Done so the deliverable can be written right away.
    if (outputRequired(status, log.output)) { setModal({ kind: 'task', id, status }); notify(`Add the outputs or deliverables to "${log.task}" to mark it Done.`, true); return; }
    try { data.setLogStatus(id, status); notify(`"${log.task}" marked ${status}.`); } catch (error) { notify(error instanceof Error ? error.message : 'Could not update status.', true); }
  };
  const deleteLog = (id: string) => {
    const log = workspace.logs.find(item => item.id === id); if (!log) return;
    askDelete('Delete this work entry?', `"${log.task}" (${fmtDate(log.date)}, ${projectName(log.projectId)}, ${formatNumber(log.hours)}h) will move to the Recycle Bin. You can restore it within 72 hours; after that it is removed permanently.`, () => {
      try { const trashId = data.deleteLog(id); offerUndo(`Deleted "${log.task}". It is in the Recycle Bin for 72 hours.`, () => restoreFromBin(trashId)); } catch (error) { notify(error instanceof Error ? error.message : 'Could not delete the entry.', true); }
    });
  };
  const deleteProject = (id: string) => {
    const project = workspace.projects.find(item => item.id === id); if (!project) return;
    if (workspace.logs.some(log => log.projectId === id)) { notify('Cannot delete a project with logged tasks. Reassign them first.', true); return; }
    askDelete('Delete this project?', `Project "${project.name}"${project.code ? ` (${project.code})` : ''} will move to the Recycle Bin. You can restore it within 72 hours; after that it is removed permanently.`, () => {
      try { const trashId = data.deleteProject(id); offerUndo(`Deleted project "${project.name}". It is in the Recycle Bin for 72 hours.`, () => restoreFromBin(trashId)); } catch (error) { notify(error instanceof Error ? error.message : 'Could not delete the project.', true); }
    });
  };
  const removePlanItem = (item: PlanItem) => {
    const scope = planKey; const period = planPeriod;
    askDelete('Delete this action?', `"${item.action}" will move to the Recycle Bin. You can restore it within 72 hours; after that it is removed permanently.`, () => {
      try { const trashId = data.trashPlanEntry(scope, period, item.id); offerUndo(`Deleted "${item.action}". It is in the Recycle Bin for 72 hours.`, () => restoreFromBin(trashId)); } catch (error) { notify(error instanceof Error ? error.message : 'Could not delete the action.', true); }
    });
  };
  const addSetting = (kind: 'category' | 'status', value: string) => { const values = kind === 'category' ? workspace.categories : workspace.statuses; if (values.some(item => item.toLowerCase() === value.toLowerCase())) { notify('Enter a unique name.', true); return; } data.addSetting(kind, value); notify(`${kind === 'category' ? 'Category' : 'Status'} added.`); };
  // The business rules key off these status names, so they can't be renamed or removed (that would silently switch the rules off).
  const RESERVED_STATUSES = ['done', 'not started', 'in progress'];
  const isReserved = (kind: 'category' | 'status', value: string | undefined) => kind === 'status' && value !== undefined && RESERVED_STATUSES.includes(value.trim().toLowerCase());
  const renameSetting = (kind: 'category' | 'status', index: number, value: string) => { const values = kind === 'category' ? workspace.categories : workspace.statuses; if (isReserved(kind, values[index])) { notify(`"${values[index]}" is used by the app's rules and can't be renamed.`, true); return; } if (kind === 'status' && isReserved(kind, value)) { notify(`"${value}" is reserved for the app's rules.`, true); return; } if (values.some((item, itemIndex) => itemIndex !== index && item.toLowerCase() === value.toLowerCase())) { notify('Use a unique name.', true); return; } data.renameSetting(kind, index, value); notify('Updated existing entries automatically.'); };
  const deleteSetting = (kind: 'category' | 'status', index: number) => { const values = kind === 'category' ? workspace.categories : workspace.statuses; const value = values[index]; if (!value) return; if (isReserved(kind, value)) { notify(`"${value}" is used by the app's rules and can't be deleted.`, true); return; } if (workspace.logs.some(log => (kind === 'category' ? log.category : log.status) === value)) { notify('This value is used by existing tasks and cannot be deleted.', true); return; } if (values.length <= 1) { notify('Keep at least one option in the list.', true); return; } data.deleteSetting(kind, index); const key = kind === 'category' ? 'categories' : 'statuses'; offerUndo(`Deleted ${kind} "${value}".`, () => { if (latest.current[key].some(item => item.toLowerCase() === value.toLowerCase())) { notify(`"${value}" is already in the list.`, true); return; } try { data.update(current => ({ ...current, [key]: [...current[key].slice(0, index), value, ...current[key].slice(index)] })); notify('Restored.'); } catch (error) { notify(error instanceof Error ? error.message : 'Could not restore.', true); } }); };
  const exportJson = () => { downloadFile(JSON.stringify({ ...workspace, exportedAt: new Date().toISOString() }, null, 2), `intelligile-worklog-backup-${today()}.json`, 'application/json'); notify('Complete backup downloaded.'); };
  const exportCsv = () => { downloadFile(toCsv(workspace, projectName, projectType, monday, date => fmtDate(date, { weekday: 'short' })), `intelligile-daily-log-${today()}.csv`, 'text/csv;charset=utf-8'); notify('Daily log exported as CSV.'); };
  const saveReport = (profile: ReportProfile, report: WeeklyReport | MonthlyReport) => { try { data.saveReportProfile(profile); if (reportModal?.kind === 'weekly') data.saveWeeklyReport(week, report as WeeklyReport); else if (reportModal?.kind === 'monthly') data.saveMonthlyReport(month, report as MonthlyReport); setReportModal(null); notify('Report inputs saved.'); } catch (error) { notify(error instanceof Error ? error.message : 'Could not save report inputs.', true); } };
  // A ref guards against a second click in the same tick; state drives the button's busy look.
  const exportingRef = useRef(false); const [exporting, setExporting] = useState(false);
  const runExport = async (build: () => Promise<void>, done: string, failed: string) => { if (exportingRef.current) return; exportingRef.current = true; setExporting(true); try { await build(); notify(done); } catch (error) { notify(error instanceof Error ? error.message : failed, true); } finally { exportingRef.current = false; setExporting(false); } };
  const exportWeekly = () => runExport(() => downloadWeeklyTemplateReport(workspace, week, workspace.reports.weekly[week] ?? emptyWeeklyReport(), workspace.reports.profile, projectName, projectType), 'Weekly PowerPoint report downloaded.', 'Could not create the weekly report.');
  const exportMonthly = () => runExport(() => downloadMonthlyTemplateReport(workspace, month, workspace.reports.monthly[month] ?? emptyMonthlyReport(), workspace.reports.profile, projectName, projectType), 'Monthly Word report downloaded.', 'Could not create the monthly report.');
  const reportActions = (kind: 'weekly' | 'monthly') => <><Button variant="outlined" onClick={() => setReportModal({ kind })}>Report inputs</Button><Button variant="outlined" startIcon={<CloudDownloadRoundedIcon />} loading={exporting} loadingPosition="start" onClick={kind === 'weekly' ? exportWeekly : exportMonthly}>{exporting ? 'Preparing…' : 'Download report'}</Button></>;
  const importFile = async (file: File) => { if (file.size > MAX_IMPORT_BYTES) { notify('Import file is too large.', true); return; } try { const text = await file.text(); if (file.name.toLowerCase().endsWith('.json')) { const next = parseJsonBackup(text); setConfirm({ open: true, title: 'Replace your workspace?', body: `Your current ${workspace.logs.length} tasks and ${workspace.projects.length} projects will be replaced by ${next.logs.length} tasks and ${next.projects.length} projects from this backup. This can't be undone, so download a backup first if you might need the current data.`, confirmLabel: 'Replace workspace', onConfirm: () => { data.replaceWorkspace(next); notify('Workspace restored from JSON backup.'); } }); return; } const rows = parseCsv(text.replace(/^\ufeff/, '')); if (rows.length < 2) throw new Error('CSV has no data rows.'); const clean = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' '); const headers = rows[0].map(clean); const get = (row: string[], keys: string[]) => { for (const key of keys) { const index = headers.indexOf(clean(key)); if (index >= 0) return row[index] ?? ''; } return ''; }; if (!['date', 'project', 'task description', 'hours'].every(header => headers.includes(header))) throw new Error('CSV must include Date, Project, Task description, and Hours columns.'); let added = 0; let skipped = 0; data.update(current => { const next = structuredClone(current); for (const row of rows.slice(1)) { const date = normalizeImportedDate(get(row, ['Date'])); const task = get(row, ['Task description', 'Task']).trim(); const name = get(row, ['Project']).trim(); const hours = Number(get(row, ['Hours'])); if (!date || !task || !name || !Number.isFinite(hours) || hours <= 0 || hours > 24 || !Number.isInteger(hours * 2)) { skipped += 1; continue; } const category = get(row, ['Task category', 'Category']).trim() || DEFAULT_CATEGORIES[6]; const output = get(row, ['Output / deliverable', 'Output']).trim(); const status = get(row, ['Status']).trim() || (output ? DEFAULT_STATUSES[0] : 'In progress'); if (outputRequired(status, output)) { skipped += 1; continue; } let project = next.projects.find(item => item.name.toLowerCase() === name.toLowerCase()); if (!project) { const rawType = get(row, ['Type']).trim(); const type = PROJECT_TYPES.find(item => item.toLowerCase() === rawType.toLowerCase()) ?? 'Internal'; const rawCode = get(row, ['Project code', 'Code']).trim().toUpperCase().slice(0, PROJECT_CODE_MAX); const code = rawCode && !next.projects.some(item => item.code.toUpperCase() === rawCode) ? rawCode : nextProjectCode(type, [...next.projects.map(item => item.code), ...next.trash.flatMap(item => item.kind === 'project' ? [item.project.code] : [])]); const created = { id: `import-${crypto.randomUUID()}`, code, name, type }; next.projects.push(created); project = created; } if (!next.categories.includes(category)) next.categories.push(category); if (!next.statuses.includes(status)) next.statuses.push(status); next.logs.push({ id: `import-${crypto.randomUUID()}`, date, projectId: project.id, task, category, hours, status, output, notes: get(row, ['Notes / challenges', 'Notes']).trim() }); added += 1; } return next; }); notify(`Imported ${added} task${added === 1 ? '' : 's'}${skipped ? `; skipped ${skipped} invalid row${skipped === 1 ? '' : 's'}` : ''}.`, !added); } catch (error) { notify(error instanceof Error ? error.message : 'Could not read file.', true); } };

  const view = !data.hydrated ? <LoadingView /> : page === 'overview' ? <OverviewView workspace={filteredWorkspace} month={month} projectName={projectName} projectType={projectType} go={go} /> : page === 'daily' ? <DailyView workspace={filteredWorkspace} day={day} setDay={setDay} attentionOnly={attentionOnly} setAttentionOnly={setAttentionOnly} onNewEntry={date => setModal({ kind: 'task', date })} projectName={projectName} onEdit={id => setModal({ kind: 'task', id })} onDelete={deleteLog} onStatusChange={changeStatus} onStartTimer={startTimerForLog} /> : page === 'weekly' ? <WeeklyView workspace={filteredWorkspace} allProjects={workspace.projects} week={week} setWeek={setWeek} projectName={projectName} projectType={projectType} go={go} reportActions={reportActions('weekly')} onSaveAttendance={attendance => {
    data.saveAttendance(week, attendance);
    notify('Standup attendance saved.');
  }} /> : page === 'monthly' ? <MonthlyView workspace={filteredWorkspace} allProjects={workspace.projects} month={month} setMonth={setMonth} projectName={projectName} projectType={projectType} go={go} reportActions={reportActions('monthly')} /> : page === 'week-plan' || page === 'month-plan' ? <ActionPlanView key={page} kind={page === 'week-plan' ? 'week' : 'month'} period={planPeriod} setPeriod={setPeriod(page)} onSwitchKind={kind => go(kind === 'week' ? 'week-plan' : 'month-plan')} items={workspace.plans[planKey][planPeriod] ?? []} previousItems={workspace.plans[planKey][previousPeriod(page === 'week-plan' ? 'week' : 'month', planPeriod)] ?? []} projects={workspace.projects} projectName={projectName} projectType={projectType} onSave={items => data.savePlan(planKey, planPeriod, items)} onUndo={planUndo(planKey, planPeriod)} notify={planNotify} onRequestRemove={removePlanItem} creating={planCreating} onCloseCreate={() => setPlanCreating(false)} /> : page === 'yearly' ? <YearlyView workspace={filteredWorkspace} allProjects={workspace.projects} year={year} setYear={setYear} projectType={projectType} go={go} /> : page === 'projects' ? <ProjectsView workspace={scopedProjects} onAdd={() => setModal({ kind: 'project' })} onEdit={id => setModal({ kind: 'project', id })} onDelete={deleteProject} /> : page === 'trash' ? <RecycleBinView items={workspace.trash} onRestore={item => restoreFromBin(item.id)} /> : page === 'settings' ? <SettingsView onRestartTour={() => { resetOnboarding(); setTourOpen(true); }} workspace={workspace} onAdd={addSetting} onRename={renameSetting} onDelete={deleteSetting} onExportJson={exportJson} onExportCsv={exportCsv} onImport={importFile} onReset={() => setConfirm({ open: true, title: 'Reset the workspace?', body: 'All projects, tasks, reports, action plans, profile details, categories, and statuses will be removed. The default category and status choices will then be restored. This can\'t be undone, so download a backup first if you might need your data.', confirmLabel: 'Reset workspace', onConfirm: () => { data.reset(); notify('Workspace reset to a clean state.'); } })} /> : <GuideView />;
  const sidebar = (mobile: boolean) => <Sidebar page={page} collapsed={collapsed} mobile={mobile} trashCount={data.hydrated ? workspace.trash.length : undefined} logCount={data.hydrated ? filteredWorkspace.logs.length : undefined} onToggleCollapsed={toggleCollapsed} />;
  // An unknown URL renders the 404 page (app/not-found.tsx) from this same layout; don't draw the app behind it.
  if (!parsePath(pathname)) return null;
  return <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}><Box component="nav" aria-label="Main navigation" className="no-print" sx={{ width: { md: sidebarWidth }, flexShrink: { md: 0 }, transition: widthTransition }}><Drawer variant="temporary" open={drawerOpen} onClose={() => setDrawerOpen(false)} sx={{ display: { xs: 'block', md: 'none' } }} slotProps={{ paper: { sx: { width: sidebarWidth, border: 0 } } }}>{sidebar(true)}</Drawer><Drawer variant="permanent" open sx={{ display: { xs: 'none', md: 'block' } }} slotProps={{ paper: { sx: { width: sidebarWidth, border: 0, borderRight: '1px solid var(--wl-nav-border)', overflowX: 'hidden', transition: widthTransition } } }}>{sidebar(false)}</Drawer></Box><Box component="main" sx={{ flex: 1, minWidth: 0 }}><AppBar position="sticky" color="inherit" elevation={0} className="no-print" sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'var(--wl-appbar-bg)', backdropFilter: 'var(--wl-appbar-filter)' }}><Toolbar sx={{ minHeight: 72, justifyContent: 'space-between', gap: 2 }}><Stack direction="row" spacing={1.5} alignItems="center" minWidth={0}><IconButton onClick={() => setDrawerOpen(true)} aria-label="Open navigation" data-tour="menu-button" aria-expanded={drawerOpen} sx={{ display: { md: 'none' } }}><MenuRoundedIcon /></IconButton><Box minWidth={0}><Typography variant="caption" color="text.secondary" fontWeight={600} component="p">{SECTIONS[page]}</Typography><Typography variant="h6" noWrap>{TITLES[page]}</Typography></Box></Stack><Stack direction="row" spacing={1} alignItems="center"><Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', lg: 'block' } }}>{data.hydrated ? fmtDate(today(), { month: 'long', day: 'numeric', year: 'numeric' }) : null}</Typography>{data.hydrated && timers.hydrated && <Box component="span" data-tour="timers" sx={{ display: 'inline-flex' }}><TimerControls timers={timers.timers} now={timers.now} projects={workspace.projects} categories={workspace.categories} projectName={projectName} draft={timerDraft} onDraftChange={setTimerDraft} onStart={startTimer} onPause={timers.pause} onResume={timers.resume} onFinish={finishTimer} onDiscard={discardTimer} /></Box>}<Tooltip title="Switch light / dark mode" arrow><IconButton onClick={toggleColorMode} aria-label="Switch between light and dark mode"><DarkModeRoundedIcon sx={{ [`${DARK_SELECTOR} &`]: { display: 'none' } }} /><LightModeRoundedIcon sx={{ display: 'none', [`${DARK_SELECTOR} &`]: { display: 'block' } }} /></IconButton></Tooltip>{primary && <Button variant="contained" color="secondary" data-tour="primary-action" startIcon={<AddRoundedIcon />} onClick={primary.open} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>{primary.label}</Button>}</Stack></Toolbar></AppBar><Container maxWidth="xl" aria-busy={!data.hydrated} sx={{ pt: { xs: 3, md: 5 }, pb: { xs: 12, sm: 3, md: 5 } }}>{/* Printed pages carry the logo, the report name and when they were printed. */}<Box className="print-only" sx={{ mb: 3, pb: 1.5, borderBottom: 1, borderColor: 'divider' }}><Stack direction="row" justifyContent="space-between" alignItems="flex-end"><Box component="img" src="/brand/intelligile-logo.png" alt="Intelligile" width={1055} height={424} sx={{ width: 120, height: 'auto', display: 'block' }} /><Typography variant="caption" color="text.secondary">{TITLES[page]} · printed {data.hydrated ? fmtDate(today(), { month: 'long', day: 'numeric', year: 'numeric' }) : ''}</Typography></Stack></Box><WorkFilterContext.Provider value={{ filters, options, setFilter, clearFilters: () => setWorkFilters({}) }}>{view}</WorkFilterContext.Provider></Container>{primary && <Fab color="secondary" aria-label={primary.label} onClick={primary.open} className="no-print" sx={{ display: { xs: 'flex', sm: 'none' }, position: 'fixed', right: 16, bottom: 'calc(16px + env(safe-area-inset-bottom))', zIndex: 'speedDial' }}><AddRoundedIcon /></Fab>}</Box>{modal?.kind === 'task' && <TaskModal key={modal.id ?? 'new'} log={selectedLog} defaultDate={modal.date} initialStatus={modal.status} projects={workspace.projects} categories={workspace.categories} statuses={workspace.statuses} suggestCode={suggestCode} onCreateProject={(input, onCreated) => saveProject(input, onCreated)} onClose={() => setModal(null)} onSave={saveLog} />}{modal?.kind === 'project' && <ProjectModal project={selectedProject} projects={workspace.projects} suggestCode={suggestCode} onClose={() => setModal(null)} onSave={input => { const problem = saveProject(input); if (!problem) setModal(null); return problem; }} />}{tourOpen && !!parsePath(pathname) && <OnboardingTour onClose={closeTour} />}{reportModal?.kind === 'weekly' && <ReportDataModal key={`weekly-${week}`} fromPlan={{ actions: planToActions(workspace.plans.weekly[week] ?? [], projectName, today(), 'review'), nextActions: planToActions(workspace.plans.weekly[addDays(week, 7)] ?? [], projectName, today(), 'next') }} mode="weekly" periodLabel={`Week of ${fmtDate(week, { month: 'short', day: 'numeric', year: 'numeric' })}`} profile={workspace.reports.profile} weekly={workspace.reports.weekly[week] ?? emptyWeeklyReport()} onClose={() => setReportModal(null)} onSave={saveReport} />}{reportModal?.kind === 'monthly' && <ReportDataModal key={`monthly-${month}`} fromPlan={{ priorities: planToPriorities(workspace.plans.monthly[nextPeriod('month', month)] ?? [], projectName) }} mode="monthly" periodLabel={longMonth(month)} profile={workspace.reports.profile} monthly={workspace.reports.monthly[month] ?? emptyMonthlyReport()} onClose={() => setReportModal(null)} onSave={saveReport} />}<Snackbar open={Boolean(notice)} autoHideDuration={notice?.error ? null : notice?.undo ? 8000 : 4000} onClose={(_, reason) => { if (reason === 'clickaway' && notice?.error) return; setNotice(null); }} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} sx={{ bottom: { xs: 'calc(88px + env(safe-area-inset-bottom))', sm: 24 } }}><Alert onClose={() => setNotice(null)} severity={notice?.error ? 'error' : notice?.undo ? 'info' : 'success'} variant="filled" action={notice?.undo ? <Stack direction="row" alignItems="center" spacing={.5}><Button color="inherit" size="small" onClick={notice.undo} sx={{ fontWeight: 700 }}>Undo</Button><IconButton color="inherit" size="small" aria-label="Close" onClick={() => setNotice(null)}><CloseRoundedIcon fontSize="small" /></IconButton></Stack> : undefined}>{notice?.message}</Alert></Snackbar><Dialog open={confirm.open} onClose={() => setConfirm(current => ({ ...current, open: false }))} maxWidth="xs" fullWidth aria-labelledby="confirm-title" aria-describedby="confirm-body"><DialogTitle id="confirm-title">{confirm.title}</DialogTitle><DialogContent><Typography id="confirm-body" color="text.secondary">{confirm.body}</Typography></DialogContent><DialogActions><Button color="inherit" autoFocus onClick={() => setConfirm(current => ({ ...current, open: false }))}>Cancel</Button><Button variant="contained" color="error" onClick={() => { confirm.onConfirm(); setConfirm(current => ({ ...current, open: false })); }}>{confirm.confirmLabel}</Button></DialogActions></Dialog></Box>;
}

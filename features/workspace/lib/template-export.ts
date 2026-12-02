import JSZip from 'jszip';
import { loggedHours, sumHours } from './hours';
import { STANDUP_DAYS, type MonthlyReport, type ReportProfile, type WeeklyReport, type WorkLog, type Workspace } from '../model';
import { planToActions, planToPriorities } from './plans';
import { addDays, fmtDate, formatNumber, longMonth, monday, monthMondays, parseLocal, reportMonth } from './date';
import { attendanceCount, blankStandupDays, getPersonalAttendance } from './reports';

type ProjectName = (id: string) => string;
type ProjectType = (id: string) => string;

const xml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const escRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const textNode = (tag: 'w' | 'a', value: string) => new RegExp(`(<${tag}:t\\b[^>]*>)[\\s\\S]*?(</${tag}:t>)`, 'g');

function setTextInCell(cell: string, tag: 'w' | 'a', value: string) {
  let replaced = false;
  const next = cell.replace(textNode(tag, value), (_match, open, close) => {
    if (replaced) return `${open}${close}`;
    replaced = true;
    return `${open}${xml(value)}${close}`;
  });
  if (replaced) return next;
  const paragraph = tag === 'w' ? '<w:r><w:t xml:space="preserve">' : '<a:r><a:t xml:space="preserve">';
  const close = tag === 'w' ? '</w:t></w:r>' : '</a:t></a:r>';
  const paragraphClose = tag === 'w' ? '</w:p>' : '</a:p>';
  return next.replace(paragraphClose, `${paragraph}${xml(value)}${close}${paragraphClose}`);
}

function patchTable(source: string, tableIndex: number, tag: 'w' | 'a', patchRows: (rows: string[]) => string[]) {
  const tableName = tag === 'w' ? 'w:tbl' : 'a:tbl';
  const rowName = tag === 'w' ? 'w:tr' : 'a:tr';
  const tablePattern = new RegExp('<' + tableName + '\\b[\\s\\S]*?</' + tableName + '>', 'g');
  const rowPattern = new RegExp('<' + rowName + '\\b[\\s\\S]*?</' + rowName + '>', 'g');
  let tableIndexSeen = 0;
  return source.replace(tablePattern, table => {
    if (tableIndexSeen++ !== tableIndex) return table;
    const rows = table.match(rowPattern) ?? [];
    const nextRows = patchRows(rows);
    let rowIndex = 0;
    return table.replace(rowPattern, () => nextRows[rowIndex++] ?? '');
  });
}


function totalHours(logs: WorkLog[]) { return sumHours(logs); } // Not started work isn't counted: see lib/hours.ts
function hoursFor(logs: WorkLog[], test: (log: WorkLog) => boolean) { return totalHours(logs.filter(test)); }
function isoWeekNumber(iso: string) { const date = parseLocal(iso); date.setDate(date.getDate() + 3 - ((date.getDay() + 6) % 7)); const firstThursday = new Date(date.getFullYear(), 0, 4, 12); return 1 + Math.round((date.getTime() - firstThursday.getTime()) / 604800000); }
function escapeFilename(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function download(blob: Blob, filename: string) { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
function readZipFile(zip: JSZip, name: string) { const file = zip.file(name); if (!file) throw new Error(`Template is missing ${name}.`); return file.async('string'); }

function fallbackChallenges(report: MonthlyReport | WeeklyReport, logs: WorkLog[], projectName: ProjectName) {
  if (report.challenges.length) return report.challenges;
  return logs.filter(log => log.notes.trim()).slice(0, 3).map((log, index) => ({ id: `derived-${index}`, challenge: log.notes, project: projectName(log.projectId), impact: log.task, support: '', byWhen: '' }));
}

// ---- Monthly progress report (public/templates/monthly-report-template.docx, the "Clean" Intelligile report) ----
// Fields are blank: the title and version lines are underscores, table cells are empty (many keep an empty, styled run
// so filled text takes the template's formatting). Table rows are fixed, so data maps onto known row positions.

/** Sets a Word table cell's text, keeping its formatting; a cell with no run gets one styled like its paragraph mark. */
function setWordCell(cell: string, value: string) {
  if (/<w:t\b/.test(cell)) return setTextInCell(cell, 'w', value);
  const markProps = cell.match(/<w:pPr>[\s\S]*?(<w:rPr>[\s\S]*?<\/w:rPr>)[\s\S]*?<\/w:pPr>/)?.[1] ?? '';
  return cell.replace('</w:p>', `<w:r>${markProps}<w:t xml:space="preserve">${xml(value)}</w:t></w:r></w:p>`);
}

/** Fills rows of one table by row index; `undefined` cells keep the template's text (labels, row numbers). */
function fillWordTable(source: string, tableIndex: number, rowsByIndex: Record<number, (string | undefined)[]>) {
  return patchTable(source, tableIndex, 'w', rows => rows.map((row, index) => {
    const values = rowsByIndex[index];
    if (!values) return row;
    let cellIndex = 0;
    return row.replace(/<w:tc\b[\s\S]*?<\/w:tc>/g, cell => { const value = values[cellIndex++]; return value === undefined ? cell : setWordCell(cell, value); });
  }));
}

/** Replaces a paragraph's whole text (it may be split over several runs) where it currently reads `current`. */
function setWordParagraph(source: string, current: string, value: string) {
  return source.replace(/<w:p\b(?:(?!<w:p\b)[\s\S])*?<\/w:p>/g, paragraph => {
    const text = [...paragraph.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map(match => match[1]).join('');
    if (text !== xml(current)) return paragraph;
    let first = true;
    return paragraph.replace(/(<w:t(?:\s[^>]*)?>)[^<]*(<\/w:t>)/g, (_match, open, close) => { if (!first) return `${open}${close}`; first = false; return `<w:t xml:space="preserve">${xml(value)}${close}`; });
  });
}

const percent = (part: number, whole: number) => (whole ? `${Math.round(part / whole * 1000) / 10}%` : '');

/** Everything the monthly report shows, computed once (exported for tests). */
export function monthlyReportData(workspace: Workspace, month: string, report: MonthlyReport, profile: ReportProfile, projectName: ProjectName, projectType: ProjectType, today: string) {
  const logs = workspace.logs.filter(log => reportMonth(log.date) === month);
  const weeks = monthMondays(month).slice(0, 5);
  const total = totalHours(logs);
  const byType = (type: string) => hoursFor(logs, log => projectType(log.projectId) === type);
  const weekCells = (test: (log: WorkLog) => boolean) => Array.from({ length: 5 }, (_, index) => (weeks[index] ? formatNumber(hoursFor(logs, log => test(log) && monday(log.date) === weeks[index])) : ''));
  const period = weeks.length ? `${fmtDate(weeks[0], { day: 'numeric', month: 'short' })} – ${fmtDate(addDays(weeks[weeks.length - 1], 6), { day: 'numeric', month: 'short', year: 'numeric' })}` : longMonth(month);

  // Standup attendance for the employee named on the report.
  const myWeeks = weeks.flatMap(week => getPersonalAttendance(workspace.reports.weekly[week], profile.employeeName) ?? []);
  const attendance = myWeeks.length ? `${myWeeks.reduce((sum, item) => sum + attendanceCount(item), 0)} / ${myWeeks.length * STANDUP_DAYS} days` : '—';

  // 01: outputs first (largest first), then finished work.
  const achievements = [...logs].filter(log => log.output.trim() || log.status === 'Done').sort((a, b) => Number(Boolean(b.output.trim())) - Number(Boolean(a.output.trim())) || loggedHours(b) - loggedHours(a)).slice(0, 6)
    .map(log => [projectName(log.projectId), log.output || log.task, log.task, log.status, formatNumber(loggedHours(log))]);

  // 02: seven rows per type; extra projects fold into an "Other" row so no hours go missing.
  const allocation = (type: 'Internal' | 'External') => {
    const projects = workspace.projects.filter(project => project.type === type).map(project => ({ project, hours: hoursFor(logs, log => log.projectId === project.id) })).filter(item => item.hours > 0).sort((a, b) => b.hours - a.hours);
    const shown = projects.length > 7 ? projects.slice(0, 6) : projects;
    const rows = shown.map(({ project, hours }) => [project.name, ...weekCells(log => log.projectId === project.id), formatNumber(hours), percent(hours, total)]);
    if (projects.length > 7) { const rest = projects.slice(6); const ids = new Set(rest.map(item => item.project.id)); const hours = rest.reduce((sum, item) => sum + item.hours, 0); rows.push([`Other ${type.toLowerCase()} (${rest.length})`, ...weekCells(log => ids.has(log.projectId)), formatNumber(hours), percent(hours, total)]); }
    return rows;
  };
  const typeRow = (label: string | undefined, type: string) => [label, ...weekCells(log => projectType(log.projectId) === type), formatNumber(byType(type)), percent(byType(type), total)];

  // 04: typed priorities win; otherwise next month's action plan (open items).
  const nextMonth = weeks.length ? addDays(weeks[weeks.length - 1], 7).slice(0, 7) : month;
  const priorities = (report.priorities.length ? report.priorities : planToPriorities(workspace.plans?.monthly[nextMonth] ?? [], projectName)).map(item => [item.project, item.priority, item.targetDate, item.estimatedHours]);

  return {
    titleLine: profile.employeeName ? `${longMonth(month)} — ${profile.employeeName}` : longMonth(month),
    versionLine: `Prepared for ${profile.preparedFor || 'Intelligile'} | Version: 1.0 | Status: ${profile.monthlyStatus || 'Final'}`,
    profileRows: [[profile.employeeName, longMonth(month)], [profile.role, period], [profile.reportsTo, fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })]],
    kpis: [`${formatNumber(total)}h`, `${formatNumber(byType('Internal'))}h (${percent(byType('Internal'), total) || '0%'})`, `${formatNumber(byType('External'))}h (${percent(byType('External'), total) || '0%'})`, String(logs.filter(log => log.output.trim()).length), attendance],
    achievements,
    internalRows: allocation('Internal'), externalRows: allocation('External'),
    internalSubtotal: typeRow(undefined, 'Internal'), externalSubtotal: typeRow(undefined, 'External'), adminRow: typeRow(undefined, 'Admin'),
    totalRow: [undefined, ...weekCells(() => true), formatNumber(total), total ? '100%' : ''],
    challenges: fallbackChallenges(report, logs, projectName).slice(0, 3).map(item => [item.challenge, item.project ? `${item.project}${item.impact ? `: ${item.impact}` : ''}` : item.impact, item.support]),
    priorities: priorities.slice(0, 4)
  };
}

export type MonthlyReportData = ReturnType<typeof monthlyReportData>;

/** Fills the monthly report's document.xml (exported for tests). */
export function fillMonthlyDocument(source: string, data: MonthlyReportData) {
  let next = setWordParagraph(source, '________________ — ________________', data.titleLine);
  next = setWordParagraph(next, 'Prepared for Intelligile | Version: ______ | Status: ______', data.versionLine);
  next = fillWordTable(next, 0, Object.fromEntries(data.profileRows.map(([left, right], index) => [index, [undefined, left, undefined, right]])));
  next = fillWordTable(next, 1, { 0: data.kpis });
  next = fillWordTable(next, 2, Object.fromEntries(data.achievements.map((row, index) => [index + 1, [undefined, ...row]])));
  const allocation: Record<number, (string | undefined)[]> = { 9: data.internalSubtotal, 18: data.externalSubtotal, 20: data.adminRow, 21: data.totalRow };
  data.internalRows.forEach((row, index) => { allocation[2 + index] = row; });
  data.externalRows.forEach((row, index) => { allocation[11 + index] = row; });
  next = fillWordTable(next, 3, allocation);
  next = fillWordTable(next, 4, Object.fromEntries(data.challenges.map((row, index) => [index + 1, [undefined, ...row]])));
  next = fillWordTable(next, 5, Object.fromEntries(data.priorities.map((row, index) => [index + 1, row])));
  return next;
}

// ---- Chart parts of the weekly deck: the cached series in chartN.xml and the embedded workbook behind it ----
function patchChartCache(source: string, labels: string[], values: number[]) {
  const count = labels.length;
  const categoryRange = `Sheet1!$A$2:$A$${count + 1}`;
  const valueRange = `Sheet1!$B$2:$B$${count + 1}`;
  const points = labels.map((label, index) => `<c:pt idx="${index}"><c:v>${xml(label)}</c:v></c:pt>`).join('');
  const numbers = values.map((value, index) => `<c:pt idx="${index}"><c:v>${Number.isFinite(value) ? value : 0}</c:v></c:pt>`).join('');
  let next = source.replace(new RegExp('(<c:cat>[\\s\\S]*?<c:f>)[\\s\\S]*?(</c:f>)'), (_match, open, close) => `${open}${categoryRange}${close}`);
  next = next.replace(new RegExp('(<c:cat>[\\s\\S]*?<c:strCache>)[\\s\\S]*?(</c:strCache>)'), (_match, open, close) => `${open}<c:ptCount val="${count}"/>${points}${close}`);
  next = next.replace(new RegExp('(<c:val>[\\s\\S]*?<c:f>)[\\s\\S]*?(</c:f>)'), (_match, open, close) => `${open}${valueRange}${close}`);
  next = next.replace(new RegExp('(<c:val>[\\s\\S]*?<c:numCache>)[\\s\\S]*?(</c:numCache>)'), (_match, open, close) => `${open}<c:formatCode>General</c:formatCode><c:ptCount val="${count}"/>${numbers}${close}`);
  return next;
}

function patchEmbeddedWorkbook(labels: string[], values: number[]) {
  const shared = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${labels.length + 1}" uniqueCount="${labels.length + 1}"><si><t>Hours</t></si>${labels.map(label => `<si><t>${xml(label)}</t></si>`).join('')}</sst>`;
  const rows = [`<row r="1"><c r="B1" t="s"><v>0</v></c></row>`, ...labels.map((label, index) => `<row r="${index + 2}"><c r="A${index + 2}" s="1" t="s"><v>${index + 1}</v></c><c r="B${index + 2}" s="1"><v>${Number.isFinite(values[index]) ? values[index] : 0}</v></c></row>`)].join('');
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:B${labels.length + 1}"/><sheetViews><sheetView tabSelected="1" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><sheetData>${rows}</sheetData><pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>`;
  return { shared, sheet };
}

// ---- Weekly team meeting (public/templates/weekly-team-meeting-template.pptx, the "Clean" Intelligile deck) ----
// The deck has no placeholder text: labels such as "Week:" or "Owner:" are followed by blank space, tables are empty
// rows (with a "#" column on slides 2, 4, 7 and 8), and empty cells hold an empty run coloured placeholder grey.
// Filling a value writes it into that run and switches the grey to the deck's body colour.
const PPT_PLACEHOLDER_GREY = '8A8A8A';
const PPT_BODY = '333333';

/** Replaces the whole text of a run whose text is exactly `label` (labels are single runs in this deck). */
function setRunText(source: string, label: string, value: string) {
  return source.replace(new RegExp(`(<a:t>)${escRegExp(xml(label))}(</a:t>)`), (_match, open, close) => `${open}${xml(value)}${close}`);
}

/** Fills a table row cell by cell; `undefined` leaves a cell untouched (keeps the template's row numbers). */
function fillPptRow(row: string, values: (string | undefined)[]) {
  // Some cells are only an empty paragraph (no run). Their text gets a run styled like the row's other cells, placed
  // before <a:endParaRPr>: a run after it is invalid, and PowerPoint silently drops it.
  const rowRunProps = row.match(/<a:rPr\b[^>]*\/>|<a:rPr\b[^>]*>[\s\S]*?<\/a:rPr>/)?.[0] ?? '<a:rPr sz="1000"/>';
  let cellIndex = 0;
  return row.replace(/<a:tc\b[\s\S]*?<\/a:tc>/g, cell => {
    const value = values[cellIndex++];
    if (value === undefined) return cell;
    const filled = /<a:t\b/.test(cell)
      ? setTextInCell(cell, 'a', value)
      : cell.replace(/(<a:endParaRPr\b|<\/a:p>)/, `<a:r>${rowRunProps}<a:t>${xml(value)}</a:t></a:r>$1`);
    return filled.replace(new RegExp(`(<a:srgbClr val=")${PPT_PLACEHOLDER_GREY}(")`, 'g'), `$1${PPT_BODY}$2`);
  });
}

/** Fills body rows (row 0 is the header). With `numbered`, column 0 keeps the template's row number. */
function fillPptTable(source: string, rowsToFill: string[][], numbered: boolean) {
  return patchTable(source, 0, 'a', rows => rows.map((row, index) => {
    const item = rowsToFill[index - 1];
    if (index === 0 || !item) return row;
    return fillPptRow(row, numbered ? [undefined, ...item] : item);
  }));
}


export type WeeklyDeckData = ReturnType<typeof weeklyDeckData>;

/** Everything the weekly deck shows, computed once (exported for tests). */
export function weeklyDeckData(workspace: Workspace, week: string, report: WeeklyReport, profile: ReportProfile, projectName: ProjectName, projectType: ProjectType, today: string) {
  const logs = workspace.logs.filter(log => monday(log.date) === week);
  const total = totalHours(logs);
  const byType = (type: string) => hoursFor(logs, log => projectType(log.projectId) === type);
  const plan = workspace.plans?.weekly[week] ?? [];
  const nextPlan = workspace.plans?.weekly[addDays(week, 7)] ?? [];
  // Report inputs win; otherwise the action plans fill the two action slides.
  const actions = (report.actions.length ? report.actions : planToActions(plan, projectName, today, 'review')).map(item => [item.action, item.project, item.dueDate, item.status, item.comment]);
  const nextActions = (report.nextActions.length ? report.nextActions : planToActions(nextPlan, projectName, today, 'next')).map(item => [item.action, item.project, item.dueDate, item.priority]);
  const projects = workspace.projects
    .map(project => ({ project, logs: logs.filter(log => log.projectId === project.id) }))
    .sort((a, b) => totalHours(b.logs) - totalHours(a.logs));
  const projectRows = projects.slice(0, 15).map(({ project, logs: projectLogs }) => {
    const latest = [...projectLogs].sort((a, b) => b.date.localeCompare(a.date))[0];
    const status = !projectLogs.length ? '' : projectLogs.some(log => log.status === 'On hold') ? 'At risk' : projectLogs.every(log => log.status === 'Done') ? 'Closed' : 'On track';
    return [project.code, project.name, project.type, projectLogs.length ? formatNumber(totalHours(projectLogs)) : '', status, latest?.output || latest?.task || ''];
  });
  // The teal box holds the project code; a project without one is named in the text instead (its name won't fit the box).
  const codeOf = (id: string) => workspace.projects.find(project => project.id === id)?.code ?? '';
  const highlights = (report.highlights.length ? report.highlights : logs.filter(log => log.output.trim()).slice(0, 8).map(log => ({ code: codeOf(log.projectId), highlight: codeOf(log.projectId) ? log.output : `${log.output} (${projectName(log.projectId)})`, owner: profile.employeeName }))).slice(0, 8);
  const challenges = fallbackChallenges(report, logs, projectName).slice(0, 6).map(item => [item.challenge, item.project, item.impact, item.support, item.byWhen]);
  const personalAttendance = getPersonalAttendance(report, profile.employeeName);
  const attendance = personalAttendance ? [[
    profile.employeeName.trim() || 'Employee', ...(personalAttendance.days ?? blankStandupDays()),
    `${attendanceCount(personalAttendance)}/${STANDUP_DAYS}`, personalAttendance.comment
  ]] : [];
  const categories = workspace.categories.map(category => [category, hoursFor(logs, log => log.category === category)] as [string, number]);
  const withHours = projects.filter(item => item.logs.length).map(item => [item.project.name, totalHours(item.logs)] as [string, number]);
  // The doughnut has nine styled slices: the top eight projects, then everything else as "Other".
  const projectSlices = withHours.length > 9 ? [...withHours.slice(0, 8), ['Other', withHours.slice(8).reduce((sum, [, hours]) => sum + hours, 0)] as [string, number]] : withHours;
  return {
    weekLine: `Week: ${isoWeekNumber(week)}  |  Date: ${fmtDate(week, { day: 'numeric', month: 'short', year: 'numeric' })}`,
    facilitator: profile.facilitator || profile.employeeName,
    versionLine: `Version: 1.0  |  Status: ${profile.weeklyStatus || 'Final'}`,
    totalsLine: `Total time logged: ${formatNumber(total)} h   |   Internal: ${formatNumber(byType('Internal'))} h   ·   External: ${formatNumber(byType('External'))} h   ·   Admin: ${formatNumber(byType('Admin'))} h`,
    noHours: workspace.projects.filter(project => !logs.some(log => log.projectId === project.id)).map(project => project.name).join(', ') || 'None',
    attendanceSummary: personalAttendance ? `${attendanceCount(personalAttendance)} / ${STANDUP_DAYS}` : 'Not entered',
    actions, nextActions, projectRows, highlights, challenges, attendance, categories, projectSlices
  };
}

function patchWeeklySlide(source: string, slideIndex: number, data: WeeklyDeckData) {
  let next = source;
  if (slideIndex === 1) {
    next = setRunText(next, 'Week:                 |  Date:', data.weekLine);
    if (data.facilitator) next = setRunText(next, 'Facilitator:', `Facilitator: ${data.facilitator}`);
    next = setRunText(next, 'Version:       |  Status:', data.versionLine);
  }
  if (slideIndex === 2) next = fillPptTable(next, data.actions.slice(0, 8), true);
  if (slideIndex === 3) {
    next = setRunText(next, 'Total time logged:      h   |   Internal:      h   ·   External:      h   ·   Admin:      h', data.totalsLine);
    next = setRunText(next, 'No hours logged this week:', `No hours logged this week: ${data.noHours}`);
    next = setRunText(next, 'Stand-up attendance (days out of 6):', `Stand-up attendance (days out of 6): ${data.attendanceSummary}`);
  }
  if (slideIndex === 4) {
    next = setRunText(next, 'Stand-Up Meeting Attendance', 'Personal Standup Attendance');
    next = setRunText(next, 'Team member', 'Employee');
    next = setRunText(next, 'Mark ✓ attended  ·  ✗ absent for each stand-up day. Attended = number of days present out of 6.', 'Attended is the number of days marked Present.');
    next = patchTable(next, 0, 'a', rows => rows.slice(0, 2));
    next = fillPptTable(next, data.attendance, true);
  }
  if (slideIndex === 5) next = fillPptTable(next, data.projectRows, false);
  if (slideIndex === 6) {
    // Each card is a code box (empty run), the highlight (empty run) and "Owner:", in that order.
    let empty = 0;
    next = next.replace(/<a:t><\/a:t>/g, () => { const card = data.highlights[Math.floor(empty / 2)]; const value = card ? (empty % 2 === 0 ? card.code : card.highlight) : ''; empty += 1; return `<a:t>${xml(value)}</a:t>`; });
    let owner = 0;
    next = next.replace(/<a:t>Owner:<\/a:t>/g, () => { const card = data.highlights[owner++]; return `<a:t>${xml(card?.owner ? `Owner: ${card.owner}` : 'Owner:')}</a:t>`; });
  }
  if (slideIndex === 7) next = fillPptTable(next, data.challenges, true);
  if (slideIndex === 8) next = fillPptTable(next, data.nextActions.slice(0, 10), true);
  return next;
}

export async function downloadMonthlyTemplateReport(workspace: Workspace, month: string, report: MonthlyReport, profile: ReportProfile, projectName: ProjectName, projectType: ProjectType) {
  const response = await fetch('/templates/monthly-report-template.docx');
  if (!response.ok) throw new Error('Could not load the monthly report template.');
  const zip = await JSZip.loadAsync(await response.blob());
  const data = monthlyReportData(workspace, month, report, profile, projectName, projectType, new Date().toISOString().slice(0, 10));
  zip.file('word/document.xml', fillMonthlyDocument(await readZipFile(zip, 'word/document.xml'), data));
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  download(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), `intelligile-monthly-report-${escapeFilename(month)}.docx`);
}

export async function downloadWeeklyTemplateReport(workspace: Workspace, week: string, report: WeeklyReport, profile: ReportProfile, projectName: ProjectName, projectType: ProjectType) {
  const response = await fetch('/templates/weekly-team-meeting-template.pptx');
  if (!response.ok) throw new Error('Could not load the weekly meeting template.');
  const zip = await JSZip.loadAsync(await response.blob());
  const bytes = await fillWeeklyDeck(zip, weeklyDeckData(workspace, week, report, profile, projectName, projectType, new Date().toISOString().slice(0, 10)));
  download(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }), `intelligile-weekly-team-meeting-${escapeFilename(week)}.pptx`);
}

/** Fills slides 1–8, the two charts and their embedded data sheets of a loaded weekly deck (exported for tests). */
export async function fillWeeklyDeck(zip: JSZip, data: WeeklyDeckData): Promise<Uint8Array> {
  for (let index = 1; index <= 8; index += 1) {
    const name = `ppt/slides/slide${index}.xml`;
    zip.file(name, patchWeeklySlide(await readZipFile(zip, name), index, data));
  }
  const series = [data.categories, data.projectSlices];
  const charts = ['ppt/charts/chart1.xml', 'ppt/charts/chart2.xml'];
  const workbooks = ['ppt/embeddings/Microsoft_Excel_Worksheet.xlsx', 'ppt/embeddings/Microsoft_Excel_Worksheet1.xlsx'];
  for (let index = 0; index < charts.length; index += 1) {
    const values = series[index];
    const labels = values.length ? values.map(([label]) => label) : ['No hours'];
    const numbers = values.length ? values.map(([, value]) => value) : [0];
    let chart = patchChartCache(await readZipFile(zip, charts[index]), labels, numbers);
    // The template's project doughnut has no legend, so its slices couldn't be told apart; add one on the right.
    if (index === 1 && !chart.includes('<c:legend>')) chart = chart.replace('<c:plotVisOnly', '<c:legend><c:legendPos val="r"/><c:overlay val="0"/><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1000"><a:solidFill><a:srgbClr val="333333"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr></c:legend><c:plotVisOnly');
    zip.file(charts[index], chart);
    const workbook = zip.file(workbooks[index]);
    if (!workbook) continue;
    const workbookZip = await JSZip.loadAsync(await workbook.async('uint8array'));
    const patched = patchEmbeddedWorkbook(labels, numbers);
    workbookZip.file('xl/sharedStrings.xml', patched.shared);
    workbookZip.file('xl/worksheets/sheet1.xml', patched.sheet);
    zip.file(workbooks[index], await workbookZip.generateAsync({ type: 'uint8array' }));
  }
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

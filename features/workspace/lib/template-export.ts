import JSZip from 'jszip';
import type { MonthlyReport, PlanItem, Project, ReportProfile, WeeklyReport, WorkLog, Workspace } from '../model';
import { addDays, fmtDate, formatNumber, longMonth, monday, monthMondays, parseLocal, reportMonth } from './date';

type ProjectName = (id: string) => string;
type ProjectType = (id: string) => string;

const xml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const escRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const textNode = (tag: 'w' | 'a', value: string) => new RegExp(`(<${tag}:t\\b[^>]*>)[\\s\\S]*?(</${tag}:t>)`, 'g');

function replaceText(source: string, tag: 'w' | 'a', from: string, to: string) {
  return source.replace(new RegExp(`(<${tag}:t\\b[^>]*>)([\\s\\S]*?)${escRegExp(from)}([\\s\\S]*?)(</${tag}:t>)`, 'g'), (_match, open, before, after, close) => `${open}${before}${xml(to)}${after}${close}`);
}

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

function replaceRowCells(row: string, tag: 'w' | 'a', values: string[]) {
  const cellName = tag === 'w' ? 'w:tc' : 'a:tc';
  const cellPattern = new RegExp('<' + cellName + '\\b[\\s\\S]*?</' + cellName + '>', 'g');
  let cellIndex = 0;
  return row.replace(cellPattern, cell => setTextInCell(cell, tag, values[cellIndex++] ?? ''));
}

function totalHours(logs: WorkLog[]) { return logs.reduce((sum, log) => sum + log.hours, 0); }
function hoursFor(logs: WorkLog[], test: (log: WorkLog) => boolean) { return totalHours(logs.filter(test)); }
function isoWeekNumber(iso: string) { const date = parseLocal(iso); date.setDate(date.getDate() + 3 - ((date.getDay() + 6) % 7)); const firstThursday = new Date(date.getFullYear(), 0, 4, 12); return 1 + Math.round((date.getTime() - firstThursday.getTime()) / 604800000); }
function escapeFilename(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function download(blob: Blob, filename: string) { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
function readZipFile(zip: JSZip, name: string) { const file = zip.file(name); if (!file) throw new Error(`Template is missing ${name}.`); return file.async('string'); }

function fallbackChallenges(report: MonthlyReport | WeeklyReport, logs: WorkLog[], projectName: ProjectName) {
  if (report.challenges.length) return report.challenges;
  return logs.filter(log => log.notes.trim()).slice(0, 3).map((log, index) => ({ id: `derived-${index}`, challenge: log.notes, project: projectName(log.projectId), impact: log.task, support: '', byWhen: '' }));
}

function patchMonthlyXml(source: string, workspace: Workspace, month: string, report: MonthlyReport, profile: ReportProfile, projectName: ProjectName, projectType: ProjectType) {
  const logs = workspace.logs.filter(log => reportMonth(log.date) === month);
  const internal = hoursFor(logs, log => projectType(log.projectId) === 'Internal');
  const external = hoursFor(logs, log => projectType(log.projectId) === 'External');
  const admin = hoursFor(logs, log => projectType(log.projectId) === 'Admin');
  const total = totalHours(logs);
  const weeks = monthMondays(month);
  const achievements = [...logs].sort((a, b) => Number(Boolean(b.output)) - Number(Boolean(a.output)) || b.hours - a.hours).slice(0, 6);
  const challenges = fallbackChallenges(report, logs, projectName);
  const period = weeks.length ? `${fmtDate(weeks[0], { day: 'numeric', month: 'short' })} – ${fmtDate(addDays(weeks[weeks.length - 1], 6), { day: 'numeric', month: 'short', year: 'numeric' })}` : longMonth(month);
  let next = source;
  next = replaceText(next, 'w', '[Month YYYY]', longMonth(month));
  next = replaceText(next, 'w', '[Employee Name]', profile.employeeName || '');
  next = replaceText(next, 'w', 'Draft / Final', profile.monthlyStatus || 'Final');
  next = replaceText(next, 'w', '[October 2026]', `[${longMonth(month)}]`);
  next = replaceText(next, 'w', '[DD Mon – DD Mon YYYY]', `[${period}]`);
  next = replaceText(next, 'w', '[5 Thursday 2026]', `[${fmtDate(new Date().toISOString().slice(0, 10), { day: 'numeric', weekday: 'long', year: 'numeric' })}]`);
  next = patchTable(next, 0, 'w', rows => rows.map((row, index) => {
    if (index === 0) return replaceRowCells(row, 'w', ['Employee name', profile.employeeName || '', 'Reporting month', `[${longMonth(month)}]`]);
    if (index === 1) return replaceRowCells(row, 'w', ['Position / role', profile.role || '', 'Reporting period', `[${period}]`]);
    if (index === 2) return replaceRowCells(row, 'w', ['Reports to', profile.reportsTo || '', 'Submission date', `[${fmtDate(new Date().toISOString().slice(0, 10), { day: 'numeric', weekday: 'long', year: 'numeric' })}]`]);
    return row;
  }));
  next = patchTable(next, 1, 'w', rows => rows.map((row, index) => index === 0 ? replaceRowCells(row, 'w', [`${formatNumber(total)}h`, `${formatNumber(internal)}h (${total ? Math.round(internal / total * 100) : 0}%)`, `${formatNumber(external)}h (${total ? Math.round(external / total * 100) : 0}%)`, String(logs.filter(log => log.output.trim()).length), `${profile.employeeName ? '—' : ''}`]) : row));
  next = patchTable(next, 2, 'w', rows => rows.map((row, index) => {
    if (index === 0) return row;
    const item = achievements[index - 1];
    return replaceRowCells(row, 'w', item ? [String(index), projectName(item.projectId), item.output || item.task, item.task, item.status, formatNumber(item.hours)] : [String(index), '', '', '', '', '']);
  }));
  const projects = workspace.projects.map(project => ({ project, logs: logs.filter(log => log.projectId === project.id), total: hoursFor(logs, log => log.projectId === project.id) })).filter(item => item.total > 0).sort((a, b) => b.total - a.total);
  const rowsByType = (type: string, max: number) => projects.filter(item => item.project.type === type).slice(0, max);
  const allocationRow = (item: { project: Project; logs: WorkLog[]; total: number } | undefined) => item ? [item.project.name, ...weeks.slice(0, 5).map(week => formatNumber(hoursFor(item.logs, log => monday(log.date) === week))), ...Array.from({ length: Math.max(0, 5 - weeks.length) }, () => ''), formatNumber(item.total), `${total ? Math.round(item.total / total * 1000) / 10 : 0}%`] : ['', '', '', '', '', '', '', ''];
  next = patchTable(next, 3, 'w', rows => rows.map((row, index) => {
    if (index >= 2 && index <= 8) return replaceRowCells(row, 'w', allocationRow(rowsByType('Internal', 7)[index - 2]));
    if (index === 9) return replaceRowCells(row, 'w', ['Subtotal – Internal', ...weeks.slice(0, 5).map(week => formatNumber(hoursFor(logs, log => projectType(log.projectId) === 'Internal' && monday(log.date) === week))), ...Array.from({ length: Math.max(0, 5 - weeks.length) }, () => ''), formatNumber(internal), `${total ? Math.round(internal / total * 1000) / 10 : 0}%`]);
    if (index >= 11 && index <= 16) return replaceRowCells(row, 'w', allocationRow(rowsByType('External', 6)[index - 11]));
    if (index === 18) return replaceRowCells(row, 'w', ['Subtotal – External', ...weeks.slice(0, 5).map(week => formatNumber(hoursFor(logs, log => projectType(log.projectId) === 'External' && monday(log.date) === week))), ...Array.from({ length: Math.max(0, 5 - weeks.length) }, () => ''), formatNumber(external), `${total ? Math.round(external / total * 1000) / 10 : 0}%`]);
    if (index === 20) return replaceRowCells(row, 'w', ['Administrative & other', ...weeks.slice(0, 5).map(week => formatNumber(hoursFor(logs, log => projectType(log.projectId) === 'Admin' && monday(log.date) === week))), ...Array.from({ length: Math.max(0, 5 - weeks.length) }, () => ''), formatNumber(admin), `${total ? Math.round(admin / total * 1000) / 10 : 0}%`]);
    if (index === 21) return replaceRowCells(row, 'w', ['TOTAL HOURS', ...weeks.slice(0, 5).map(week => formatNumber(hoursFor(logs, log => monday(log.date) === week))), ...Array.from({ length: Math.max(0, 5 - weeks.length) }, () => ''), formatNumber(total), '100%']);
    return row;
  }));
  next = patchTable(next, 4, 'w', rows => rows.map((row, index) => {
    if (index === 0) return row;
    const item = challenges[index - 1];
    return replaceRowCells(row, 'w', [String(index), item?.challenge ?? '', item?.project ? `${item.project}${item.impact ? `: ${item.impact}` : ''}` : '', item?.support ?? '']);
  }));
  next = patchTable(next, 5, 'w', rows => rows.map((row, index) => {
    if (index === 0) return row;
    const item = report.priorities[index - 1];
    return replaceRowCells(row, 'w', item ? [item.project, item.priority, item.targetDate, item.estimatedHours] : ['', '', '', '']);
  }));
  return next;
}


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

function patchEmbeddedWorkbook(source: string, labels: string[], values: number[]) {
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

const shortDate = (iso: string) => (iso ? fmtDate(iso, { day: 'numeric', month: 'short' }) : '');

/** A plan item's status in the deck's vocabulary (Done · In progress · Delayed · Cancelled), keeping the app's own words otherwise. */
function planStatus(item: PlanItem, today: string) {
  if (item.status === 'Done') return 'Done';
  if (item.dueDate && item.dueDate < today) return 'Delayed';
  return item.status;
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
  const actions = report.actions.length
    ? report.actions.map(item => [item.action, item.project, item.dueDate, item.status, item.comment])
    : plan.map(item => [item.action, item.projectId ? projectName(item.projectId) : '', shortDate(item.dueDate), planStatus(item, today), item.notes]);
  const nextActions = report.nextActions.length
    ? report.nextActions.map(item => [item.action, item.project, item.dueDate, item.priority])
    : nextPlan.filter(item => item.status !== 'Done').map(item => [item.action, item.projectId ? projectName(item.projectId) : '', shortDate(item.dueDate), item.priority]);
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
  // Days are left blank: the app records how many stand-ups someone attended, not which ones.
  const attendance = report.attendance.slice(0, 8).map(item => [item.name, '', '', '', '', '', '', `${item.attendedDays}/6`, item.comment]);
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
    attendanceSummary: report.attendance.length ? `${report.attendance.reduce((sum, item) => sum + item.attendedDays, 0)} / ${report.attendance.length * 6}` : 'Not entered',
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
  if (slideIndex === 4) next = fillPptTable(next, data.attendance, true);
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
  const source = await readZipFile(zip, 'word/document.xml');
  zip.file('word/document.xml', patchMonthlyXml(source, workspace, month, report, profile, projectName, projectType));
  download(await zip.generateAsync({ type: 'blob' }), `intelligile-monthly-report-${escapeFilename(month)}.docx`);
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
    const patched = patchEmbeddedWorkbook('', labels, numbers);
    workbookZip.file('xl/sharedStrings.xml', patched.shared);
    workbookZip.file('xl/worksheets/sheet1.xml', patched.sheet);
    zip.file(workbooks[index], await workbookZip.generateAsync({ type: 'uint8array' }));
  }
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

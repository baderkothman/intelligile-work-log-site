import JSZip from 'jszip';
import type { MonthlyReport, Project, ReportProfile, WeeklyReport, WorkLog, Workspace } from '../model';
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

function setCellInRow(row: string, index: number, tag: 'w' | 'a', value: string) {
  let cellIndex = 0;
  return row.replace(new RegExp(`<${tag}:t[co]\\b[\\s\\S]*?</${tag}:t[co]>`, 'g'), cell => {
    if (cellIndex++ !== index) return cell;
    return setTextInCell(cell, tag, value);
  });
}

function patchTableLegacy(source: string, tableIndex: number, tag: 'w' | 'a', patchRows: (rows: string[]) => string[]) {
  let tableIndexSeen = 0;
  const tablePattern = tag === 'w' ? /<w:tbl\\b[\\s\\S]*?<\/w:tbl>/g : /<a:tbl\\b[\\s\\S]*?<\/a:tbl>/g;
  const rowPattern = tag === 'w' ? /<w:tr\\b[\\s\\S]*?<\/w:tr>/g : /<a:tr\\b[\\s\\S]*?<\/a:tr>/g;
  return source.replace(tablePattern, table => {
    if (tableIndexSeen++ !== tableIndex) return table;
    const rows = table.match(rowPattern) ?? [];
    const nextRows = patchRows(rows);
    let rowIndex = 0;
    return table.replace(rowPattern, () => nextRows[rowIndex++] ?? '');
  });
}

function replaceRowCellsLegacy(row: string, tag: 'w' | 'a', values: string[]) {
  let cellIndex = 0;
  const cellPattern = tag === 'w' ? /<w:tc\\b[\\s\\S]*?<\/w:tc>/g : /<a:tc\\b[\\s\\S]*?<\/a:tc>/g;
  return row.replace(cellPattern, cell => setTextInCell(cell, tag, values[cellIndex++] ?? ''));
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

function patchPptTable(source: string, tableIndex: number, rowsToFill: string[][]) {
  return patchTable(source, tableIndex, 'a', rows => rows.map((row, index) => index === 0 ? row : replaceRowCells(row, 'a', rowsToFill[index - 1] ?? [])));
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

function patchWeeklySlide(source: string, slideIndex: number, workspace: Workspace, week: string, report: WeeklyReport, profile: ReportProfile, projectName: ProjectName, projectType: ProjectType) {
  const logs = workspace.logs.filter(log => monday(log.date) === week);
  const total = totalHours(logs);
  const internal = hoursFor(logs, log => projectType(log.projectId) === 'Internal');
  const external = hoursFor(logs, log => projectType(log.projectId) === 'External');
  const admin = hoursFor(logs, log => projectType(log.projectId) === 'Admin');
  const challenges = fallbackChallenges(report, logs, projectName);
  const highlights = report.highlights.length ? report.highlights : logs.filter(log => log.output.trim() || log.status === 'Done').slice(0, 8).map((log, index) => ({ id: `derived-${index}`, code: projectName(log.projectId), highlight: log.output || log.task, owner: profile.employeeName }));
  let next = source;
  next = replaceText(next, 'a', 'Week [NN]  |  [DD Mon YYYY]', `Week ${isoWeekNumber(week)}  |  ${fmtDate(week, { day: 'numeric', month: 'short', year: 'numeric' })}`);
  next = replaceText(next, 'a', 'V1.0  |  Status: final', `V1.0  |  Status: ${profile.weeklyStatus || 'Final'}`);
  next = replaceText(next, 'a', 'Total time logged: [__] h   |   Internal: [__] h   ·   External: [__] h   ·   Admin: [__] h', `Total time logged: ${formatNumber(total)} h   |   Internal: ${formatNumber(internal)} h   ·   External: ${formatNumber(external)} h   ·   Admin: ${formatNumber(admin)} h`);
  next = replaceText(next, 'a', 'No hours logged this week: [project codes]', `No hours logged this week: ${workspace.projects.filter(project => !logs.some(log => log.projectId === project.id)).map(project => project.name).join(', ') || 'None'}`);
  next = replaceText(next, 'a', 'Stand-up attendance (days out of 6): [--]', `Stand-up attendance (days out of 6): ${report.attendance.length ? `${report.attendance.reduce((sum, item) => sum + item.attendedDays, 0)} / ${report.attendance.length * 6}` : 'Not entered'}`);
  const projectRows = workspace.projects.slice(0, 15).map(project => { const projectLogs = logs.filter(log => log.projectId === project.id); const last = [...projectLogs].sort((a, b) => b.date.localeCompare(a.date))[0]; const status = projectLogs.length ? (projectLogs.some(log => log.status === 'On hold') ? 'At risk' : projectLogs.every(log => log.status === 'Done') ? 'Closed' : 'On track') : ''; return [project.name.slice(0, 26), project.name, project.type, formatNumber(totalHours(projectLogs)), status, last?.output || last?.task || '']; });
  if (slideIndex === 2) next = patchPptTable(next, 0, report.actions.map(item => [item.action, item.project, item.dueDate, item.status, item.comment]));
  if (slideIndex === 4) next = patchPptTable(next, 0, report.attendance.map(item => [item.name, ...Array.from({ length: 6 }, (_, index) => index < item.attendedDays ? '✓' : '✗'), `${item.attendedDays} /6`, item.comment]));
  if (slideIndex === 5) next = patchPptTable(next, 0, projectRows);
  if (slideIndex === 7) next = patchPptTable(next, 0, challenges.map(item => [item.challenge, item.project, item.impact, item.support, item.byWhen]));
  if (slideIndex === 8) next = patchPptTable(next, 0, report.nextActions.map(item => [item.action, item.project, item.dueDate, item.priority]));
  if (slideIndex === 6) {
    let codeIndex = 0;
    next = next.replace(/<a:t>Code<\/a:t>/g, () => `<a:t>${xml(highlights[codeIndex++]?.code || '')}</a:t>`);
    let highlightIndex = 0;
    next = next.replace(/<a:t>\[Key output delivered or milestone reached\]<\/a:t>/g, () => `<a:t>${xml(highlights[highlightIndex]?.highlight || '')}</a:t>`).replace(/<a:t>Owner: \[Name\]<\/a:t>/g, () => `<a:t>${xml(highlights[highlightIndex++]?.owner || '')}</a:t>`);
  }
  next = replaceText(next, 'a', '[Name]', profile.facilitator || profile.employeeName || '');
  return { xml: next, chartCategories: workspace.categories.map(category => [category, hoursFor(logs, log => log.category === category)] as [string, number]).filter(([, value]) => value > 0), chartProjects: workspace.projects.map(project => [project.name, hoursFor(logs, log => log.projectId === project.id)] as [string, number]).filter(([, value]) => value > 0) };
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
  const result = { xml: '', chartCategories: [] as [string, number][], chartProjects: [] as [string, number][] };
  for (let index = 1; index <= 8; index += 1) {
    const name = `ppt/slides/slide${index}.xml`;
    const source = await readZipFile(zip, name);
    const patched = patchWeeklySlide(source, index, workspace, week, report, profile, projectName, projectType);
    zip.file(name, patched.xml);
    if (index === 3) { result.chartCategories = patched.chartCategories; result.chartProjects = patched.chartProjects; }
  }
  for (const [chartName, values] of [['ppt/charts/chart1.xml', result.chartCategories], ['ppt/charts/chart2.xml', result.chartProjects]] as const) {
    const source = await readZipFile(zip, chartName);
    const labels = values.length ? values.map(([label]) => label) : ['No hours'];
    const numbers = values.length ? values.map(([, value]) => value) : [0];
    zip.file(chartName, patchChartCache(source, labels, numbers));
  }
  const workbookNames = ['ppt/embeddings/Microsoft_Excel_Worksheet.xlsx', 'ppt/embeddings/Microsoft_Excel_Worksheet1.xlsx'];
  const workbookValues = [result.chartCategories, result.chartProjects];
  for (let index = 0; index < workbookNames.length; index += 1) {
    const workbook = zip.file(workbookNames[index]);
    if (!workbook) continue;
    const workbookZip = await JSZip.loadAsync(await workbook.async('blob'));
    const values = workbookValues[index];
    const labels = values.length ? values.map(([label]) => label) : ['No hours'];
    const numbers = values.length ? values.map(([, value]) => value) : [0];
    const patched = patchEmbeddedWorkbook('', labels, numbers);
    workbookZip.file('xl/sharedStrings.xml', patched.shared);
    workbookZip.file('xl/worksheets/sheet1.xml', patched.sheet);
    zip.file(workbookNames[index], await workbookZip.generateAsync({ type: 'blob' }));
  }
  download(await zip.generateAsync({ type: 'blob' }), `intelligile-weekly-team-meeting-${escapeFilename(week)}.pptx`);
}

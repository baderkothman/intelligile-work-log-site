import { DEFAULT_CATEGORIES, DEFAULT_STATUSES, PROJECT_CODE_MAX, PROJECT_TYPES, type Workspace } from '../model';
import { parseDuration } from './duration';
import { normalizeImportedDate, parseCsv } from './export';
import { nextProjectCode } from './projectCode';

const clean = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Minutes for one CSV row. "Hours" may be decimal hours (1.5, 0.6667) or written out ("1h 30m"); "Time spent" is read
 * when Hours is blank or missing. Values are rounded to the minute and must land on a 5-minute step, so the workbook's
 * thirds (0.6667 → 40m, 0.3333 → 20m) import cleanly while 0.1 (6 minutes) is refused.
 */
export function importedMinutes(hoursCell: string, timeSpentCell: string): number | null {
  const minutes = parseDuration(hoursCell) ?? parseDuration(timeSpentCell);
  if (minutes === null || minutes <= 0 || minutes > 24 * 60 || minutes % 5) return null;
  return minutes;
}

/** Adds the rows of a daily-log CSV to a copy of the workspace. Invalid rows are counted and skipped, never guessed. */
export function importCsvEntries(current: Workspace, text: string, makeId: () => string): { workspace: Workspace; added: number; skipped: number } {
  const rows = parseCsv(text.replace(/^﻿/, ''));
  if (rows.length < 2) throw new Error('CSV has no data rows.');
  const headers = rows[0].map(clean);
  const get = (row: string[], keys: string[]) => { for (const key of keys) { const index = headers.indexOf(clean(key)); if (index >= 0) return row[index] ?? ''; } return ''; };
  if (!['date', 'project', 'task description'].every(header => headers.includes(header)) || !(headers.includes('hours') || headers.includes('time spent'))) throw new Error('CSV must include Date, Project, Task description, and Hours (or Time spent) columns.');
  const next = structuredClone(current);
  let added = 0; let skipped = 0;
  for (const row of rows.slice(1)) {
    const date = normalizeImportedDate(get(row, ['Date']));
    const task = get(row, ['Task description', 'Task']).trim();
    const name = get(row, ['Project']).trim();
    const minutes = importedMinutes(get(row, ['Hours']), get(row, ['Time spent']));
    if (!date || !task || !name || minutes === null) { skipped += 1; continue; }
    const category = get(row, ['Task category', 'Category']).trim() || DEFAULT_CATEGORIES[6];
    const output = get(row, ['Output / deliverable', 'Output']).trim();
    const status = get(row, ['Status']).trim() || (output ? DEFAULT_STATUSES[0] : 'In progress');
    let project = next.projects.find(item => item.name.toLowerCase() === name.toLowerCase());
    if (!project) {
      const rawType = get(row, ['Type']).trim();
      const type = PROJECT_TYPES.find(item => item.toLowerCase() === rawType.toLowerCase()) ?? 'Internal';
      const rawCode = get(row, ['Project code', 'Code']).trim().toUpperCase().slice(0, PROJECT_CODE_MAX);
      const code = rawCode && !next.projects.some(item => item.code.toUpperCase() === rawCode) ? rawCode : nextProjectCode(type, [...next.projects.map(item => item.code), ...next.trash.flatMap(item => item.kind === 'project' ? [item.project.code] : [])]);
      project = { id: `import-${makeId()}`, code, name, type };
      next.projects.push(project);
    }
    if (!next.categories.includes(category)) next.categories.push(category);
    if (!next.statuses.includes(status)) next.statuses.push(status);
    next.logs.push({ id: `import-${makeId()}`, date, projectId: project.id, task, category, hours: minutes / 60, status, output, notes: get(row, ['Notes / challenges', 'Notes']).trim() });
    added += 1;
  }
  return { workspace: next, added, skipped };
}

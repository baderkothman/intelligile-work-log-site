import { isValidDate } from './date';
import { DEFAULT_CATEGORIES, type Workspace } from '../model';
import { validateWorkspace } from './validation';
import { csvHours, formatHours } from './duration';

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const csvCell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;

export function toCsv(workspace: Workspace, projectName: (id: string) => string, projectType: (id: string) => string, monday: (date: string) => string, day: (date: string) => string) {
  const headings = ['Date', 'Day', 'Week start (Mon)', 'Project', 'Type', 'Task description', 'Task category', 'Hours', 'Time spent', 'Status', 'Output / deliverable', 'Notes / challenges'];
  const rows = [...workspace.logs].sort((a, b) => b.date.localeCompare(a.date)).map(log => [log.date, day(log.date), monday(log.date), projectName(log.projectId), projectType(log.projectId), log.task, log.category, csvHours(log.hours), formatHours(log.hours), log.status, log.output, log.notes]);
  return '\ufeff' + [headings, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
}

export function parseCsv(text: string) {
  const rows: string[][] = []; let row: string[] = []; let value = ''; let quoted = false;
  for (let index = 0; index < text.length; index += 1) { const char = text[index]; if (char === '"') { if (quoted && text[index + 1] === '"') { value += '"'; index += 1; } else quoted = !quoted; } else if (char === ',' && !quoted) { row.push(value); value = ''; } else if ((char === '\n' || char === '\r') && !quoted) { if (char === '\r' && text[index + 1] === '\n') index += 1; row.push(value); if (row.some(cell => cell.trim())) rows.push(row); row = []; value = ''; } else value += char; }
  if (value || row.length) { row.push(value); if (row.some(cell => cell.trim())) rows.push(row); }
  return rows;
}

export function normalizeImportedDate(input: string) {
  const value = input.trim(); if (isValidDate(value.slice(0, 10))) return value.slice(0, 10);
  const match = value.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); if (!match) return null;
  const first = Number(match[1]); const second = Number(match[2]); const month = first > 12 ? second : first; const day = first > 12 ? first : second; const candidate = `${match[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`; return isValidDate(candidate) ? candidate : null;
}

export function parseJsonBackup(text: string) { if (new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) throw new Error('Backup file is too large.'); return validateWorkspace(JSON.parse(text)); }
export { DEFAULT_CATEGORIES };

import type { Project, ProjectType } from '../model';
import { PROJECT_CODE_MAX } from '../model';

// Codes read PREFIX-NN, the prefix coming from the project type: INT-01, EXT-02, ADM-03.
const PREFIX: Record<ProjectType, string> = { Internal: 'INT', External: 'EXT', Admin: 'ADM' };
export const PROJECT_CODE_PATTERN = /^[A-Z0-9]+(?:[-_][A-Z0-9]+)*$/;

export const normalizeProjectCode = (value: string) => value.trim().toUpperCase();

/** The next free code for a type. `usedCodes` should include codes of deleted-but-restorable projects so a restore never collides. */
export function nextProjectCode(type: ProjectType, usedCodes: Iterable<string>): string {
  const prefix = PREFIX[type];
  const used = new Set<string>();
  let highest = 0;
  for (const raw of usedCodes) {
    const code = normalizeProjectCode(raw);
    used.add(code);
    const match = code.match(new RegExp(`^${prefix}-(\\d+)$`));
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  let number = highest + 1;
  let code = `${prefix}-${String(number).padStart(2, '0')}`;
  while (used.has(code)) { number += 1; code = `${prefix}-${String(number).padStart(2, '0')}`; }
  return code;
}

/** A message when `code` can't be used, otherwise null. `selfId` is the project being edited (its own code never conflicts). */
export function projectCodeProblem(code: string, projects: readonly Pick<Project, 'id' | 'code'>[], selfId?: string): string | null {
  const value = normalizeProjectCode(code);
  if (!value) return 'Enter a project code.';
  if (value.length > PROJECT_CODE_MAX) return `Use at most ${PROJECT_CODE_MAX} characters.`;
  if (!PROJECT_CODE_PATTERN.test(value)) return 'Use letters and numbers, with - or _ between parts (for example EXT-01).';
  if (projects.some(project => project.id !== selfId && normalizeProjectCode(project.code) === value)) return `The code ${value} is already used by another project.`;
  return null;
}

export const projectNameProblem = (name: string, projects: readonly Pick<Project, 'id' | 'name'>[], selfId?: string): string | null => {
  const value = name.trim();
  if (!value) return 'Enter a project name.';
  if (projects.some(project => project.id !== selfId && project.name.trim().toLowerCase() === value.toLowerCase())) return 'A project with this name already exists.';
  return null;
};

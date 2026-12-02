import type { WorkLog } from '../model';
import { isDone } from './hours';

export const OUTPUT_REQUIRED_MESSAGE = 'Add the outputs or deliverables before marking this entry Done.';

/** Done work must say what was delivered. Whitespace-only text is the same as nothing. */
export const outputRequired = (status: string, output: string) => isDone(status) && output.trim() === '';

/**
 * Business rules applied whenever an entry is created or changed. They run on writes only: entries saved before a
 * rule existed still load, and stay as they are until someone edits them.
 */
export function assertLogRules(log: Pick<WorkLog, 'status' | 'output'>) {
  if (outputRequired(log.status, log.output)) throw new Error(OUTPUT_REQUIRED_MESSAGE);
}

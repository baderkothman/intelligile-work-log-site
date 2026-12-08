'use client';

import { useState } from 'react';
import { ArchiveRestore, Link2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Project, ProjectType, TrashItem } from '../model';
import { fmtDate, longMonth } from '../lib/date';
import type { OrphanPlanProject, PlanScope } from '../lib/plans';
import { ProjectModal } from './EntryDialogs';
import { SelectField } from './fields';

const SHOWN = 3;
const periodText = (scope: PlanScope, period: string) => (scope === 'weekly' ? `week of ${fmtDate(period, { month: 'short', day: 'numeric' })}` : longMonth(period));
const actions = (count: number) => `${count} action${count === 1 ? '' : 's'}`;

type Props = {
  orphans: OrphanPlanProject[];
  projects: Project[];
  trash: TrashItem[];
  suggestCode: (type: ProjectType) => string;
  /** Creates a project with the missing id so its actions resolve as they are. Returns a problem to show, or null. */
  onCreate: (input: Omit<Project, 'id'>, id: string) => string | null;
  onLink: (fromId: string, toId: string, count: number) => void;
  onRestore: (trashId: string) => void;
  onLater: () => void;
};

/**
 * Shown when plan actions point to a project that isn't in the workspace. The person chooses, per missing project, to
 * create one, link the actions to an existing project, or restore it from the Recycle Bin. Nothing is removed or unlinked
 * without that choice; "Decide later" leaves everything as it is.
 */
export function MissingProjectsDialog({ orphans, projects, trash, suggestCode, onCreate, onLink, onRestore, onLater }: Props) {
  const [creatingFor, setCreatingFor] = useState<string | null>(null);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const trashed = (projectId: string) => trash.find((item): item is Extract<TrashItem, { kind: 'project' }> => item.kind === 'project' && item.project.id === projectId);

  return <>
    <Dialog open onOpenChange={open => { if (!open) onLater(); }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-[1.05rem]">Some actions need a project</DialogTitle>
          <DialogDescription>These actions are linked to a project that isn&apos;t in your workspace. Choose what to do with each group. Nothing is deleted.</DialogDescription>
        </DialogHeader>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {orphans.map(group => {
            const inBin = trashed(group.projectId);
            const choice = choices[group.projectId] ?? '';
            return <li key={group.projectId} className="rounded-2xl border p-4">
              <p className="text-sm font-medium">{inBin ? `${actions(group.items.length)} ${group.items.length === 1 ? 'belongs' : 'belong'} to "${inBin.project.name}", which is in the Recycle Bin` : `${actions(group.items.length)} with a missing project`}</p>
              <ul className="m-0 mt-1 list-none p-0 text-sm text-muted-foreground">
                {group.items.slice(0, SHOWN).map(({ scope, period, item }) => <li key={`${scope}-${period}-${item.id}`} className="truncate">&ldquo;{item.action}&rdquo; · {periodText(scope, period)}</li>)}
                {group.items.length > SHOWN && <li>and {group.items.length - SHOWN} more</li>}
              </ul>
              <div className="mt-3 flex flex-wrap items-end gap-2">
                {inBin && <Button variant="outline" className="h-10" onClick={() => onRestore(inBin.id)}><ArchiveRestore data-icon="inline-start" />Restore project</Button>}
                <Button variant="outline" className="h-10" onClick={() => setCreatingFor(group.projectId)}><Plus data-icon="inline-start" />Create a project</Button>
                {projects.length > 0 && <>
                  <SelectField className="min-w-48 flex-1" label="Or link to" value={choice} placeholder="Choose a project" onValueChange={value => setChoices(current => ({ ...current, [group.projectId]: value }))} options={projects.map(project => ({ value: project.id, label: project.name }))} />
                  <Button className="h-10" disabled={!choice} onClick={() => onLink(group.projectId, choice, group.items.length)}><Link2 data-icon="inline-start" />Link</Button>
                </>}
              </div>
            </li>;
          })}
        </ul>
        <DialogFooter><Button variant="ghost" onClick={onLater}>Decide later</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    {creatingFor && <ProjectModal projects={projects} suggestCode={suggestCode} onClose={() => setCreatingFor(null)}
      onSave={input => { const problem = onCreate(input, creatingFor); if (!problem) setCreatingFor(null); return problem; }} />}
  </>;
}

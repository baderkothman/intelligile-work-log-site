'use client';

import { useEffect, useState } from 'react';
import { ArchiveRestore, Info, Trash2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { TRASH_RETENTION_HOURS, type TrashItem } from '../model';
import { TRASH_KIND_LABEL, expiresAt, formatRemaining, isExpired, remainingMs } from '../lib/trash';
import { EmptyState, PageHeading, Panel } from './ui';

const stamp = (ms: number) => new Date(ms).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
// Under six hours left reads as urgent; the text always says the time, so colour is never the only cue.
const URGENT_MS = 6 * 60 * 60 * 1000;

export function RecycleBinView({ items, onRestore }: { items: TrashItem[]; onRestore: (item: TrashItem) => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const interval = window.setInterval(() => setNow(Date.now()), 30_000); return () => window.clearInterval(interval); }, []);
  // An item that has just expired is hidden at once; the workspace removes it for good on its next purge.
  const live = items.filter(item => !isExpired(item, now)).sort((a, b) => b.deletedAt - a.deletedAt);

  return <>
    <PageHeading title="Recycle Bin" subtitle={`Deleted entries, projects, actions, milestones and board tasks stay here for ${TRASH_RETENTION_HOURS} hours. Restore what you need before then; everything else is removed permanently.`} />
    <Alert variant="info" className="mb-(--wl-gap)"><Info /><AlertDescription>Items in the Recycle Bin are left out of your totals, reports, exports and search. Restoring one puts it back exactly as it was.</AlertDescription></Alert>
    <Panel>
      {live.length ? <Table aria-label="Deleted items">
        <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Type</TableHead><TableHead>Deleted</TableHead><TableHead>Expires</TableHead><TableHead>Time left</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
        <TableBody>{live.map(item => { const left = remainingMs(item, now); return <TableRow key={item.id}>
          <TableCell className="max-w-80"><p className="text-sm font-semibold [overflow-wrap:anywhere]">{item.label}</p>{item.kind === 'log' && <p className="text-xs text-muted-foreground">{item.log.date}</p>}{item.kind === 'milestone' && item.tasks.length > 0 && <p className="text-xs text-muted-foreground">With {item.tasks.length} task{item.tasks.length === 1 ? '' : 's'}</p>}{item.kind === 'project' && (item.milestones.length > 0 || item.tasks.length > 0) && <p className="text-xs text-muted-foreground">With its board ({item.milestones.length} milestone{item.milestones.length === 1 ? '' : 's'}, {item.tasks.length} task{item.tasks.length === 1 ? '' : 's'})</p>}</TableCell>
          <TableCell><Badge variant="outline">{TRASH_KIND_LABEL[item.kind]}</Badge></TableCell>
          <TableCell className="whitespace-nowrap">{stamp(item.deletedAt)}</TableCell>
          <TableCell className="whitespace-nowrap">{stamp(expiresAt(item))}</TableCell>
          <TableCell className={cn('whitespace-nowrap', left < URGENT_MS && 'font-semibold text-[var(--wl-chip-hold-fg)]')}>{formatRemaining(left)}</TableCell>
          <TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => onRestore(item)} aria-label={`Restore ${TRASH_KIND_LABEL[item.kind].toLowerCase()} "${item.label}"`}><ArchiveRestore data-icon="inline-start" />Restore</Button></TableCell>
        </TableRow>; })}</TableBody>
      </Table> : <EmptyState icon={Trash2} title="The Recycle Bin is empty" description="When you delete an entry, project, action, milestone or board task it waits here so you can bring it back." />}
    </Panel>
    {live.length > 0 && <p className="mt-3 text-xs text-muted-foreground">Times are shown in your local time zone.</p>}
  </>;
}

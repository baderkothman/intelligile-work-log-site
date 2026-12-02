'use client';

import { useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import RestoreFromTrashRoundedIcon from '@mui/icons-material/RestoreFromTrashRounded';
import DeleteSweepRoundedIcon from '@mui/icons-material/DeleteSweepRounded';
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
    <PageHeading title="Recycle Bin" subtitle={`Deleted entries, projects and actions stay here for ${TRASH_RETENTION_HOURS} hours. Restore what you need before then; everything else is removed permanently.`} />
    <Alert severity="info" icon={<DeleteSweepRoundedIcon />} sx={{ mb: 2 }}>Items in the Recycle Bin are left out of your totals, reports, exports and search. Restoring one puts it back exactly as it was.</Alert>
    <Panel>
      {live.length ? <TableContainer><Table size="small" aria-label="Deleted items">
        <TableHead><TableRow><TableCell>Name</TableCell><TableCell>Type</TableCell><TableCell>Deleted</TableCell><TableCell>Expires</TableCell><TableCell>Time left</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
        <TableBody>{live.map(item => { const left = remainingMs(item, now); return <TableRow key={item.id} hover>
          <TableCell sx={{ maxWidth: 320 }}><Typography variant="body2" fontWeight={800} sx={{ overflowWrap: 'anywhere' }}>{item.label}</Typography>{item.kind === 'log' && <Typography variant="caption" color="text.secondary">{item.log.date}</Typography>}</TableCell>
          <TableCell><Chip size="small" variant="outlined" label={TRASH_KIND_LABEL[item.kind]} /></TableCell>
          <TableCell sx={{ whiteSpace: 'nowrap' }}>{stamp(item.deletedAt)}</TableCell>
          <TableCell sx={{ whiteSpace: 'nowrap' }}>{stamp(expiresAt(item))}</TableCell>
          <TableCell sx={{ whiteSpace: 'nowrap', color: left < URGENT_MS ? 'var(--wl-chip-hold-fg)' : undefined, fontWeight: left < URGENT_MS ? 800 : 400 }}>{formatRemaining(left)}</TableCell>
          <TableCell align="right"><Button size="small" variant="outlined" startIcon={<RestoreFromTrashRoundedIcon />} onClick={() => onRestore(item)} aria-label={`Restore ${TRASH_KIND_LABEL[item.kind].toLowerCase()} "${item.label}"`}>Restore</Button></TableCell>
        </TableRow>; })}</TableBody>
      </Table></TableContainer> : <Box><EmptyState icon={DeleteSweepRoundedIcon} title="The Recycle Bin is empty" description="When you delete an entry, project or action it waits here so you can bring it back." /></Box>}
    </Panel>
    {live.length > 0 && <Stack sx={{ mt: 1.5 }}><Typography variant="caption" color="text.secondary">Times are shown in your local time zone.</Typography></Stack>}
  </>;
}

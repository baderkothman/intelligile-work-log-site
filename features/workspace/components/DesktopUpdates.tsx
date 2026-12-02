'use client';

import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { Update } from '@tauri-apps/plugin-updater';
import { isDesktopApp } from '../lib/desktop';
import { Panel } from './ui';

type State = { kind: 'idle' } | { kind: 'checking' } | { kind: 'current' } | { kind: 'available'; update: Update } | { kind: 'installing' } | { kind: 'error'; message: string };

/** Desktop-only card in Settings: checks for a signed update, installs it, and relaunches. Renders nothing in a browser. */
export function DesktopUpdates() {
  const [desktop, setDesktop] = useState(false);
  const [state, setState] = useState<State>({ kind: 'idle' });
  useEffect(() => { setDesktop(isDesktopApp()); }, []);

  const check = async () => {
    setState({ kind: 'checking' });
    try {
      const { check: checkForUpdate } = await import('@tauri-apps/plugin-updater');
      const update = await checkForUpdate();
      setState(update ? { kind: 'available', update } : { kind: 'current' });
    } catch (error) {
      setState({ kind: 'error', message: error instanceof Error ? error.message : String(error) });
    }
  };
  // Check quietly once when Settings opens; failures (offline, no release yet) stay silent until the user asks.
  useEffect(() => { if (desktop) void check(); }, [desktop]);

  const install = async (update: Update) => {
    setState({ kind: 'installing' });
    try {
      await update.downloadAndInstall();
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    } catch (error) {
      setState({ kind: 'error', message: error instanceof Error ? error.message : String(error) });
    }
  };

  if (!desktop) return null;
  const busy = state.kind === 'checking' || state.kind === 'installing';
  return <Panel sx={{ mb: 2.5 }}><Box sx={{ p: 2.5 }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5}>
      <Box><Typography variant="h6">App updates</Typography><Typography variant="caption" color="text.secondary">Updates are signed and verified before they install. Your workspace is kept.</Typography></Box>
      {state.kind === 'available'
        ? <Button variant="contained" onClick={() => void install(state.update)} sx={{ flexShrink: 0 }}>Install {state.update.version} and restart</Button>
        : <Button variant="outlined" disabled={busy} onClick={() => void check()} sx={{ flexShrink: 0 }}>{state.kind === 'checking' ? 'Checking…' : state.kind === 'installing' ? 'Installing…' : 'Check for updates'}</Button>}
    </Stack>
    {state.kind === 'current' && <Alert severity="success" sx={{ mt: 2 }}>You're on the latest version.</Alert>}
    {state.kind === 'available' && <Alert severity="info" sx={{ mt: 2 }}>Version {state.update.version} is available.</Alert>}
    {state.kind === 'error' && <Alert severity="warning" sx={{ mt: 2 }}>Couldn't check for updates: {state.message}</Alert>}
  </Box></Panel>;
}

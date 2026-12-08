'use client';

import { useEffect, useState } from 'react';
import { CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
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
  return <Panel className="mb-5"><div className="p-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="text-[1.05rem] font-semibold">App updates</h2><p className="text-xs text-muted-foreground">Updates are signed and verified before they install. Your workspace is kept.</p></div>
      {state.kind === 'available'
        ? <Button onClick={() => void install(state.update)} className="shrink-0">Install {state.update.version} and restart</Button>
        : <Button variant="outline" disabled={busy} onClick={() => void check()} className="shrink-0">{state.kind === 'checking' ? 'Checking…' : state.kind === 'installing' ? 'Installing…' : 'Check for updates'}</Button>}
    </div>
    {state.kind === 'current' && <Alert variant="success" className="mt-4"><CircleCheck /><AlertDescription>You&apos;re on the latest version.</AlertDescription></Alert>}
    {state.kind === 'available' && <Alert variant="info" className="mt-4"><Info /><AlertDescription>Version {state.update.version} is available.</AlertDescription></Alert>}
    {state.kind === 'error' && <Alert variant="warning" className="mt-4"><TriangleAlert /><AlertDescription>Couldn&apos;t check for updates: {state.message}</AlertDescription></Alert>}
  </div></Panel>;
}

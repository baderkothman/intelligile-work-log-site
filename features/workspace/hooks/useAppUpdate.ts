'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { Update } from '@tauri-apps/plugin-updater';
import { isDesktopApp } from '../lib/desktop';

const TOAST_ID = 'app-update';
// First check a few seconds after launch (so startup stays quick), then every few hours while the app stays open.
const FIRST_CHECK_MS = 4_000;
const RECHECK_MS = 4 * 60 * 60 * 1000;

/**
 * Desktop only. Looks for a signed update in the background and, when one exists, tells the person straight away
 * (a toast with an install button) instead of waiting for them to open Settings. `update` stays set so the header can keep
 * offering it after the toast is dismissed. In a browser this does nothing.
 */
export function useAppUpdate() {
  const [update, setUpdate] = useState<Update | null>(null);
  const [installing, setInstalling] = useState(false);
  const announced = useRef('');

  const install = useCallback(async (target: Update) => {
    setInstalling(true);
    toast.loading(`Downloading version ${target.version}…`, { id: TOAST_ID, duration: Infinity });
    try {
      await target.downloadAndInstall();
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    } catch (error) {
      setInstalling(false);
      toast.error(`Couldn't install the update: ${error instanceof Error ? error.message : String(error)}`, { id: TOAST_ID, duration: Infinity, closeButton: true });
    }
  }, []);

  useEffect(() => {
    if (!isDesktopApp()) return;
    let cancelled = false;
    const run = async () => {
      try {
        const { check } = await import('@tauri-apps/plugin-updater');
        const found = await check();
        if (cancelled || !found) return;
        setUpdate(found);
        // Announce each version once per launch; "Later" leaves the header button in place and asks again next launch.
        if (announced.current === found.version) return;
        announced.current = found.version;
        toast(`Version ${found.version} is available`, {
          id: TOAST_ID, duration: Infinity, closeButton: true,
          description: 'Install it now. The app restarts and your data is kept.',
          action: { label: 'Install and restart', onClick: () => void install(found) }
        });
      } catch { /* offline or no release yet: stay quiet; Settings can retry and show the reason */ }
    };
    const first = window.setTimeout(() => void run(), FIRST_CHECK_MS);
    const again = window.setInterval(() => void run(), RECHECK_MS);
    return () => { cancelled = true; window.clearTimeout(first); window.clearInterval(again); };
  }, [install]);

  return { update, installing, install };
}

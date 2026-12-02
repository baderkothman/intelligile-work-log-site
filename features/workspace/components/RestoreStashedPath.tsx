'use client';

import { useEffect } from 'react';
import { restoreStashedPath } from '../lib/desktop';

/** Desktop build only: re-applies a dated URL that the pre-hydration guard script set aside. Renders nothing. */
export function RestoreStashedPath() {
  // Deferred: Next.js installs its History API hook in a parent effect that runs after this component's own effect.
  useEffect(() => { const timer = window.setTimeout(restoreStashedPath, 0); return () => window.clearTimeout(timer); }, []);
  return null;
}

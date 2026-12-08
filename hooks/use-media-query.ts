'use client';

import { useSyncExternalStore } from 'react';

/** Whether a CSS media query currently matches. False on the server and during hydration. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    listener => { const list = window.matchMedia(query); list.addEventListener('change', listener); return () => list.removeEventListener('change', listener); },
    () => window.matchMedia(query).matches,
    () => false
  );
}

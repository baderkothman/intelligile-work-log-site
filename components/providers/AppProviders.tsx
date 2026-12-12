'use client';

import type { ReactNode } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { UiScaleShortcuts } from './ui-scale';

// Theme tokens, global rules and print styles live in app/globals.css; the colour mode in ./color-mode.tsx.
// Calendars start on Monday (weekStartsOn={1} on each Calendar), matching the app's Monday-based weeks.
export function AppProviders({ children }: { children: ReactNode }) {
  return <TooltipProvider delayDuration={300}>{children}<Toaster /><UiScaleShortcuts /></TooltipProvider>;
}

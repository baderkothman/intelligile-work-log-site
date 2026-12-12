'use client';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// Status and project-type chips: text plus a colour token, so meaning never rests on colour alone.
export const CHIP_TOKEN: Record<string, string> = { Internal: 'internal', External: 'external', Admin: 'admin', Done: 'done', 'In progress': 'progress', 'On hold': 'hold', 'Not started': 'todo', 'To do': 'todo' };
const TONE: Record<string, string> = {
  internal: 'bg-[var(--wl-chip-internal-bg)] text-[var(--wl-chip-internal-fg)]', external: 'bg-[var(--wl-chip-external-bg)] text-[var(--wl-chip-external-fg)]', admin: 'bg-[var(--wl-chip-admin-bg)] text-[var(--wl-chip-admin-fg)]',
  done: 'bg-[var(--wl-chip-done-bg)] text-[var(--wl-chip-done-fg)]', progress: 'bg-[var(--wl-chip-progress-bg)] text-[var(--wl-chip-progress-fg)]', hold: 'bg-[var(--wl-chip-hold-bg)] text-[var(--wl-chip-hold-fg)]', todo: 'bg-[var(--wl-chip-todo-bg)] text-[var(--wl-chip-todo-fg)]'
};
export function StatusChip({ label, type = false, className }: { label: string; type?: boolean; className?: string }) {
  const token = CHIP_TOKEN[label];
  const known = token && (type ? ['internal', 'external', 'admin'] : ['done', 'progress', 'hold', 'todo']).includes(token);
  return <Badge variant="secondary" className={cn('h-6 px-2.5 font-medium', known && TONE[token], className)}>{label}</Badge>;
}

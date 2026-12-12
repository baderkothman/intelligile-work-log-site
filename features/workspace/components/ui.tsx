'use client';

import type { LucideIcon } from 'lucide-react';
import { ClipboardList, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { cn } from '@/lib/utils';

// Shared page furniture, so every page uses the same heading, panel and empty state.

/** A size designed in px, as rem, so it follows the interface scale (16px = 1rem at 100%). */
export const rem = (px: number) => `${px / 16}rem`;

// The action (a filter toggle, a link) sits on the title's own line, top-aligned with it; the subtitle runs below. On a
// narrow screen a long title pushes the action onto the next line rather than squeezing it.
export function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="mb-(--wl-gap)">
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <h1 className="min-w-0 text-[1.5rem] leading-tight font-medium tracking-tight text-balance sm:text-[1.75rem]">{title}</h1>
      {action && <div className="shrink-0 sm:pt-0.5">{action}</div>}
    </div>
    <p className="mt-1 max-w-[80ch] text-sm text-muted-foreground">{subtitle}</p>
  </div>;
}

export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <Card data-panel className={cn('gap-0 overflow-hidden rounded-3xl border bg-card py-0 shadow-none ring-0', className)}>{children}</Card>;
}

/** A panel with a title, optional caption, and an optional action (a link or button) on the right. */
export function ChartPanel({ title, caption, action, children, className }: { title: string; caption?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <Panel className={cn('h-full', className)}><div className="p-(--wl-pad)">
    <div className="flex items-start justify-between gap-4"><div className="min-w-0"><h2 className="text-[1.05rem] font-medium">{title}</h2>{caption && <p className="text-xs text-muted-foreground">{caption}</p>}</div>{action}</div>
    <div className="mt-3">{children}</div>
  </div></Panel>;
}

/** The one empty state: icon, title, a line of help, and optionally the action that fills it. */
export function EmptyState({ title, description, icon: Icon = ClipboardList, action, className }: { title: string; description: string; icon?: LucideIcon; action?: React.ReactNode; className?: string }) {
  return <Empty className={cn('rounded-none border-0 border-solid p-6 md:p-8', className)}>
    <EmptyHeader>
      <EmptyMedia variant="icon"><Icon /></EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
      <EmptyDescription>{description}</EmptyDescription>
    </EmptyHeader>
    {action && <EmptyContent>{action}</EmptyContent>}
  </Empty>;
}

/** A compact pill: plain, clickable (`onClick`), and/or removable (`onDelete`). Both actions are real buttons. */
export function TokenChip({ label, onClick, onDelete, ariaLabel, deleteLabel, className }: { label: string; onClick?: () => void; onDelete?: () => void; ariaLabel?: string; deleteLabel?: string; className?: string }) {
  return <span className={cn('inline-flex h-7 items-center rounded-full border text-xs font-medium', className)}>
    {onClick ? <button type="button" onClick={onClick} aria-label={ariaLabel} className="h-full rounded-l-full pl-3 pr-2.5 hover:bg-accent">{label}</button> : <span className="pl-3 pr-2.5">{label}</span>}
    {onDelete && <button type="button" onClick={onDelete} aria-label={deleteLabel ?? `Remove ${label}`} className="mr-1 grid size-5 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"><X className="size-3.5" /></button>}
  </span>;
}

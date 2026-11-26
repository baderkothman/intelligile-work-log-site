'use client';

import { Chip } from '@mui/material';

// Status and project-type chips: text plus a colour token, so meaning never rests on colour alone.
export const CHIP_TOKEN: Record<string, string> = { Internal: 'internal', External: 'external', Admin: 'admin', Done: 'done', 'In progress': 'progress', 'On hold': 'hold', 'Not started': 'todo' };
export function StatusChip({ label, type = false }: { label: string; type?: boolean }) { const token = CHIP_TOKEN[label]; const known = token && (type ? ['internal', 'external', 'admin'] : ['done', 'progress', 'hold', 'todo']).includes(token); return <Chip component="span" size="small" label={label} sx={{ fontWeight: 500, ...(known ? { color: `var(--wl-chip-${token}-fg)`, bgcolor: `var(--wl-chip-${token}-bg)` } : {}) }} />; }

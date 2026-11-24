'use client';

import { Box, Paper, Stack, Typography } from '@mui/material';
import ListAltRoundedIcon from '@mui/icons-material/ListAltRounded';

// Shared page furniture, so every page uses the same heading, panel and empty state.

export function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'flex-end' }} spacing={2} sx={{ mb: 3 }}>
    <Box><Typography variant="h4" component="h1" sx={{ textWrap: 'balance' }}>{title}</Typography><Typography color="text.secondary" sx={{ mt: .75, maxWidth: '68ch' }}>{subtitle}</Typography></Box>
    {action}
  </Stack>;
}

export function Panel({ children, sx, className }: { children: React.ReactNode; sx?: object; className?: string }) {
  return <Paper variant="outlined" className={className} sx={{ borderRadius: 3, overflow: 'hidden', ...sx }}>{children}</Paper>;
}

/** A panel with a title, optional caption, and an optional action (a link or button) on the right. */
export function ChartPanel({ title, caption, action, children, sx }: { title: string; caption?: string; action?: React.ReactNode; children: React.ReactNode; sx?: object }) {
  return <Panel sx={{ height: '100%', ...sx }}><Box sx={{ p: 2.5 }}>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}><Box minWidth={0}><Typography variant="h6" component="h2">{title}</Typography>{caption && <Typography variant="caption" color="text.secondary">{caption}</Typography>}</Box>{action}</Stack>
    <Box sx={{ mt: 2 }}>{children}</Box>
  </Box></Panel>;
}

/** The one empty state: icon, title, a line of help, and optionally the action that fills it. */
export function EmptyState({ title, description, icon: Icon = ListAltRoundedIcon, action, sx }: { title: string; description: string; icon?: typeof ListAltRoundedIcon; action?: React.ReactNode; sx?: object }) {
  return <Stack alignItems="center" spacing={1.5} sx={{ p: 5, color: 'text.secondary', textAlign: 'center', ...sx }}>
    <Icon sx={{ fontSize: 34, color: 'divider' }} />
    <Typography variant="subtitle1" fontWeight={800} color="text.primary">{title}</Typography>
    <Typography variant="body2" color="text.secondary" maxWidth={380}>{description}</Typography>
    {action && <Box sx={{ pt: .5 }}>{action}</Box>}
  </Stack>;
}

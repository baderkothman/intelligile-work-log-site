'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Box, Button, Paper, Stack, Typography, Unstable_TrapFocus as FocusTrap, useMediaQuery, useTheme } from '@mui/material';

type Step = {
  title: string; body: string;
  /** Selectors tried in order; the first one that is actually on screen is highlighted. None on screen: a centred card. */
  targets?: string[];
};

// Elements are found through data-tour attributes so restyling or reordering the layout can't break the tour.
export const TOUR_STEPS: Step[] = [
  { title: 'Welcome to your work log', body: 'This is a private place to record what you work on, see where your time goes, plan what comes next and turn it into reports. Everything stays on this device. This short tour shows the main parts.' },
  { title: 'Daily log', body: 'Log each task with its project, category, status and hours. Tasks marked Done need their outputs or deliverables written down. Hours on Not started tasks are kept but not counted in totals.', targets: ['[data-tour="nav-daily"]', '[data-tour="menu-button"]'] },
  { title: 'Add entries here', body: 'The main button always creates the kind of record the page is about: a work entry on the daily log, a project on Projects, an action on the action plans.', targets: ['[data-tour="primary-action"]', '[data-tour="menu-button"]'] },
  { title: 'Time tracking', body: 'Start a timer when you begin a task and stop it when you finish. Use the play button on an existing log entry to add time to that entry instead of creating a new one.', targets: ['[data-tour="timers"]'] },
  { title: 'Projects', body: 'Every entry belongs to a project. Each gets a short code such as EXT-01 automatically, which you can edit. You can also create a project from the entry form without leaving it.', targets: ['[data-tour="nav-projects"]', '[data-tour="menu-button"]'] },
  { title: 'Action plans', body: 'Plan what you intend to finish this week or month, with due dates and priorities. Unfinished actions can be carried over to the next period.', targets: ['[data-tour="nav-week-plan"]', '[data-tour="menu-button"]'] },
  { title: 'Reports', body: 'Weekly, monthly and yearly reports chart your hours, projects and outputs, and can be downloaded as PowerPoint or Word.', targets: ['[data-tour="nav-weekly"]', '[data-tour="menu-button"]'] },
  { title: 'Recycle Bin', body: 'Deleted entries, projects and actions wait here for 72 hours, so you can restore them if you change your mind. After that they are removed for good.', targets: ['[data-tour="nav-trash"]', '[data-tour="menu-button"]'] },
  { title: 'You are all set', body: 'Backups and the option to replay this tour live in Settings & data. Start by adding a project, then log your first task.', targets: ['[data-tour="nav-settings"]', '[data-tour="menu-button"]'] }
];

const PAD = 6;
type Box4 = { top: number; left: number; width: number; height: number };

/** The first matching element that is really visible (the sidebar exists twice: a hidden permanent one and the drawer). */
function findTarget(selectors: string[] | undefined): HTMLElement | null {
  for (const selector of selectors ?? []) {
    for (const element of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return element;
    }
  }
  return null;
}

export function OnboardingTour({ onClose }: { onClose: (completed: boolean) => void }) {
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('sm'));
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Box4 | null>(null);
  const [cardHeight, setCardHeight] = useState(200);
  const card = useRef<HTMLDivElement>(null);
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;

  const measure = useCallback(() => {
    const target = findTarget(step.targets);
    if (!target) { setRect(null); return; }
    const box = target.getBoundingClientRect();
    setRect({ top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 });
  }, [step]);

  useLayoutEffect(() => {
    const target = findTarget(step.targets);
    target?.scrollIntoView({ block: 'center', inline: 'nearest' });
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [step, measure]);
  useLayoutEffect(() => { if (card.current) setCardHeight(card.current.offsetHeight); }, [index, compact]);

  const finish = useCallback((completed: boolean) => onClose(completed), [onClose]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') finish(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish]);

  // Card placement: pinned to the bottom on phones; otherwise beside the highlight, flipped when there's no room, always on screen.
  const viewport = typeof window === 'undefined' ? { width: 1024, height: 768 } : { width: window.innerWidth, height: window.innerHeight };
  const cardWidth = Math.min(380, viewport.width - 32);
  let position: Record<string, number | string>;
  if (compact) position = { left: 16, right: 16, bottom: 'calc(16px + env(safe-area-inset-bottom))' };
  else if (!rect) position = { top: Math.max(16, (viewport.height - cardHeight) / 2), left: Math.max(16, (viewport.width - cardWidth) / 2) };
  else {
    const right = rect.left + rect.width + 16; const below = rect.top + rect.height + 16;
    const fitsRight = right + cardWidth <= viewport.width - 16;
    const top = fitsRight ? rect.top : below + cardHeight <= viewport.height - 16 ? below : Math.max(16, rect.top - cardHeight - 16);
    const left = fitsRight ? right : Math.min(Math.max(16, rect.left), viewport.width - cardWidth - 16);
    position = { top: Math.min(Math.max(16, top), Math.max(16, viewport.height - cardHeight - 16)), left };
  }

  return <Box className="no-print" sx={{ position: 'fixed', inset: 0, zIndex: theme.zIndex.tooltip + 10 }}>
    {/* Blocks clicks on the page behind; the highlight (or, without one, a plain dim) shows what is being described. */}
    <Box aria-hidden onClick={() => undefined} sx={{ position: 'absolute', inset: 0, bgcolor: rect ? 'transparent' : 'rgba(0,0,0,.55)' }} />
    {rect && <Box aria-hidden sx={{ position: 'fixed', top: rect.top, left: rect.left, width: rect.width, height: rect.height, borderRadius: 2, boxShadow: '0 0 0 9999px rgba(0,0,0,.55)', outline: '2px solid', outlineColor: 'primary.main', pointerEvents: 'none', transition: 'top .2s ease, left .2s ease, width .2s ease, height .2s ease' }} />}
    <FocusTrap open><Paper ref={card} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body" elevation={8} sx={{ position: 'fixed', width: compact ? 'auto' : cardWidth, p: 2.5, borderRadius: 3, maxHeight: 'calc(100dvh - 32px)', overflowY: 'auto', ...position }}>
      <Typography variant="caption" color="text.secondary" fontWeight={700}>Step {index + 1} of {TOUR_STEPS.length}</Typography>
      <Typography id="tour-title" variant="h6" component="h2" sx={{ mt: .25 }}>{step.title}</Typography>
      <Typography id="tour-body" variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>{step.body}</Typography>
      <Stack direction="row" spacing={1} alignItems="center">
        {!last && <Button color="inherit" size="small" onClick={() => finish(false)}>Skip tour</Button>}
        <Box flex={1} />
        <Button size="small" variant="outlined" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</Button>
        {last ? <Button size="small" variant="contained" autoFocus onClick={() => finish(true)}>Finish</Button> : <Button size="small" variant="contained" autoFocus onClick={() => setIndex(index + 1)}>Next</Button>}
      </Stack>
    </Paper></FocusTrap>
  </Box>;
}

'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FocusScope } from '@radix-ui/react-focus-scope';
import { Button } from '@/components/ui/button';
import { usePathname } from 'next/navigation';
import { useMediaQuery } from '@/hooks/use-media-query';
import type { Page } from '../routes';

type Step = {
  title: string; body: string;
  /** The page this step is about: the tour opens it so the highlighted control is really there. None: stay where you are. */
  page?: Page;
  /** Selectors tried in order; the first one that is actually on screen is highlighted. None on screen: a centred card. */
  targets?: string[];
};

// Elements are found through data-tour attributes so restyling or reordering the layout can't break the tour.
export const TOUR_STEPS: Step[] = [
  { page: 'overview', title: 'Welcome to your work log', body: 'Hi there! This is your own private space to jot down what you work on, see where your time goes, plan what\'s next and create reports. Everything stays on this device. Let\'s take a quick look around.' },
  { page: 'daily', title: 'Daily log', body: 'Write down each thing you work on: which project it belongs to, what kind of work it was, how it\'s going and how long it took, in hours and minutes. If you know what you produced, add it as the output. If not, leave it blank and come back later. Tasks that haven\'t started yet are saved, but their hours won\'t be added to your totals.', targets: ['[data-tour="nav-daily"]', '[data-tour="menu-button"]'] },
  { page: 'daily', title: 'Add entries here', body: 'This button is your shortcut for adding something new. It always adds the right thing for the page you\'re on: a task on your daily log, a project on Projects, or a to-do on your plans.', targets: ['[data-tour="primary-action"]', '[data-tour="menu-button"]'] },
  { title: 'Time tracking', body: 'Press start when you begin working and stop when you\'re done, and we\'ll count the time for you. Want to add more time to something you already logged? Tap the play button on that entry.', targets: ['[data-tour="timers"]'] },
  { page: 'projects', title: 'Projects', body: 'Every task belongs to a project. We give each one a short code like EXT-01 for you, and you can change it anytime. Need a new project while logging a task? You can create it right there. Open a project\'s board to plan it as milestones and task cards, then start a timer or log time straight from a card.', targets: ['[data-tour="nav-projects"]', '[data-tour="menu-button"]'] },
  { page: 'week-plan', title: 'Action plans', body: 'Decide what you want to get done this week or month, and set due dates and priorities. Didn\'t finish something? No worries, you can move it to the next period.', targets: ['[data-tour="nav-week-plan"]', '[data-tour="menu-button"]'] },
  { page: 'weekly', title: 'Reports', body: 'See your week, month or year at a glance, with easy charts of your hours, projects and results. You can download them as PowerPoint or Word to share.', targets: ['[data-tour="nav-weekly"]', '[data-tour="menu-button"]'] },
  { page: 'trash', title: 'Recycle Bin', body: 'Deleted something by mistake? It stays here for 72 hours so you can bring it back. After that, it\'s gone for good.', targets: ['[data-tour="nav-trash"]', '[data-tour="menu-button"]'] },
  { page: 'settings', title: 'You are all set', body: 'You can back up your data and replay this tour anytime in Settings & data. To get started, add your first project, then log a task. Enjoy!', targets: ['[data-tour="nav-settings"]', '[data-tour="menu-button"]'] }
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

export function OnboardingTour({ onClose, onNavigate }: { onClose: (completed: boolean) => void; onNavigate: (page: Page) => void }) {
  const pathname = usePathname();
  const compact = useMediaQuery('(max-width: 599.95px)');
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Box4 | null>(null);
  const [cardHeight, setCardHeight] = useState(200);
  const card = useRef<HTMLDivElement>(null);
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;
  const goTo = (next: number) => { setIndex(next); const page = TOUR_STEPS[next].page; if (page) onNavigate(page); };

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
    // The target may only exist once the new page has rendered.
    const frame = window.requestAnimationFrame(() => { findTarget(step.targets)?.scrollIntoView({ block: 'center', inline: 'nearest' }); measure(); });
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [step, measure, pathname]);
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

  return <div className="no-print fixed inset-0 z-[100]">
    {/* Blocks clicks on the page behind; the highlight (or, without one, a plain dim) shows what is being described. */}
    <div aria-hidden className={rect ? 'absolute inset-0' : 'absolute inset-0 bg-black/55'} />
    {rect && <div aria-hidden className="pointer-events-none fixed rounded-2xl outline-2 outline-primary transition-[top,left,width,height] duration-200 ease-out" style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height, boxShadow: '0 0 0 9999px rgba(0,0,0,.55)' }} />}
    <FocusScope asChild trapped loop>
      <div ref={card} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body" className="fixed overflow-y-auto rounded-3xl bg-popover p-(--wl-pad) text-popover-foreground shadow-2xl ring-1 ring-foreground/10" style={{ width: compact ? 'auto' : cardWidth, maxHeight: 'calc(100dvh - 32px)', ...position }}>
        <p className="text-xs font-medium text-muted-foreground">Step {index + 1} of {TOUR_STEPS.length}</p>
        <h2 id="tour-title" className="mt-0.5 text-[1.05rem] font-medium">{step.title}</h2>
        <p id="tour-body" className="mt-2 mb-4 text-sm text-muted-foreground">{step.body}</p>
        <div className="flex items-center gap-2">
          {!last && <Button variant="ghost" size="sm" onClick={() => finish(false)}>Skip tour</Button>}
          <span className="flex-1" />
          <Button size="sm" variant="outline" disabled={index === 0} onClick={() => goTo(index - 1)}>Previous</Button>
          {last ? <Button size="sm" autoFocus onClick={() => finish(true)}>Finish</Button> : <Button size="sm" autoFocus onClick={() => goTo(index + 1)}>Next</Button>}
        </div>
      </div>
    </FocusScope>
  </div>;
}

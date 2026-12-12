'use client';

import { createContext, useContext, useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Filter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { FILTER_LABELS, facetOptions, type FacetOptions, type WorkFacet, type WorkFilters, type workFilterOptions } from '../lib/workFilters';
import { SelectField } from './fields';
import { Panel, TokenChip } from './ui';

type FilterContext = {
  /** The filters this page offers (lib/workFilters PAGE_FACETS); each page keeps its own selections. */
  facets: readonly WorkFacet[];
  filters: WorkFilters;
  options: ReturnType<typeof workFilterOptions>;
  setFilter: (facet: WorkFacet, value: string) => void;
  clearFilters: () => void;
};

export const WorkFilterContext = createContext<FilterContext | null>(null);
export const useWorkFilters = () => useContext(WorkFilterContext);
/** The page's filter choices, counted over `records`: the page's own records before its filters are applied. */
export function useFacetOptions<T>(records: readonly T[], valueOf: (record: T, facet: WorkFacet) => string): FacetOptions {
  const context = useWorkFilters();
  return context ? facetOptions(records, context.facets, context.filters, valueOf, context.options) : {};
}

export function FilterValue({ facet, value, children, detail, className }: { facet: WorkFacet; value: string; children: ReactNode; detail?: string; className?: string }) {
  const context = useWorkFilters();
  // Only the page's own filters are clickable, so a click never sets a filter the page doesn't show.
  if (!context || !value || !context.facets.includes(facet)) return children;
  const selected = context.filters[facet] === value;
  const label = context.options[facet].find(option => option.value === value)?.label;
  if (!label) return children;
  return <button type="button" aria-label={`Filter by ${FILTER_LABELS[facet].toLowerCase()} ${label}${detail ? `, ${detail}` : ''}`} aria-pressed={selected}
    onClick={() => context.setFilter(facet, selected ? '' : value)}
    className={cn('inline-flex min-h-7 max-w-full cursor-pointer items-center justify-start rounded-sm text-start align-middle underline decoration-current underline-offset-[0.2em] hover:bg-accent hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 print:no-underline', selected && 'text-primary', className)}>{children}</button>;
}


const COLLAPSED_KEY = 'intelligile.filters-collapsed.v1';
// One preference for every page, so filters behave the same everywhere. Read when the bar mounts (it only renders after
// the workspace has loaded in the browser, so there is no server markup to disagree with).
// Folded unless the person has opened it: filters are secondary, and the chips under the title show what is active.
const readCollapsed = () => { try { return window.localStorage.getItem(COLLAPSED_KEY) !== '0'; } catch { return true; } };
const writeCollapsed = (value: boolean) => { try { window.localStorage.setItem(COLLAPSED_KEY, value ? '1' : '0'); } catch { /* preference only */ } };

/** A filter that lives on a page rather than in the shared set (a search box, a date range): shown and clearable from the summary. */
// One column per filter plus the Clear button, on wider screens (static class names, so Tailwind can see them).
const GRID: Record<number, string> = {
  1: 'md:grid-cols-[minmax(0,260px)_auto]', 2: 'md:grid-cols-[minmax(0,260px)_minmax(0,200px)_auto]',
  3: 'md:grid-cols-[repeat(3,minmax(0,1fr))_auto]', 4: 'md:grid-cols-[repeat(4,minmax(0,1fr))_auto]'
};

export type ExtraFilter = { label: string; onClear: () => void };

/**
 * The page's filters, split in two so the control sits on the title line (PageHeading's `action`) and the fields
 * open below the title. Folding only hides the fields: every selection stays applied, the button keeps a count of how
 * many are active, and the chips under the title say which (and clear them one by one). `available` lists, per filter,
 * only the values found in this page's records, with counts (lib/workFilters facetOptions).
 */
export function useWorkFilterBar({ available, extra = [], children }: { available: FacetOptions; extra?: ExtraFilter[]; children?: ReactNode }): { toggle: ReactNode; panel: ReactNode } {
  const context = useWorkFilters();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const bodyId = useId();
  if (!context) return { toggle: null, panel: null };
  const { facets: fields, filters, options, setFilter, clearFilters } = context;
  const active = fields.filter(facet => filters[facet]);
  const count = active.length + extra.length;
  const toggleOpen = () => { const next = !collapsed; setCollapsed(next); writeCollapsed(next); };
  const clearAll = () => { clearFilters(); extra.forEach(item => item.onClear()); };

  const toggle = <Button variant={collapsed ? 'outline' : 'secondary'} className="no-print h-10" onClick={toggleOpen} aria-expanded={!collapsed} aria-controls={bodyId}
    aria-label={`${collapsed ? 'Show' : 'Hide'} filters${count ? `, ${count} active` : ''}`}>
    <Filter data-icon="inline-start" />Filters
    {count > 0 && <Badge className="h-5 min-w-5 justify-center px-1.5" aria-hidden>{count}</Badge>}
    {collapsed ? <ChevronDown data-icon="inline-end" /> : <ChevronUp data-icon="inline-end" />}
  </Button>;

  const panel = <>
    {collapsed && count > 0 && <div className="no-print -mt-2 mb-(--wl-gap) flex flex-wrap items-center gap-2">
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Active filters">
        {active.map(facet => <li key={facet}><TokenChip label={`${FILTER_LABELS[facet]}: ${options[facet].find(option => option.value === filters[facet])?.label}`} onDelete={() => setFilter(facet, '')} /></li>)}
        {extra.map(item => <li key={item.label}><TokenChip label={item.label} onDelete={item.onClear} /></li>)}
      </ul>
      <Button variant="ghost" size="sm" onClick={clearAll}>Clear filters</Button>
    </div>}
    {/* Stays mounted while folded so nothing typed in it is lost; Radix hides it and removes it from the tab order. */}
    <Collapsible open={!collapsed}>
      <CollapsibleContent id={bodyId} forceMount className="data-[state=closed]:hidden">
        <Panel className="no-print mb-(--wl-gap)">
          <section aria-label="Work filters" className="flex flex-col gap-3 p-(--wl-pad)">
            {fields.length > 0 && <div className={cn('grid grid-cols-2 items-end gap-3', GRID[fields.length])}>
              {fields.map(facet => { const choices = available[facet] ?? []; return <SelectField key={facet} label={FILTER_LABELS[facet]} value={filters[facet] ?? ''} noneLabel="All" placeholder="All"
                disabled={!choices.length} hint={choices.length ? undefined : 'Nothing to filter here'}
                onValueChange={value => setFilter(facet, value)} options={choices.map(choice => ({ value: choice.value, label: `${choice.label} (${choice.count})` }))} />; })}
              <Button variant="ghost" disabled={!count} onClick={clearAll} className="h-10 justify-self-start whitespace-nowrap">Clear filters</Button>
            </div>}
            {children}
            {!fields.length && count > 0 && <Button variant="ghost" onClick={clearAll} className="h-10 self-start">Clear filters</Button>}
          </section>
        </Panel>
      </CollapsibleContent>
    </Collapsible>
    {active.length > 0 && <p className="print-only mb-4 text-sm">
      Filtered by {active.map(facet => `${FILTER_LABELS[facet]} — ${options[facet].find(option => option.value === filters[facet])?.label}`).join(' · ')}
    </p>}
  </>;
  return { toggle, panel };
}

'use client';

import { createContext, useContext, useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Filter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { FILTER_LABELS, type WorkFacet, type WorkFilters, type workFilterOptions } from '../lib/workFilters';
import { SelectField } from './fields';
import { Panel, TokenChip } from './ui';

type FilterContext = {
  filters: WorkFilters;
  options: ReturnType<typeof workFilterOptions>;
  setFilter: (facet: WorkFacet, value: string) => void;
  clearFilters: () => void;
};

export const WorkFilterContext = createContext<FilterContext | null>(null);
export const useWorkFilters = () => useContext(WorkFilterContext);

export function FilterValue({ facet, value, children, detail, className }: { facet: WorkFacet; value: string; children: ReactNode; detail?: string; className?: string }) {
  const context = useWorkFilters();
  if (!context || !value) return children;
  const selected = context.filters[facet] === value;
  const label = context.options[facet].find(option => option.value === value)?.label;
  if (!label) return children;
  return <button type="button" aria-label={`Filter by ${FILTER_LABELS[facet].toLowerCase()} ${label}${detail ? `, ${detail}` : ''}`} aria-pressed={selected}
    onClick={() => context.setFilter(facet, selected ? '' : value)}
    className={cn('inline-flex min-h-7 max-w-full cursor-pointer items-center justify-start rounded-sm text-start align-middle underline decoration-current underline-offset-[0.2em] hover:bg-accent hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 print:no-underline', selected && 'text-primary', className)}>{children}</button>;
}

const facets = Object.keys(FILTER_LABELS) as WorkFacet[];
const projectFacets: WorkFacet[] = ['project', 'type'];

const COLLAPSED_KEY = 'intelligile.filters-collapsed.v1';
// One preference for every page, so filters behave the same everywhere. Read when the bar mounts (it only renders after
// the workspace has loaded in the browser, so there is no server markup to disagree with).
const readCollapsed = () => { try { return window.localStorage.getItem(COLLAPSED_KEY) === '1'; } catch { return false; } };
const writeCollapsed = (value: boolean) => { try { window.localStorage.setItem(COLLAPSED_KEY, value ? '1' : '0'); } catch { /* preference only */ } };

/** A filter that lives on a page rather than in the shared set (a search box, a date range): shown and clearable from the summary. */
export type ExtraFilter = { label: string; onClear: () => void };

/**
 * The page's filters in a panel that can fold away. Folding only hides the controls: every selection stays applied, the
 * header keeps a count of how many are active, and the summary chips below it say which (and clear them one by one).
 */
export function WorkFilterBar({ projectsOnly = false, extra = [], children }: { projectsOnly?: boolean; extra?: ExtraFilter[]; children?: ReactNode }) {
  const context = useWorkFilters();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const bodyId = useId();
  if (!context) return null;
  const { filters, options, setFilter, clearFilters } = context;
  const fields = projectsOnly ? projectFacets : facets;
  const active = fields.filter(facet => filters[facet]);
  const count = active.length + extra.length;
  const toggle = () => { const next = !collapsed; setCollapsed(next); writeCollapsed(next); };
  const clearAll = () => { if (projectsOnly) fields.forEach(facet => setFilter(facet, '')); else clearFilters(); extra.forEach(item => item.onClear()); };

  return <>
    <Panel className="no-print mb-5">
      <section aria-label="Work filters" className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="size-4 text-muted-foreground" aria-hidden />
          <h2 className="text-sm font-extrabold">Filters</h2>
          <Badge variant={count ? 'default' : 'secondary'} aria-live="polite">{count ? `${count} active` : 'None active'}</Badge>
          <span className="flex-1" />
          {collapsed && count > 0 && <Button variant="ghost" size="sm" onClick={clearAll}>Clear filters</Button>}
          <Button variant="ghost" size="sm" onClick={toggle} aria-expanded={!collapsed} aria-controls={bodyId}>{collapsed ? 'Show filters' : 'Hide filters'}{collapsed ? <ChevronDown data-icon="inline-end" /> : <ChevronUp data-icon="inline-end" />}</Button>
        </div>
        {collapsed && count > 0 && <ul className="mt-2.5 flex flex-wrap gap-2" aria-label="Active filters">
          {active.map(facet => <li key={facet}><TokenChip label={`${FILTER_LABELS[facet]}: ${options[facet].find(option => option.value === filters[facet])?.label}`} onDelete={() => setFilter(facet, '')} /></li>)}
          {extra.map(item => <li key={item.label}><TokenChip label={item.label} onDelete={item.onClear} /></li>)}
        </ul>}
        {/* Stays mounted while folded so nothing typed in it is lost; Radix hides it and removes it from the tab order. */}
        <Collapsible open={!collapsed}>
          <CollapsibleContent id={bodyId} forceMount className="data-[state=closed]:hidden">
            <div className="flex flex-col gap-3 pt-3">
              <div className={cn('grid grid-cols-2 items-end gap-3', projectsOnly ? 'md:grid-cols-[minmax(0,260px)_minmax(0,200px)_auto]' : 'md:grid-cols-[repeat(4,minmax(0,1fr))_auto]')}>
                {fields.map(facet => <SelectField key={facet} label={FILTER_LABELS[facet]} value={filters[facet] ?? ''} noneLabel="All" placeholder="All"
                  onValueChange={value => setFilter(facet, value)} options={options[facet]} />)}
                <Button variant="ghost" disabled={!active.length} onClick={projectsOnly ? () => fields.forEach(facet => setFilter(facet, '')) : clearFilters} className="h-10 justify-self-start whitespace-nowrap">Clear filters</Button>
              </div>
              {children}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </section>
    </Panel>
    {active.length > 0 && <p className="print-only mb-4 text-sm">
      Filtered by {active.map(facet => `${FILTER_LABELS[facet]} — ${options[facet].find(option => option.value === filters[facet])?.label}`).join(' · ')}
    </p>}
  </>;
}

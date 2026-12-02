'use client';

import { createContext, useContext, useId, useState, type ReactNode } from 'react';
import { Box, Button, ButtonBase, Chip, Collapse, MenuItem, Stack, TextField, Typography, type SxProps, type Theme } from '@mui/material';
import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';
import ExpandLessRoundedIcon from '@mui/icons-material/ExpandLessRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { FILTER_LABELS, type WorkFacet, type WorkFilters, type workFilterOptions } from '../lib/workFilters';
import { Panel } from './ui';

type FilterContext = {
  filters: WorkFilters;
  options: ReturnType<typeof workFilterOptions>;
  setFilter: (facet: WorkFacet, value: string) => void;
  clearFilters: () => void;
};

export const WorkFilterContext = createContext<FilterContext | null>(null);
export const useWorkFilters = () => useContext(WorkFilterContext);

export function FilterValue({ facet, value, children, detail, sx }: { facet: WorkFacet; value: string; children: ReactNode; detail?: string; sx?: SxProps<Theme> }) {
  const context = useWorkFilters();
  if (!context || !value) return children;
  const selected = context.filters[facet] === value;
  const label = context.options[facet].find(option => option.value === value)?.label;
  if (!label) return children;
  return <ButtonBase aria-label={`Filter by ${FILTER_LABELS[facet].toLowerCase()} ${label}${detail ? `, ${detail}` : ''}`} aria-pressed={selected}
    onClick={() => context.setFilter(facet, selected ? '' : value)}
    sx={[{
      display: 'inline-flex', justifyContent: 'flex-start', textAlign: 'start', minHeight: 28, maxWidth: '100%',
      borderRadius: 1, color: selected ? 'primary.main' : 'inherit', verticalAlign: 'middle',
      textDecoration: 'underline', textDecorationColor: 'currentColor', textUnderlineOffset: '0.2em',
      '&:hover': { color: 'primary.main', bgcolor: 'action.hover' },
      '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      '@media print': { textDecoration: 'none' }
    }, ...(Array.isArray(sx) ? sx : [sx ?? {}])]}>{children}</ButtonBase>;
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
    <Panel className="no-print" sx={{ mb: 2 }}>
      <Stack component="section" aria-label="Work filters" sx={{ p: 2 }}>
        <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap>
          <FilterAltOutlinedIcon fontSize="small" color="action" />
          <Typography variant="subtitle2" component="h2" fontWeight={800}>Filters</Typography>
          <Chip size="small" color={count ? 'primary' : 'default'} label={count ? `${count} active` : 'None active'} aria-live="polite" />
          <Box flex={1} />
          {collapsed && count > 0 && <Button color="inherit" size="small" onClick={clearAll}>Clear filters</Button>}
          <Button color="inherit" size="small" onClick={toggle} aria-expanded={!collapsed} aria-controls={bodyId} endIcon={collapsed ? <ExpandMoreRoundedIcon /> : <ExpandLessRoundedIcon />}>{collapsed ? 'Show filters' : 'Hide filters'}</Button>
        </Stack>
        {collapsed && count > 0 && <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1.25 }} aria-label="Active filters">
          {active.map(facet => <Chip key={facet} size="small" variant="outlined" label={`${FILTER_LABELS[facet]}: ${options[facet].find(option => option.value === filters[facet])?.label}`} onDelete={() => setFilter(facet, '')} />)}
          {extra.map(item => <Chip key={item.label} size="small" variant="outlined" label={item.label} onDelete={item.onClear} />)}
        </Stack>}
        {/* Stays mounted while folded so nothing typed in it is lost; Collapse animates the height and removes it from the tab order. */}
        <Collapse in={!collapsed} id={bodyId} timeout="auto">
          <Stack spacing={1.5} sx={{ pt: 1.5 }}>
            <Box sx={{ display: 'grid', gap: 1.5, alignItems: 'center', gridTemplateColumns: {
              xs: 'repeat(2, minmax(0, 1fr))',
              md: projectsOnly ? 'minmax(0, 260px) minmax(0, 200px) auto' : 'repeat(4, minmax(0, 1fr)) auto'
            } }}>
              {fields.map(facet => <TextField key={facet} select size="small" label={FILTER_LABELS[facet]} value={filters[facet] ?? ''}
                onChange={event => setFilter(facet, event.target.value)}
                sx={{ '& .MuiInputBase-root': { minHeight: 40 } }}>
                <MenuItem value="">All</MenuItem>
                {options[facet].map(option => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
              </TextField>)}
              <Button color="inherit" disabled={!active.length} onClick={projectsOnly ? () => fields.forEach(facet => setFilter(facet, '')) : clearFilters}
                sx={{ justifySelf: 'start', whiteSpace: 'nowrap' }}>Clear filters</Button>
            </Box>
            {children}
          </Stack>
        </Collapse>
      </Stack>
    </Panel>
    {active.length > 0 && <Typography className="print-only" variant="body2" sx={{ mb: 2 }}>
      Filtered by {active.map(facet => `${FILTER_LABELS[facet]} — ${options[facet].find(option => option.value === filters[facet])?.label}`).join(' · ')}
    </Typography>}
  </>;
}

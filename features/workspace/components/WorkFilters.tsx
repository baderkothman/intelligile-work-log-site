'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { Box, Button, ButtonBase, MenuItem, Stack, TextField, Typography, type SxProps, type Theme } from '@mui/material';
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

export function WorkFilterBar({ projectsOnly = false, children }: { projectsOnly?: boolean; children?: ReactNode }) {
  const context = useWorkFilters();
  if (!context) return null;
  const { filters, options, setFilter, clearFilters } = context;
  const fields = projectsOnly ? projectFacets : facets;
  const active = fields.filter(facet => filters[facet]);

  return <>
    <Panel className="no-print" sx={{ mb: 2 }}>
      <Stack component="section" aria-label="Work filters" spacing={1.5} sx={{ p: 2 }}>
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
    </Panel>
    {active.length > 0 && <Typography className="print-only" variant="body2" sx={{ mb: 2 }}>
      Filtered by {active.map(facet => `${FILTER_LABELS[facet]} — ${options[facet].find(option => option.value === filters[facet])?.label}`).join(' · ')}
    </Typography>}
  </>;
}

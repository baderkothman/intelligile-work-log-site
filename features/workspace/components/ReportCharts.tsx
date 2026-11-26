'use client';

import { Box, Stack, Typography } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import type { ChartsLegendProps } from '@mui/x-charts/ChartsLegend';
import { LineChart } from '@mui/x-charts/LineChart';
import { PieChart } from '@mui/x-charts/PieChart';
import InsertChartOutlinedRoundedIcon from '@mui/icons-material/InsertChartOutlinedRounded';
import { formatNumber } from '../lib/date';
import { share, type Slice } from '../lib/chartData';
import type { WorkFacet } from '../lib/workFilters';
import { FilterValue, useWorkFilters } from './WorkFilters';

// Report charts on MUI X Charts (MIT). Colours are CSS variables from AppProviders, so light/dark switch with the
// rest of the theme. Every chart has a hover tooltip, and identity never rests on colour alone: pies carry a legend
// with names, hours and shares; multi-series charts carry a legend.
const hours = (value: number | null) => (value == null ? '' : `${formatNumber(value)}h`);
const SINGLE = 'var(--mui-palette-primary-main)';
// Thin surface gaps between adjacent fills (stacked segments, pie slices), and recessive axes.
const chartSx = {
  '& .MuiBarChart-element': { stroke: 'var(--mui-palette-background-paper)', strokeWidth: 2 },
  '& .MuiPieChart-arc': { stroke: 'var(--mui-palette-background-paper)', strokeWidth: 2 },
  '& .MuiChartsAxis-line, & .MuiChartsAxis-tick': { stroke: 'var(--mui-palette-divider)' },
  '& .MuiChartsAxis-tickLabel': { fill: 'var(--mui-palette-text-secondary)' },
  '& .MuiChartsGrid-line': { stroke: 'var(--mui-palette-divider)', strokeDasharray: '2 4' }
};

function NoData({ height }: { height: number }) {
  return <Stack alignItems="center" justifyContent="center" spacing={1} sx={{ height, color: 'text.secondary', bgcolor: 'action.hover', borderRadius: 3 }}><InsertChartOutlinedRoundedIcon sx={{ fontSize: 28, color: 'divider' }} /><Typography variant="body2">No hours logged in this period</Typography></Stack>;
}

/** One series of hours over ordered buckets (days, weeks, months). */
export function HoursColumns({ entries, height = 240, label = 'Hours' }: { entries: readonly [string, number][]; height?: number; label?: string }) {
  if (!entries.some(([, value]) => value > 0)) return <NoData height={height} />;
  return <BarChart height={height} sx={chartSx} borderRadius={4} hideLegend grid={{ horizontal: true }}
    xAxis={[{ scaleType: 'band', data: entries.map(([name]) => name), disableTicks: true }]}
    yAxis={[{ valueFormatter: (value: number) => `${value}h`, disableLine: true, disableTicks: true, width: 44, tickNumber: 5, tickMinStep: 0.5 }]}
    series={[{ data: entries.map(([, value]) => value), label, color: SINGLE, valueFormatter: hours }]} />;
}

/** Ranked horizontal bars, largest first: for comparing projects or categories by hours. */
export function RankedBars({ entries, limit = 8, filter }: { entries: readonly [string, number][]; limit?: number; filter: WorkFacet }) {
  const rows = entries.filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]).slice(0, limit);
  if (!rows.length) return <NoData height={180} />;
  const max = rows[0][1];
  return <Stack component="ul" spacing={.5} sx={{ listStyle: 'none', m: 0, p: 0 }}>
    {rows.map(([name, value]) => <Box component="li" key={name}>
      <FilterValue facet={filter} value={name} detail={`${formatNumber(value)} hours`} sx={{
        display: 'grid', gridTemplateColumns: 'minmax(0, 48%) 1fr auto', alignItems: 'center',
        gap: 1.25, width: '100%', minHeight: 40, px: .5, py: .5, textDecoration: 'none',
        '&[aria-pressed="true"]': { bgcolor: 'action.selected' },
        '& .category-name': { textDecoration: 'underline', textDecorationColor: 'var(--mui-palette-divider)', textUnderlineOffset: '.2em' }
      }}>
        <Typography component="span" className="category-name" variant="body2" sx={{ overflowWrap: 'anywhere' }}>{name}</Typography>
        <Box component="span" aria-hidden sx={{ height: 8, borderRadius: 99, bgcolor: 'action.hover' }}>
          <Box component="span" sx={{ display: 'block', height: '100%', width: `${value / max * 100}%`, borderRadius: 'inherit', bgcolor: SINGLE }} />
        </Box>
        <Typography component="span" variant="body2" fontWeight={700} sx={{ minWidth: '4ch', textAlign: 'end' }}>{hours(value)}</Typography>
      </FilterValue>
    </Box>)}
  </Stack>;
}

export type StackSeries = { label: string; color: string; data: number[]; filterValue?: string };

/** Buckets split into a few named parts (project types per week, projects per month). */
export function StackedColumns({ buckets, series, height = 280, filter }: { buckets: readonly string[]; series: readonly StackSeries[]; height?: number; filter?: WorkFacet }) {
  const context = useWorkFilters();
  if (!series.some(item => item.data.some(value => value > 0))) return <NoData height={height} />;
  const activate = filter && context ? (seriesId: string) => {
    const value = series[Number(seriesId)]?.filterValue;
    if (value) context.setFilter(filter, context.filters[filter] === value ? '' : value);
  } : undefined;
  const onLegendClick: ChartsLegendProps['onItemClick'] = activate ? (_, legend) => activate(legend.seriesId) : undefined;
  return <BarChart height={height} sx={chartSx} borderRadius={4} grid={{ horizontal: true }}
    onItemClick={activate ? (_, { seriesId }) => activate(seriesId) : undefined}
    slotProps={{ legend: { position: { vertical: 'top', horizontal: 'start' }, onItemClick: onLegendClick } }}
    xAxis={[{ scaleType: 'band', data: [...buckets], disableTicks: true }]}
    yAxis={[{ valueFormatter: (value: number) => `${value}h`, disableLine: true, disableTicks: true, width: 44, tickNumber: 5, tickMinStep: 0.5 }]}
    series={series.map((item, index) => ({ id: String(index), data: item.data, label: item.label, color: item.color, stack: 'hours', valueFormatter: hours }))} />;
}

/** Counts over time on one shared axis (tasks and outputs per month). */
export function CountLines({ buckets, series, height = 260 }: { buckets: readonly string[]; series: readonly StackSeries[]; height?: number }) {
  if (!series.some(item => item.data.some(value => value > 0))) return <NoData height={height} />;
  return <LineChart height={height} sx={{ ...chartSx, '& .MuiLineElement-root': { strokeWidth: 2 } }} grid={{ horizontal: true }}
    slotProps={{ legend: { position: { vertical: 'top', horizontal: 'start' } } }}
    xAxis={[{ scaleType: 'point', data: [...buckets], disableTicks: true }]}
    yAxis={[{ disableLine: true, disableTicks: true, width: 36, tickMinStep: 1 }]}
    series={series.map(item => ({ data: item.data, label: item.label, color: item.color, showMark: true, curve: 'linear' as const }))} />;
}

/** Part-to-whole donut with a legend of names, hours and shares (so slices are never identified by colour alone). */
export function ShareDonut({ slices, size = 200, filter }: { slices: readonly Slice[]; size?: number; filter?: WorkFacet }) {
  const context = useWorkFilters();
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (!total) return <NoData height={size} />;
  return <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems="center">
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <PieChart width={size} height={size} hideLegend sx={chartSx} margin={0}
        onItemClick={filter && context ? (_, { dataIndex }) => {
          const slice = slices[dataIndex];
          if (slice && !slice.aggregate) context.setFilter(filter, context.filters[filter] === slice.id ? '' : slice.id);
        } : undefined}
        series={[{ data: slices.map((slice, index) => ({ id: index, value: slice.value, label: slice.label, color: slice.color })), innerRadius: size * .3, outerRadius: size / 2 - 4, paddingAngle: 1, cornerRadius: 4, valueFormatter: item => `${hours(item.value)} · ${share(item.value, total)}%`, highlightScope: { fade: 'global', highlight: 'item' } }]} />
      <Stack alignItems="center" justifyContent="center" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}><Typography variant="h6" lineHeight={1}>{formatNumber(total)}h</Typography><Typography variant="caption" color="text.secondary">total</Typography></Stack>
    </Box>
    <Stack component="ul" spacing={1} sx={{ listStyle: 'none', m: 0, p: 0, flex: 1, minWidth: 0, width: '100%' }}>
      {slices.map(slice => <Stack component="li" key={slice.aggregate ? 'aggregate' : `value-${slice.id}`} direction="row" spacing={1} alignItems="baseline">
        <Box sx={{ width: 10, height: 10, borderRadius: .5, bgcolor: slice.color, flexShrink: 0, alignSelf: 'center' }} />
        <Typography component="span" variant="body2" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
          {filter && !slice.aggregate ? <FilterValue facet={filter} value={slice.id} detail={`${formatNumber(slice.value)} hours`}>{slice.label}</FilterValue> : slice.label}
        </Typography>
        <Typography variant="body2" fontWeight={700} whiteSpace="nowrap">{hours(slice.value)}</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ width: 36, textAlign: 'right' }}>{share(slice.value, total)}%</Typography>
      </Stack>)}
    </Stack>
  </Stack>;
}

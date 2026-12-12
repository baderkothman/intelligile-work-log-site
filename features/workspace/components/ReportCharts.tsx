'use client';

import type { ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts';
import { ChartColumn } from 'lucide-react';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { cn } from '@/lib/utils';
import { durationWords, formatHours, toMinutes } from '../lib/duration';
import { share, type Slice } from '../lib/chartData';
import type { WorkFacet } from '../lib/workFilters';
import { FilterValue, useWorkFilters } from './WorkFilters';
import { rem } from './ui';
import { useChartHeight } from './WidgetHeight';

// Report charts on shadcn's Chart (Recharts). Series colours are the validated --wl-series-* / --wl-type-* tokens from
// globals.css, so light/dark switch with the rest of the theme. Every chart has a hover tooltip, and identity never rests
// on colour alone: pies carry a legend with names, hours and shares; multi-series charts carry a legend.
const hours = (value: number | null | undefined) => (value == null ? '' : formatHours(value));
const SINGLE = 'var(--primary)';
// Thin surface gaps between adjacent fills (stacked segments, pie slices).
const GAP = 'var(--card)';

function NoData({ height }: { height: number }) {
  return <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-accent text-muted-foreground" style={{ height: rem(height) }}><ChartColumn className="size-7 text-border" aria-hidden /><p className="text-sm">No hours logged in this period</p></div>;
}

/** A tooltip row: colour swatch, series name, and the value in hours. */
const tooltipRow = (config: ChartConfig, format: (value: number) => string = value => hours(value)) =>
  (value: unknown, name: unknown, item: { color?: string; payload?: { fill?: string } }): ReactNode =>
    <>
      <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: item.payload?.fill ?? item.color }} aria-hidden />
      <span className="flex-1 text-muted-foreground">{String(config[String(name)]?.label ?? name)}</span>
      <span className="font-mono font-medium text-foreground tabular-nums">{format(Number(value))}</span>
    </>;

const yHours = <YAxis tickFormatter={(value: number) => formatHours(value)} width={44} tickLine={false} axisLine={false} tickCount={5} />;
const yCount = <YAxis width={36} tickLine={false} axisLine={false} allowDecimals={false} />;
const grid = <CartesianGrid vertical={false} strokeDasharray="2 4" />;

/** One series of hours over ordered buckets (days, weeks, months). */
export function HoursColumns({ entries, height = 220, label = 'Hours' }: { entries: readonly [string, number][]; height?: number; label?: string }) {
  const chartHeight = useChartHeight(height);
  if (!entries.some(([, value]) => value > 0)) return <NoData height={chartHeight} />;
  const config = { value: { label, color: SINGLE } } satisfies ChartConfig;
  return <ChartContainer config={config} className="aspect-auto w-full" style={{ height: rem(chartHeight) }}>
    <BarChart data={entries.map(([name, value]) => ({ name, value }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
      {grid}
      <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
      {yHours}
      <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel={false} formatter={tooltipRow(config)} />} />
      <Bar dataKey="value" fill="var(--color-value)" radius={[4, 4, 0, 0]} />
    </BarChart>
  </ChartContainer>;
}

/** Ranked horizontal bars, largest first: for comparing projects or categories by hours. */
export function RankedBars({ entries, limit = 8, filter }: { entries: readonly [string, number][]; limit?: number; filter: WorkFacet }) {
  const rows = entries.filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]).slice(0, limit);
  if (!rows.length) return <NoData height={160} />;
  const max = rows[0][1];
  return <ul className="m-0 flex list-none flex-col gap-1 p-0">
    {rows.map(([name, value]) => <li key={name}>
      <FilterValue facet={filter} value={name} detail={durationWords(toMinutes(value))} className="grid min-h-10 w-full grid-cols-[minmax(0,48%)_1fr_auto] items-center gap-2.5 px-1 py-1 no-underline aria-pressed:bg-accent [&_.category-name]:underline [&_.category-name]:decoration-border [&_.category-name]:underline-offset-[.2em]">
        <span className="category-name text-sm [overflow-wrap:anywhere]">{name}</span>
        <span aria-hidden className="h-2 rounded-full bg-accent"><span className="block h-full rounded-[inherit] bg-primary" style={{ width: `${value / max * 100}%` }} /></span>
        <span className="min-w-[4ch] text-end text-sm font-medium">{hours(value)}</span>
      </FilterValue>
    </li>)}
  </ul>;
}

export type StackSeries = { label: string; color: string; data: number[]; filterValue?: string };

const seriesConfig = (series: readonly StackSeries[]) => Object.fromEntries(series.map((item, index) => [`s${index}`, { label: item.label, color: item.color }])) as ChartConfig;
const seriesRows = (buckets: readonly string[], series: readonly StackSeries[]) => buckets.map((bucket, position) => ({ bucket, ...Object.fromEntries(series.map((item, index) => [`s${index}`, item.data[position] ?? 0])) }));

/** Legend of named series; a series with a filter value is a button that toggles that filter. */
function SeriesLegend({ series, onSelect }: { series: readonly StackSeries[]; onSelect?: (index: number) => void }) {
  return <ul className="m-0 mb-2 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
    {series.map((item, index) => <li key={item.label}>
      {onSelect && item.filterValue
        ? <button type="button" onClick={() => onSelect(index)} className="flex min-h-7 items-center gap-1.5 rounded-sm text-xs hover:text-primary"><span className="size-2.5 rounded-[2px]" style={{ background: item.color }} aria-hidden />{item.label}</button>
        : <span className="flex min-h-7 items-center gap-1.5 text-xs"><span className="size-2.5 rounded-[2px]" style={{ background: item.color }} aria-hidden />{item.label}</span>}
    </li>)}
  </ul>;
}

/** Buckets split into a few named parts (project types per week, projects per month). */
export function StackedColumns({ buckets, series, height = 240, filter }: { buckets: readonly string[]; series: readonly StackSeries[]; height?: number; filter?: WorkFacet }) {
  const chartHeight = useChartHeight(height);
  const context = useWorkFilters();
  if (!series.some(item => item.data.some(value => value > 0))) return <NoData height={chartHeight} />;
  const activate = filter && context ? (index: number) => {
    const value = series[index]?.filterValue;
    if (value) context.setFilter(filter, context.filters[filter] === value ? '' : value);
  } : undefined;
  const config = seriesConfig(series);
  return <div>
    <SeriesLegend series={series} onSelect={activate} />
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: rem(chartHeight) }}>
      <BarChart data={seriesRows(buckets, series)} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
        {grid}
        <XAxis dataKey="bucket" tickLine={false} axisLine={false} tickMargin={8} />
        {yHours}
        <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={tooltipRow(config)} />} />
        {series.map((item, index) => <Bar key={item.label} dataKey={`s${index}`} stackId="hours" fill={`var(--color-s${index})`} stroke={GAP} strokeWidth={2} className={cn(activate && item.filterValue && 'cursor-pointer')} onClick={activate ? () => activate(index) : undefined} />)}
      </BarChart>
    </ChartContainer>
  </div>;
}

/** Counts over time on one shared axis (tasks and outputs per month). */
export function CountLines({ buckets, series, height = 230 }: { buckets: readonly string[]; series: readonly StackSeries[]; height?: number }) {
  const chartHeight = useChartHeight(height);
  if (!series.some(item => item.data.some(value => value > 0))) return <NoData height={chartHeight} />;
  const config = seriesConfig(series);
  return <div>
    <SeriesLegend series={series} />
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: rem(chartHeight) }}>
      <LineChart data={seriesRows(buckets, series)} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} accessibilityLayer>
        {grid}
        <XAxis dataKey="bucket" tickLine={false} axisLine={false} tickMargin={8} />
        {yCount}
        <ChartTooltip content={<ChartTooltipContent formatter={tooltipRow(config, value => String(value))} />} />
        {series.map((item, index) => <Line key={item.label} dataKey={`s${index}`} type="linear" stroke={`var(--color-s${index})`} strokeWidth={2} dot={{ r: 3 }} />)}
      </LineChart>
    </ChartContainer>
  </div>;
}

/** Part-to-whole donut with a legend of names, hours and shares (so slices are never identified by colour alone). */
export function ShareDonut({ slices, size = 176, filter }: { slices: readonly Slice[]; size?: number; filter?: WorkFacet }) {
  const context = useWorkFilters();
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (!total) return <NoData height={size} />;
  const config = Object.fromEntries(slices.map(slice => [slice.label, { label: slice.label, color: slice.color }])) as ChartConfig;
  const choose = filter && context ? (slice: Slice | undefined) => { if (slice && !slice.aggregate) context.setFilter(filter, context.filters[filter] === slice.id ? '' : slice.id); } : undefined;
  return <div className="flex flex-col items-center gap-4 sm:flex-row">
    <div className="relative shrink-0" style={{ width: rem(size), height: rem(size) }}>
      <ChartContainer config={config} className="aspect-square" style={{ width: rem(size), height: rem(size) }}>
        <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <ChartTooltip content={<ChartTooltipContent hideLabel formatter={(value, name, item) => <>{tooltipRow(config, number => `${hours(number)} · ${share(number, total)}%`)(value, name, item)}</>} />} />
          <Pie data={slices.map(slice => ({ name: slice.label, value: slice.value, fill: slice.color }))} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="96%" paddingAngle={1} cornerRadius={4} stroke={GAP} strokeWidth={2}
            className={cn(choose && 'cursor-pointer')} onClick={choose ? (_, index) => choose(slices[index]) : undefined} />
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-[1.05rem] leading-none font-medium">{formatHours(total)}</span><span className="text-xs text-muted-foreground">total</span></div>
    </div>
    <ul className="m-0 flex w-full min-w-0 flex-1 list-none flex-col gap-2 p-0">
      {slices.map(slice => <li key={slice.aggregate ? 'aggregate' : `value-${slice.id}`} className="flex items-baseline gap-2">
        <span className="size-2.5 shrink-0 self-center rounded-[2px]" style={{ background: slice.color }} />
        <span className="min-w-0 flex-1 text-sm [overflow-wrap:anywhere]">
          {filter && !slice.aggregate ? <FilterValue facet={filter} value={slice.id} detail={durationWords(toMinutes(slice.value))}>{slice.label}</FilterValue> : slice.label}
        </span>
        <span className="text-sm font-medium whitespace-nowrap">{hours(slice.value)}</span>
        <span className="w-9 text-right text-xs text-muted-foreground">{share(slice.value, total)}%</span>
      </li>)}
    </ul>
  </div>;
}

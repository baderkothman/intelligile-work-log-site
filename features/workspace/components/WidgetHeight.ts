'use client';

import { createContext, useContext } from 'react';

/** The height (rem) the person gave the widget a chart sits in, or null when the widget fits its content. */
export const WidgetHeightContext = createContext<number | null>(null);

// Room the widget's title, caption and padding take above the chart, in rem.
const CHROME_REM = 6.5;

/** A chart's height in px-designed units (16 per rem): its own default, or what is left of a custom widget height. */
export function useChartHeight(defaultHeight: number): number {
  const widget = useContext(WidgetHeightContext);
  return widget === null ? defaultHeight : Math.max(8 * 16, Math.round((widget - CHROME_REM) * 16));
}

'use client';

import dayjs from 'dayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import type { DateView } from '@mui/x-date-pickers/models';

type Granularity = 'day' | 'month' | 'year';

// The workspace stores dates as ISO strings ('YYYY-MM-DD', 'YYYY-MM', 'YYYY'); Day.js stays inside this component.
const CONFIG: Record<Granularity, { store: string; display: string; views: DateView[]; toIso: (value: string) => string }> = {
  day: { store: 'YYYY-MM-DD', display: 'MMM D, YYYY', views: ['year', 'month', 'day'], toIso: value => value },
  month: { store: 'YYYY-MM', display: 'MMMM YYYY', views: ['year', 'month'], toIso: value => `${value}-01` },
  year: { store: 'YYYY', display: 'YYYY', views: ['year'], toIso: value => `${value}-01-01` }
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  granularity?: Granularity;
  label?: string;
  required?: boolean;
  clearable?: boolean;
  fullWidth?: boolean;
  weekNumbers?: boolean;
  width?: number;
};

export function IsoDatePicker({ value, onChange, granularity = 'day', label, required, clearable, fullWidth, weekNumbers, width }: Props) {
  const config = CONFIG[granularity];
  const parsed = value ? dayjs(config.toIso(value)) : null;
  return <DatePicker
    label={label}
    views={config.views}
    openTo={granularity}
    format={config.display}
    value={parsed?.isValid() ? parsed : null}
    // Ignore partial or invalid typing; only an explicit clear empties an optional field.
    onChange={next => { if (!next) { if (clearable) onChange(''); } else if (next.isValid()) onChange(next.format(config.store)); }}
    displayWeekNumber={granularity === 'day' && weekNumbers}
    // shouldRespectLeadingZeros keeps the format's single-digit day ("Nov 3"), as dates read everywhere else in the app.
    slotProps={{ textField: { size: 'small', required, fullWidth, sx: width ? { width } : undefined }, field: { clearable, shouldRespectLeadingZeros: true } }}
  />;
}

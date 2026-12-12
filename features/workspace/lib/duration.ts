// Durations. Entries store decimal hours (for backups, CSV and older app versions), but every sum and every display
// goes through whole minutes: each value is rounded to the minute first, then integers are added, so 12 × 5 minutes is
// exactly 1h and a legacy 0.6667 is exactly 40m. Displays read "1h 30m", "45m", "8h"; zero reads "0m".

export const toMinutes = (hours: number) => (Number.isFinite(hours) ? Math.round(hours * 60) : 0);
export const minutesToHours = (minutes: number) => minutes / 60;

export function splitMinutes(minutes: number) {
  const total = Math.max(0, Math.round(minutes));
  return { hours: Math.floor(total / 60), minutes: total % 60 };
}

export function formatMinutes(minutes: number) {
  const { hours, minutes: rest } = splitMinutes(minutes);
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export const formatHours = (hours: number) => formatMinutes(toMinutes(hours));

/** Spoken form for labels read by screen readers: "1 hour 30 minutes". */
export function durationWords(minutes: number) {
  const { hours, minutes: rest } = splitMinutes(minutes);
  const parts = [hours && `${hours} hour${hours === 1 ? '' : 's'}`, rest && `${rest} minute${rest === 1 ? '' : 's'}`].filter(Boolean);
  return parts.length ? parts.join(' ') : '0 minutes';
}

/** Decimal hours for CSV: exact to 4 places, without trailing zeros (1.5, 0.0833, 8). */
export const csvHours = (hours: number) => String(Math.round(toMinutes(hours) / 60 * 10_000) / 10_000);

/**
 * Reads a duration typed by a person or found in an import, in minutes (rounded to the minute), or null.
 * Accepts decimal hours ("1.5", "1,5"), "1h 30m", "1h30", "2h", "90m", "45 min", "1:30".
 */
export function parseDuration(input: string): number | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;
  const decimal = text.replace(',', '.');
  if (/^\d+(\.\d+)?$/.test(decimal) || /^\.\d+$/.test(decimal)) return Math.round(Number(decimal) * 60);
  const clock = text.match(/^(\d+):([0-5]\d)$/);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  const units = text.match(/^(?:(\d+(?:[.,]\d+)?)\s*(?:h|hr|hrs|hour|hours))?\s*(?:(\d+)\s*(?:m|min|mins|minute|minutes)?)?$/);
  if (!units || (!units[1] && !units[2])) return null;
  // A bare number after an hours part ("1h30") is minutes; a bare number alone was handled as decimal hours above.
  const hours = units[1] ? Number(units[1].replace(',', '.')) : 0;
  const minutes = units[2] ? Number(units[2]) : 0;
  return Math.round(hours * 60) + minutes;
}

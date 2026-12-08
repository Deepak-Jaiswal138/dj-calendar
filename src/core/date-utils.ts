import type { WeekdayIndex } from './types';

const MS_PER_DAY = 86_400_000;

export function toDate(input: Date | string): Date {
  if (input instanceof Date) {
    return new Date(input.getTime());
  }
  // Parse YYYY-MM-DD as local midnight to avoid UTC off-by-one shifts
  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
  if (isoDateOnly) {
    const year = Number(isoDateOnly[1]);
    const month = Number(isoDateOnly[2]) - 1;
    const day = Number(isoDateOnly[3]);
    return new Date(year, month, day, 0, 0, 0, 0);
  }
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date input: "${input}"`);
  }
  return parsed;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function isBeforeDay(a: Date, b: Date): boolean {
  return startOfDay(a).getTime() < startOfDay(b).getTime();
}

export function isAfterDay(a: Date, b: Date): boolean {
  return startOfDay(a).getTime() > startOfDay(b).getTime();
}

export function addDays(date: Date, amount: number): Date {
  const result = new Date(date.getTime());
  result.setDate(result.getDate() + amount);
  return result;
}

export function addMonths(date: Date, amount: number): Date {
  const result = new Date(date.getTime());
  const targetMonth = result.getMonth() + amount;
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(targetMonth);
  const maxDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, maxDay));
  return result;
}

export function addYears(date: Date, amount: number): Date {
  return addMonths(date, amount * 12);
}

export function startOfWeek(date: Date, weekStartsOn: WeekdayIndex = 0): Date {
  const d = startOfDay(date);
  const diff = (d.getDay() - weekStartsOn + 7) % 7;
  return addDays(d, -diff);
}

export function endOfWeek(date: Date, weekStartsOn: WeekdayIndex = 0): Date {
  return endOfDay(addDays(startOfWeek(date, weekStartsOn), 6));
}

export function getISOWeekNumber(date: Date): number {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil(((target.getTime() - yearStart.getTime()) / MS_PER_DAY + 1) / 7);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatWeekdayNames(
  locale = 'en-US',
  weekStartsOn: WeekdayIndex = 0,
  format: 'short' | 'narrow' | 'long' = 'short'
): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: format });
  // 2023-01-01 was a Sunday (day 0)
  const baseSunday = new Date(2023, 0, 1);
  const labels: string[] = [];
  for (let i = 0; i < 7; i++) {
    const dayOffset = (weekStartsOn + i) % 7;
    labels.push(formatter.format(addDays(baseSunday, dayOffset)));
  }
  return labels;
}

export function formatMonthName(
  date: Date,
  locale = 'en-US',
  format: 'long' | 'short' = 'long'
): string {
  return new Intl.DateTimeFormat(locale, { month: format }).format(date);
}

export function formatHourLabel(hour: number, locale = 'en-US'): string {
  const d = new Date(2023, 0, 1, hour, 0, 0, 0);
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function formatTime(date: Date, locale = 'en-US'): string {
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function clampDate(date: Date, minDate?: Date, maxDate?: Date): Date {
  if (minDate && isBeforeDay(date, minDate)) {
    return startOfDay(minDate);
  }
  if (maxDate && isAfterDay(date, maxDate)) {
    return startOfDay(maxDate);
  }
  return date;
}

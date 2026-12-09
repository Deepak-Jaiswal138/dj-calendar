import { addDays, addMonths, startOfDay, toDate } from './date-utils';
import type { CalendarEvent, CalendarView, NaturalCommandResult } from './types';

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

export function parseNaturalDate(input: string, referenceDate = new Date()): Date | null {
  const text = input.trim().toLowerCase();
  const base = startOfDay(referenceDate);

  if (!text) return null;
  if (text === 'today' || text === 'now') return base;
  if (text === 'tomorrow' || text === 'tmr') return addDays(base, 1);
  if (text === 'yesterday') return addDays(base, -1);

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return toDate(text);
  }

  // "in 5 days" / "in 2 weeks" / "in 1 month"
  const inMatch = /^in\s+(\d+)\s+(day|days|week|weeks|month|months)$/.exec(text);
  if (inMatch) {
    const n = Number(inMatch[1]);
    const unit = inMatch[2];
    if (unit.startsWith('day')) return addDays(base, n);
    if (unit.startsWith('week')) return addDays(base, n * 7);
    if (unit.startsWith('month')) return addMonths(base, n);
  }

  // "3 days ago" / "2 weeks ago"
  const agoMatch = /^(\d+)\s+(day|days|week|weeks|month|months)\s+ago$/.exec(text);
  if (agoMatch) {
    const n = Number(agoMatch[1]);
    const unit = agoMatch[2];
    if (unit.startsWith('day')) return addDays(base, -n);
    if (unit.startsWith('week')) return addDays(base, -n * 7);
    if (unit.startsWith('month')) return addMonths(base, -n);
  }

  // "next friday" / "last monday" / "friday"
  const wkMatch = /^(next\s+|last\s+)?(sun|sunday|mon|monday|tue|tuesday|wed|wednesday|thu|thursday|fri|friday|sat|saturday)$/.exec(
    text
  );
  if (wkMatch) {
    const qualifier = wkMatch[1]?.trim();
    const targetDay = WEEKDAYS[wkMatch[2]];
    const currentDay = base.getDay();

    if (qualifier === 'last') {
      const diff = (currentDay - targetDay + 7) % 7 || 7;
      return addDays(base, -diff);
    }
    const diff = (targetDay - currentDay + 7) % 7 || (qualifier === 'next' ? 7 : 0);
    return addDays(base, diff);
  }

  // "dec 25" or "dec 25 2026"
  const monthDayMatch = /^([a-z]+)\s+(\d{1,2})(?:[,\s]+(\d{4}))?$/.exec(text);
  if (monthDayMatch && monthDayMatch[1] in MONTHS) {
    const month = MONTHS[monthDayMatch[1]];
    const day = Number(monthDayMatch[2]);
    const year = monthDayMatch[3] ? Number(monthDayMatch[3]) : base.getFullYear();
    return new Date(year, month, day);
  }

  return null;
}

function parseTimeToken(token: string): { hour: number; minute: number } | null {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(token.trim());
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = m[2] ? Number(m[2]) : 0;
  const meridiem = m[3]?.toLowerCase();

  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

export function parseNaturalCommand(
  rawInput: string,
  referenceDate = new Date()
): NaturalCommandResult {
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();

  if (!trimmed) {
    return { type: 'unknown', message: 'Empty command' };
  }

  // View switch: "view week" / "month" / "week" / "day" / "year" / "gantt"
  const viewMatch = /^(?:view\s+)?(month|week|day|year|gantt)$/.exec(lower);
  if (viewMatch) {
    const view = viewMatch[1] as CalendarView;
    return { type: 'view', view, message: `Switched to ${view} view` };
  }

  // Range: "range dec 10 to dec 15"
  const rangeMatch = /^range\s+(.+?)\s+(?:to|-)\s+(.+)$/i.exec(trimmed);
  if (rangeMatch) {
    const start = parseNaturalDate(rangeMatch[1], referenceDate);
    const end = parseNaturalDate(rangeMatch[2], referenceDate);
    if (start && end) {
      const ordered = start <= end ? { start, end } : { start: end, end: start };
      return {
        type: 'range',
        range: ordered,
        message: `Selected range`,
      };
    }
  }

  // Add event: "add <title> [date] [time] [for 30m|1h]"
  if (lower.startsWith('add ')) {
    let rest = trimmed.slice(4).trim();
    let durationMinutes = 60;

    const durMatch = /\bfor\s+(\d+)\s*(m|min|mins|h|hr|hrs)\b/i.exec(rest);
    if (durMatch) {
      const val = Number(durMatch[1]);
      durationMinutes = durMatch[2].toLowerCase().startsWith('h') ? val * 60 : val;
      rest = (rest.slice(0, durMatch.index) + rest.slice(durMatch.index + durMatch[0].length)).trim();
    }

    let timeParsed: { hour: number; minute: number } | null = null;
    const timeMatch = /\b(?:at\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm))\b/i.exec(rest);
    if (timeMatch) {
      timeParsed = parseTimeToken(timeMatch[1]);
      rest = (rest.slice(0, timeMatch.index) + rest.slice(timeMatch.index + timeMatch[0].length)).trim();
    }

    let dateParsed: Date | null = null;
    const dateCandidates = [
      /\b(\d{4}-\d{2}-\d{2})\b/i,
      /\b(today|tomorrow|tmr|yesterday)\b/i,
      /\b((?:next\s+|last\s+)?(?:sun|sunday|mon|monday|tue|tuesday|wed|wednesday|thu|thursday|fri|friday|sat|saturday))\b/i,
      /\b(in\s+\d+\s+(?:day|days|week|weeks|month|months))\b/i,
      /\b((?:jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\s+\d{1,2}(?:[,\s]+\d{4})?)\b/i,
    ];

    for (const pattern of dateCandidates) {
      const m = pattern.exec(rest);
      if (m) {
        const parsed = parseNaturalDate(m[1], referenceDate);
        if (parsed) {
          dateParsed = parsed;
          rest = (rest.slice(0, m.index) + rest.slice(m.index + m[0].length)).trim();
          break;
        }
      }
    }

    const title = rest.replace(/\s+on$/i, '').trim() || 'New Event';
    const baseDate = dateParsed ?? startOfDay(referenceDate);

    const start = timeParsed
      ? new Date(
          baseDate.getFullYear(),
          baseDate.getMonth(),
          baseDate.getDate(),
          timeParsed.hour,
          timeParsed.minute
        )
      : baseDate;

    const event: CalendarEvent = timeParsed
      ? {
          id: `cmd-${Date.now()}`,
          title,
          start,
          end: new Date(start.getTime() + durationMinutes * 60_000),
          allDay: false,
        }
      : {
          id: `cmd-${Date.now()}`,
          title,
          start,
          allDay: true,
        };

    return {
      type: 'add-event',
      event,
      message: `Added "${title}"`,
    };
  }

  // Fallback: try parsing as a date jump
  const jumped = parseNaturalDate(trimmed, referenceDate);
  if (jumped) {
    return {
      type: 'select',
      date: jumped,
      message: `Jumped to ${jumped.toDateString()}`,
    };
  }

  return {
    type: 'unknown',
    message: `Could not understand "${trimmed}"`,
  };
}

import { toDate } from './date-utils';
import type { CalendarEvent, NormalizedEvent } from './types';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatICSDateOnly(d: Date): string {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
}

function formatICSDateTime(d: Date): string {
  return `${formatICSDateOnly(d)}T${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
}

function escapeICS(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function unescapeICS(text: string): string {
  return text
    .replace(/\\n/g, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\');
}

export function exportEventsToICS(
  events: NormalizedEvent[],
  calendarName = 'dj-calendar'
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//dj-calendar//EN',
    `X-WR-CALNAME:${escapeICS(calendarName)}`,
  ];

  const stamp = formatICSDateTime(new Date());

  for (const ev of events) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${escapeICS(ev.id)}@dj-calendar`);
    lines.push(`DTSTAMP:${stamp}`);
    if (ev.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${formatICSDateOnly(ev.start)}`);
      lines.push(`DTEND;VALUE=DATE:${formatICSDateOnly(ev.end)}`);
    } else {
      lines.push(`DTSTART:${formatICSDateTime(ev.start)}`);
      lines.push(`DTEND:${formatICSDateTime(ev.end)}`);
    }
    lines.push(`SUMMARY:${escapeICS(ev.title)}`);
    if (ev.description) lines.push(`DESCRIPTION:${escapeICS(ev.description)}`);
    if (ev.location) lines.push(`LOCATION:${escapeICS(ev.location)}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function parseICSDateValue(raw: string): { date: Date; allDay: boolean } {
  const val = raw.trim();
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(val);
  if (dateOnly) {
    return {
      date: new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])),
      allDay: true,
    };
  }
  const dateTime = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/.exec(val);
  if (dateTime) {
    const [, y, m, d, hh, mm, ss, z] = dateTime;
    if (z === 'Z') {
      return {
        date: new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss))),
        allDay: false,
      };
    }
    return {
      date: new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss)),
      allDay: false,
    };
  }
  return { date: toDate(val), allDay: false };
}

export function importEventsFromICS(icsText: string): CalendarEvent[] {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events: CalendarEvent[] = [];
  let current: Record<string, string> | null = null;
  let idx = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      current = {};
      continue;
    }
    if (trimmed === 'END:VEVENT' && current) {
      if (current.DTSTART && current.SUMMARY) {
        const startParsed = parseICSDateValue(current.DTSTART);
        const endParsed = current.DTEND ? parseICSDateValue(current.DTEND) : null;
        events.push({
          id: current.UID || `ics-${++idx}`,
          title: unescapeICS(current.SUMMARY),
          start: startParsed.date,
          end: endParsed?.date,
          allDay: startParsed.allDay,
          description: current.DESCRIPTION ? unescapeICS(current.DESCRIPTION) : undefined,
          location: current.LOCATION ? unescapeICS(current.LOCATION) : undefined,
        });
      }
      current = null;
      continue;
    }
    if (current) {
      const colonIdx = trimmed.indexOf(':');
      if (colonIdx > 0) {
        const keyPart = trimmed.slice(0, colonIdx).split(';')[0].toUpperCase();
        const valuePart = trimmed.slice(colonIdx + 1);
        current[keyPart] = valuePart;
      }
    }
  }

  return events;
}

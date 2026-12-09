import { addDays, addMonths, addYears, endOfDay, startOfDay, toDate, toISODate } from './date-utils';
import type {
  BusynessLevel,
  EventConflict,
  FindFreeSlotsOptions,
  FreeSlot,
  NormalizedEvent,
  WeekdayIndex,
} from './types';

const MAX_RECURRENCE_INSTANCES = 500;

export function expandRecurringEvents(
  events: NormalizedEvent[],
  rangeStart: Date,
  rangeEnd: Date
): NormalizedEvent[] {
  const result: NormalizedEvent[] = [];
  const windowStart = startOfDay(rangeStart).getTime();
  const windowEnd = endOfDay(rangeEnd).getTime();

  for (const ev of events) {
    if (!ev.recurrence) {
      if (ev.start.getTime() <= windowEnd && ev.end.getTime() >= windowStart) {
        result.push(ev);
      }
      continue;
    }

    const rule = ev.recurrence;
    const interval = Math.max(1, rule.interval ?? 1);
    const maxCount = rule.count ?? MAX_RECURRENCE_INSTANCES;
    const untilTime = rule.until ? endOfDay(toDate(rule.until)).getTime() : windowEnd;
    const effectiveEnd = Math.min(windowEnd, untilTime);
    const durationMs = ev.end.getTime() - ev.start.getTime();

    let generated = 0;
    let cursor = new Date(ev.start.getTime());

    if (rule.freq === 'weekly' && rule.byWeekday && rule.byWeekday.length > 0) {
      const targetDays = new Set<WeekdayIndex>(rule.byWeekday);
      let weekCursor = startOfDay(ev.start);
      let safety = 0;

      while (weekCursor.getTime() <= effectiveEnd && generated < maxCount && safety < MAX_RECURRENCE_INSTANCES) {
        for (let d = 0; d < 7; d++) {
          const candidateDay = addDays(weekCursor, d);
          const candidateStart = new Date(
            candidateDay.getFullYear(),
            candidateDay.getMonth(),
            candidateDay.getDate(),
            ev.start.getHours(),
            ev.start.getMinutes(),
            ev.start.getSeconds(),
            ev.start.getMilliseconds()
          );

          if (candidateStart.getTime() < ev.start.getTime()) continue;
          if (candidateStart.getTime() > effectiveEnd) break;
          if (!targetDays.has(candidateStart.getDay() as WeekdayIndex)) continue;

          const candidateEnd = new Date(candidateStart.getTime() + durationMs);
          generated++;
          if (candidateStart.getTime() <= windowEnd && candidateEnd.getTime() >= windowStart) {
            result.push({
              ...ev,
              id: `${ev.id}::${toISODate(candidateStart)}`,
              sourceId: ev.id,
              start: candidateStart,
              end: candidateEnd,
              isRecurringInstance: true,
            });
          }
          if (generated >= maxCount) break;
        }
        weekCursor = addDays(weekCursor, 7 * interval);
        safety++;
      }
      continue;
    }

    while (cursor.getTime() <= effectiveEnd && generated < maxCount) {
      const instanceEnd = new Date(cursor.getTime() + durationMs);
      generated++;

      if (cursor.getTime() <= windowEnd && instanceEnd.getTime() >= windowStart) {
        result.push({
          ...ev,
          id: generated === 1 ? ev.id : `${ev.id}::${toISODate(cursor)}`,
          sourceId: ev.id,
          start: new Date(cursor.getTime()),
          end: instanceEnd,
          isRecurringInstance: generated > 1,
        });
      }

      if (rule.freq === 'daily') {
        cursor = addDays(cursor, interval);
      } else if (rule.freq === 'weekly') {
        cursor = addDays(cursor, 7 * interval);
      } else if (rule.freq === 'monthly') {
        cursor = addMonths(cursor, interval);
      } else {
        cursor = addYears(cursor, interval);
      }
    }
  }

  return result.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function detectConflicts(events: NormalizedEvent[]): EventConflict[] {
  const timed = events
    .filter((e) => !e.allDay)
    .slice()
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const conflicts: EventConflict[] = [];

  for (let i = 0; i < timed.length; i++) {
    const a = timed[i];
    for (let j = i + 1; j < timed.length; j++) {
      const b = timed[j];
      if (b.start.getTime() >= a.end.getTime()) {
        break;
      }
      const overlapStart = new Date(Math.max(a.start.getTime(), b.start.getTime()));
      const overlapEnd = new Date(Math.min(a.end.getTime(), b.end.getTime()));
      const overlapMinutes = Math.round((overlapEnd.getTime() - overlapStart.getTime()) / 60_000);
      if (overlapMinutes > 0) {
        conflicts.push({
          a,
          b,
          overlapStart,
          overlapEnd,
          overlapMinutes,
        });
      }
    }
  }

  return conflicts;
}

export function findFreeSlots(
  date: Date,
  eventsForDay: NormalizedEvent[],
  durationMinutes = 30,
  options: FindFreeSlotsOptions = {}
): FreeSlot[] {
  const workStartHour = options.workStartHour ?? 9;
  const workEndHour = options.workEndHour ?? 17;
  const minDurationMs = Math.max(5, durationMinutes) * 60_000;

  const windowStart = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    workStartHour,
    0,
    0,
    0
  ).getTime();
  const windowEnd = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    workEndHour,
    0,
    0,
    0
  ).getTime();

  if (windowEnd <= windowStart) return [];

  // Merge busy intervals
  const busy = eventsForDay
    .filter((e) => !e.allDay)
    .map((e) => ({
      start: Math.max(windowStart, e.start.getTime()),
      end: Math.min(windowEnd, e.end.getTime()),
    }))
    .filter((b) => b.end > b.start)
    .sort((a, b) => a.start - b.start);

  const merged: Array<{ start: number; end: number }> = [];
  for (const interval of busy) {
    const last = merged[merged.length - 1];
    if (!last || interval.start > last.end) {
      merged.push({ ...interval });
    } else {
      last.end = Math.max(last.end, interval.end);
    }
  }

  const free: FreeSlot[] = [];
  let cursor = windowStart;

  for (const block of merged) {
    if (block.start - cursor >= minDurationMs) {
      free.push({
        start: new Date(cursor),
        end: new Date(block.start),
        durationMinutes: Math.round((block.start - cursor) / 60_000),
      });
    }
    cursor = Math.max(cursor, block.end);
  }

  if (windowEnd - cursor >= minDurationMs) {
    free.push({
      start: new Date(cursor),
      end: new Date(windowEnd),
      durationMinutes: Math.round((windowEnd - cursor) / 60_000),
    });
  }

  return free;
}

export function computeDayBusyness(eventsForDay: NormalizedEvent[]): BusynessLevel {
  if (eventsForDay.length === 0) return 'none';

  let totalMinutes = 0;
  for (const ev of eventsForDay) {
    if (ev.allDay) {
      totalMinutes += 120;
    } else {
      totalMinutes += Math.max(15, (ev.end.getTime() - ev.start.getTime()) / 60_000);
    }
  }

  if (totalMinutes >= 300 || eventsForDay.length >= 4) return 'high';
  if (totalMinutes >= 120 || eventsForDay.length >= 2) return 'medium';
  return 'low';
}

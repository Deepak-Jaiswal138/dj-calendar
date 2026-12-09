import { describe, expect, it } from 'vitest';
import { createCalendar, parseNaturalDate, toISODate } from '../src';

describe('Unique dj-calendar features', () => {
  it('expands recurring events across days and weeks', () => {
    const cal = createCalendar({
      initialDate: '2026-12-01',
      events: [
        {
          id: 'standup',
          title: 'Standup',
          start: new Date(2026, 11, 1, 9, 0),
          end: new Date(2026, 11, 1, 9, 15),
          recurrence: {
            freq: 'weekly',
            byWeekday: [1, 3, 5], // Mon, Wed, Fri
            count: 5,
          },
        },
      ],
    });

    const decEvents = cal.getEventsForRange('2026-12-01', '2026-12-15');
    expect(decEvents).toHaveLength(5);
    expect(decEvents.every((e) => e.isRecurringInstance)).toBe(true);
  });

  it('detects scheduling conflicts and finds free time slots', () => {
    const cal = createCalendar({
      initialDate: '2026-12-08',
      showBusynessHeatmap: true,
      events: [
        {
          id: '1',
          title: 'Meeting A',
          start: new Date(2026, 11, 8, 10, 0),
          end: new Date(2026, 11, 8, 11, 30),
        },
        {
          id: '2',
          title: 'Meeting B',
          start: new Date(2026, 11, 8, 11, 0),
          end: new Date(2026, 11, 8, 12, 0),
        },
      ],
    });

    const conflicts = cal.detectConflicts('2026-12-08');
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].overlapMinutes).toBe(30);

    const freeSlots = cal.findFreeSlots('2026-12-08', 60, {
      workStartHour: 9,
      workEndHour: 17,
    });
    expect(freeSlots).toHaveLength(2);
    expect(freeSlots[0].durationMinutes).toBe(60); // 9:00 - 10:00
    expect(freeSlots[1].durationMinutes).toBe(300); // 12:00 - 17:00

    const dec8Cell = cal
      .getSnapshot()
      .monthGrid.flatMap((w) => w.days)
      .find((d) => d.iso === '2026-12-08')!;
    expect(dec8Cell.hasConflict).toBe(true);
    expect(dec8Cell.busyness).toBe('medium');
  });

  it('parses natural language commands for navigation, ranges, views, and quick-add', () => {
    const ref = new Date(2026, 11, 8); // Tue Dec 8, 2026
    expect(toISODate(parseNaturalDate('tomorrow', ref)!)).toBe('2026-12-09');
    expect(toISODate(parseNaturalDate('in 2 weeks', ref)!)).toBe('2026-12-22');
    expect(toISODate(parseNaturalDate('next friday', ref)!)).toBe('2026-12-11');

    const cal = createCalendar({ initialDate: '2026-12-08' });

    const addRes = cal.runCommand('add Design Sync tomorrow 10:30am for 45m');
    expect(addRes.type).toBe('add-event');
    expect(cal.getEventsForDate(new Date(2026, 11, 9))).toHaveLength(1);
    expect(cal.getEventsForDate(new Date(2026, 11, 9))[0].title).toBe('Design Sync');

    const rangeRes = cal.runCommand('range dec 10 to dec 15');
    expect(rangeRes.type).toBe('range');
    expect(cal.isInRange(new Date(2026, 11, 12))).toBe(true);

    const viewRes = cal.runCommand('view week');
    expect(viewRes.type).toBe('view');
    expect(cal.getSnapshot().view).toBe('week');
  });

  it('exports and imports RFC 5545 .ics calendars losslessly', () => {
    const cal = createCalendar({
      events: [
        {
          id: 'ev-ics-1',
          title: 'Quarterly Planning, Q1',
          start: new Date(2026, 11, 15, 14, 0),
          end: new Date(2026, 11, 15, 15, 30),
          description: 'Bring roadmap',
          location: 'Room 4B',
        },
        {
          id: 'ev-ics-2',
          title: 'Company Holiday',
          start: '2026-12-25',
          allDay: true,
        },
      ],
    });

    const ics = cal.exportICS('Work');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:Quarterly Planning\\, Q1');

    const cal2 = createCalendar();
    const imported = cal2.importICS(ics, true);
    expect(imported).toHaveLength(2);
    expect(imported[0].title).toBe('Quarterly Planning, Q1');
    expect(imported[0].location).toBe('Room 4B');
    expect(imported[1].allDay).toBe(true);
  });

  it('renders secondary timezone labels in schedule hour slots', () => {
    const cal = createCalendar({
      initialDate: '2026-12-08',
      view: 'day',
      startHour: 9,
      endHour: 11,
      secondaryTimezones: ['UTC', 'Asia/Tokyo'],
    });

    const hours = cal.getSnapshot().daySchedule.hours;
    expect(hours).toHaveLength(2);
    expect(hours[0].secondaryLabels).toHaveLength(2);
    expect(hours[0].secondaryLabels![0]).toContain('UTC');
    expect(hours[0].secondaryLabels![1]).toContain('Tokyo');
  });

  it('builds a Gantt timeline with grouped resource rows and progress bars', () => {
    const cal = createCalendar({
      initialDate: '2026-12-09',
      view: 'gantt',
      ganttDays: 14,
      events: [
        {
          id: 't1',
          title: 'API Design',
          group: 'Backend',
          start: '2026-12-07',
          end: '2026-12-10',
          allDay: true,
          progress: 100,
        },
        {
          id: 't2',
          title: 'DB Migration',
          group: 'Backend',
          start: '2026-12-11',
          end: '2026-12-14',
          allDay: true,
          progress: 50,
        },
        {
          id: 't3',
          title: 'UI Polish',
          start: '2026-12-09',
          end: '2026-12-12',
          allDay: true,
          progress: 25,
        },
      ],
    });

    const gantt = cal.getSnapshot().ganttTimeline;
    expect(gantt.days).toHaveLength(14);
    expect(gantt.rows).toHaveLength(2); // "Backend" (2 bars) and "UI Polish" (1 bar)
    expect(gantt.rows[0].label).toBe('Backend');
    expect(gantt.rows[0].bars).toHaveLength(2);
    expect(gantt.rows[0].bars[0].progress).toBe(100);
    expect(gantt.rows[1].bars[0].widthPercent).toBeGreaterThan(0);
  });
});

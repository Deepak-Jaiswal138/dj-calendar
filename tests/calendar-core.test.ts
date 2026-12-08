import { describe, expect, it, vi } from 'vitest';
import {
  CalendarEngine,
  addMonths,
  createCalendar,
  getISOWeekNumber,
  startOfWeek,
  toDate,
  toISODate,
} from '../src';

describe('date-utils', () => {
  it('parses YYYY-MM-DD as local midnight without UTC shift', () => {
    const d = toDate('2026-03-15');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(15);
    expect(toISODate(d)).toBe('2026-03-15');
  });

  it('clamps end-of-month when adding months', () => {
    const jan31 = toDate('2026-01-31');
    const feb = addMonths(jan31, 1);
    expect(toISODate(feb)).toBe('2026-02-28');
  });

  it('computes startOfWeek for Sunday and Monday', () => {
    const wed = toDate('2026-12-09'); // Wednesday
    expect(toISODate(startOfWeek(wed, 0))).toBe('2026-12-06'); // Sunday
    expect(toISODate(startOfWeek(wed, 1))).toBe('2026-12-07'); // Monday
  });

  it('computes ISO week numbers accurately', () => {
    expect(getISOWeekNumber(toDate('2026-01-01'))).toBe(1);
    expect(getISOWeekNumber(toDate('2026-12-08'))).toBe(50);
  });
});

describe('CalendarEngine', () => {
  it('builds a 6x7 month grid and respects weekStartsOn', () => {
    const cal = createCalendar({
      initialDate: '2026-12-01',
      weekStartsOn: 1,
      showWeekNumbers: true,
    });

    const snap = cal.getSnapshot();
    expect(snap.monthGrid).toHaveLength(6);
    expect(snap.monthGrid[0].days).toHaveLength(7);
    // Dec 1, 2026 is Tuesday -> Monday Nov 30 is first cell
    expect(snap.monthGrid[0].days[0].iso).toBe('2026-11-30');
    expect(snap.monthGrid[0].days[0].isCurrentMonth).toBe(false);
    expect(snap.monthGrid[0].days[1].iso).toBe('2026-12-01');
    expect(snap.monthGrid[0].days[1].isCurrentMonth).toBe(true);
  });

  it('supports single, multiple, and range selection modes', () => {
    const onChange = vi.fn();
    const cal = new CalendarEngine({
      initialDate: '2026-12-01',
      mode: 'single',
      onChange,
    });

    cal.selectDate('2026-12-10');
    expect(cal.isSelected(toDate('2026-12-10'))).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);

    cal.updateOptions({ mode: 'multiple', selected: [] });
    cal.selectDate('2026-12-10');
    cal.selectDate('2026-12-12');
    expect(cal.isSelected(toDate('2026-12-10'))).toBe(true);
    expect(cal.isSelected(toDate('2026-12-12'))).toBe(true);
    cal.selectDate('2026-12-10'); // toggle off
    expect(cal.isSelected(toDate('2026-12-10'))).toBe(false);

    cal.updateOptions({ mode: 'range', selected: { start: null, end: null } });
    cal.selectDate('2026-12-15');
    cal.selectDate('2026-12-10'); // reverse order should swap
    expect(cal.isInRange(toDate('2026-12-12'))).toBe(true);
    expect(cal.isInRange(toDate('2026-12-15'))).toBe(true);
    expect(cal.isInRange(toDate('2026-12-09'))).toBe(false);
  });

  it('prevents selecting disabled dates (minDate, maxDate, predicate)', () => {
    const onChange = vi.fn();
    const cal = createCalendar({
      initialDate: '2026-12-10',
      minDate: '2026-12-05',
      maxDate: '2026-12-20',
      disabledDates: (d) => d.getDay() === 0, // Sundays disabled
      onChange,
    });

    cal.selectDate('2026-12-04'); // before minDate
    cal.selectDate('2026-12-21'); // after maxDate
    cal.selectDate('2026-12-06'); // Sunday
    expect(onChange).not.toHaveBeenCalled();

    cal.selectDate('2026-12-07'); // Monday in range
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('handles events CRUD and overlapping timed event layout', () => {
    const cal = createCalendar({
      initialDate: '2026-12-08',
      view: 'day',
      startHour: 8,
      endHour: 18,
      events: [
        {
          id: '1',
          title: 'Standup',
          start: new Date(2026, 11, 8, 9, 0),
          end: new Date(2026, 11, 8, 10, 0),
        },
        {
          id: '2',
          title: 'Design Review',
          start: new Date(2026, 11, 8, 9, 30),
          end: new Date(2026, 11, 8, 11, 0),
        },
        {
          id: '3',
          title: 'All Day Conf',
          start: '2026-12-08',
          allDay: true,
        },
      ],
    });

    const schedule = cal.getSnapshot().daySchedule;
    expect(schedule.allDayEvents).toHaveLength(1);
    expect(schedule.timedEvents).toHaveLength(2);
    expect(schedule.timedEvents[0].totalColumns).toBe(2);
    expect(schedule.timedEvents[1].totalColumns).toBe(2);
    expect(schedule.timedEvents[0].column).not.toBe(schedule.timedEvents[1].column);

    cal.addEvent({
      id: '4',
      title: 'Lunch',
      start: new Date(2026, 11, 8, 12, 0),
      end: new Date(2026, 11, 8, 13, 0),
    });
    expect(cal.getEventsForDate(toDate('2026-12-08'))).toHaveLength(4);

    cal.updateEvent('4', { title: 'Team Lunch' });
    expect(cal.getSnapshot().events.find((e) => e.id === '4')?.title).toBe('Team Lunch');

    cal.removeEvent('4');
    expect(cal.getEventsForDate(toDate('2026-12-08'))).toHaveLength(3);
  });

  it('supports keyboard navigation and view switching', () => {
    const cal = createCalendar({ initialDate: '2026-12-08' });
    const next = cal.handleKeyDown('ArrowRight', toDate('2026-12-08'));
    expect(next && toISODate(next)).toBe('2026-12-09');

    cal.handleKeyDown('Enter', toDate('2026-12-09'));
    expect(cal.isSelected(toDate('2026-12-09'))).toBe(true);

    cal.setView('year');
    expect(cal.getSnapshot().yearMonths).toHaveLength(12);
    expect(cal.getSnapshot().headerTitle).toBe('2026');
  });
});

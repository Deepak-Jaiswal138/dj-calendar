import {
  addDays,
  addMonths,
  addYears,
  endOfDay,
  formatHourLabel,
  formatMonthName,
  formatWeekdayNames,
  getISOWeekNumber,
  isAfterDay,
  isBeforeDay,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfWeek,
  toDate,
  toISODate,
} from './date-utils';
import { exportEventsToICS, importEventsFromICS } from './ics';
import { parseNaturalCommand } from './nlp';
import {
  computeDayBusyness,
  detectConflicts,
  expandRecurringEvents,
  findFreeSlots,
} from './scheduling';
import type {
  CalendarEvent,
  CalendarOptions,
  CalendarSnapshot,
  CalendarView,
  DateRange,
  DayCell,
  DaySchedule,
  EventConflict,
  FindFreeSlotsOptions,
  FreeSlot,
  GanttBar,
  GanttDayColumn,
  GanttRow,
  GanttTimeline,
  MonthItem,
  NaturalCommandResult,
  NormalizedEvent,
  PositionedEvent,
  SelectionMode,
  SelectionValue,
  TimeSlot,
  WeekRow,
  WeekdayIndex,
} from './types';

export type CalendarListener = (snapshot: CalendarSnapshot) => void;

export class CalendarEngine {
  private view: CalendarView;
  private mode: SelectionMode;
  private activeDate: Date;
  private selected: SelectionValue;
  private minDate?: Date;
  private maxDate?: Date;
  private disabledDates?: Array<Date | string> | ((date: Date) => boolean);
  private weekStartsOn: WeekdayIndex;
  private locale: string;
  private events: NormalizedEvent[];
  private showWeekNumbers: boolean;
  private startHour: number;
  private endHour: number;
  private ganttDays: number;
  private secondaryTimezones: string[];
  private showCommandBar: boolean;
  private showBusynessHeatmap: boolean;

  private callbacks: Pick<
    CalendarOptions,
    'onChange' | 'onViewChange' | 'onDateClick' | 'onEventClick' | 'onNavigate'
  >;

  private listeners = new Set<CalendarListener>();
  private cachedSnapshot: CalendarSnapshot | null = null;

  constructor(options: CalendarOptions = {}) {
    this.view = options.view ?? 'month';
    this.mode = options.mode ?? 'single';
    this.activeDate = startOfDay(options.initialDate ? toDate(options.initialDate) : new Date());
    this.selected = this.normalizeSelection(options.selected ?? null, this.mode);
    this.minDate = options.minDate ? startOfDay(toDate(options.minDate)) : undefined;
    this.maxDate = options.maxDate ? startOfDay(toDate(options.maxDate)) : undefined;
    this.disabledDates = options.disabledDates;
    this.weekStartsOn = options.weekStartsOn ?? 0;
    this.locale = options.locale ?? 'en-US';
    this.events = this.normalizeEvents(options.events ?? []);
    this.showWeekNumbers = options.showWeekNumbers ?? false;
    this.startHour = Math.max(0, Math.min(23, options.startHour ?? 0));
    this.endHour = Math.max(this.startHour + 1, Math.min(24, options.endHour ?? 24));
    this.ganttDays = Math.max(7, Math.min(60, options.ganttDays ?? 14));
    this.secondaryTimezones = options.secondaryTimezones ?? [];
    this.showCommandBar = options.showCommandBar ?? false;
    this.showBusynessHeatmap = options.showBusynessHeatmap ?? false;

    this.callbacks = {
      onChange: options.onChange,
      onViewChange: options.onViewChange,
      onDateClick: options.onDateClick,
      onEventClick: options.onEventClick,
      onNavigate: options.onNavigate,
    };
  }

  public subscribe(listener: CalendarListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): CalendarSnapshot {
    if (!this.cachedSnapshot) {
      this.cachedSnapshot = this.buildSnapshot();
    }
    return this.cachedSnapshot;
  }

  public updateOptions(options: Partial<CalendarOptions>): void {
    let changed = false;

    if (options.view !== undefined && options.view !== this.view) {
      this.view = options.view;
      changed = true;
    }
    if (options.mode !== undefined && options.mode !== this.mode) {
      this.mode = options.mode;
      this.selected = this.normalizeSelection(options.selected ?? this.selected, this.mode);
      changed = true;
    } else if (options.selected !== undefined) {
      const nextSelected = this.normalizeSelection(options.selected, this.mode);
      if (!this.areSelectionsEqual(this.selected, nextSelected)) {
        this.selected = nextSelected;
        changed = true;
      }
    }
    if ('minDate' in options) {
      const nextMin = options.minDate ? startOfDay(toDate(options.minDate)) : undefined;
      if ((this.minDate?.getTime() ?? null) !== (nextMin?.getTime() ?? null)) {
        this.minDate = nextMin;
        changed = true;
      }
    }
    if ('maxDate' in options) {
      const nextMax = options.maxDate ? startOfDay(toDate(options.maxDate)) : undefined;
      if ((this.maxDate?.getTime() ?? null) !== (nextMax?.getTime() ?? null)) {
        this.maxDate = nextMax;
        changed = true;
      }
    }
    if ('disabledDates' in options && options.disabledDates !== this.disabledDates) {
      this.disabledDates = options.disabledDates;
      changed = true;
    }
    if (options.weekStartsOn !== undefined && options.weekStartsOn !== this.weekStartsOn) {
      this.weekStartsOn = options.weekStartsOn;
      changed = true;
    }
    if (options.locale !== undefined && options.locale !== this.locale) {
      this.locale = options.locale;
      changed = true;
    }
    if (options.events !== undefined) {
      const nextEvents = this.normalizeEvents(options.events);
      if (!this.areEventsEqual(this.events, nextEvents)) {
        this.events = nextEvents;
        changed = true;
      }
    }
    if (options.showWeekNumbers !== undefined && options.showWeekNumbers !== this.showWeekNumbers) {
      this.showWeekNumbers = options.showWeekNumbers;
      changed = true;
    }
    if (options.startHour !== undefined) {
      const nextStart = Math.max(0, Math.min(23, options.startHour));
      if (nextStart !== this.startHour) {
        this.startHour = nextStart;
        changed = true;
      }
    }
    if (options.endHour !== undefined) {
      const nextEnd = Math.max(this.startHour + 1, Math.min(24, options.endHour));
      if (nextEnd !== this.endHour) {
        this.endHour = nextEnd;
        changed = true;
      }
    }
    if (
      options.secondaryTimezones !== undefined &&
      options.secondaryTimezones.join(',') !== this.secondaryTimezones.join(',')
    ) {
      this.secondaryTimezones = options.secondaryTimezones;
      changed = true;
    }
    if (options.showCommandBar !== undefined && options.showCommandBar !== this.showCommandBar) {
      this.showCommandBar = options.showCommandBar;
      changed = true;
    }
    if (
      options.showBusynessHeatmap !== undefined &&
      options.showBusynessHeatmap !== this.showBusynessHeatmap
    ) {
      this.showBusynessHeatmap = options.showBusynessHeatmap;
      changed = true;
    }

    if (options.onChange !== undefined) this.callbacks.onChange = options.onChange;
    if (options.onViewChange !== undefined) this.callbacks.onViewChange = options.onViewChange;
    if (options.onDateClick !== undefined) this.callbacks.onDateClick = options.onDateClick;
    if (options.onEventClick !== undefined) this.callbacks.onEventClick = options.onEventClick;
    if (options.onNavigate !== undefined) this.callbacks.onNavigate = options.onNavigate;

    if (changed) {
      this.invalidateAndNotify();
    }
  }

  // Navigation
  public next(): void {
    switch (this.view) {
      case 'month':
        this.activeDate = addMonths(this.activeDate, 1);
        break;
      case 'week':
        this.activeDate = addDays(this.activeDate, 7);
        break;
      case 'day':
        this.activeDate = addDays(this.activeDate, 1);
        break;
      case 'year':
        this.activeDate = addYears(this.activeDate, 1);
        break;
      case 'gantt':
        this.activeDate = addDays(this.activeDate, this.ganttDays);
        break;
    }
    this.invalidateAndNotify();
    this.callbacks.onNavigate?.(new Date(this.activeDate.getTime()));
  }

  public prev(): void {
    switch (this.view) {
      case 'month':
        this.activeDate = addMonths(this.activeDate, -1);
        break;
      case 'week':
        this.activeDate = addDays(this.activeDate, -7);
        break;
      case 'day':
        this.activeDate = addDays(this.activeDate, -1);
        break;
      case 'year':
        this.activeDate = addYears(this.activeDate, -1);
        break;
      case 'gantt':
        this.activeDate = addDays(this.activeDate, -this.ganttDays);
        break;
    }
    this.invalidateAndNotify();
    this.callbacks.onNavigate?.(new Date(this.activeDate.getTime()));
  }

  public today(): void {
    this.activeDate = startOfDay(new Date());
    this.invalidateAndNotify();
    this.callbacks.onNavigate?.(new Date(this.activeDate.getTime()));
  }

  public goToDate(date: Date | string): void {
    this.activeDate = startOfDay(toDate(date));
    this.invalidateAndNotify();
    this.callbacks.onNavigate?.(new Date(this.activeDate.getTime()));
  }

  public setView(view: CalendarView): void {
    if (this.view === view) return;
    this.view = view;
    this.invalidateAndNotify();
    this.callbacks.onViewChange?.(view);
  }

  // Selection
  public selectDate(dateInput: Date | string): void {
    const date = startOfDay(toDate(dateInput));
    const dayEvents = this.getEventsForDate(date);
    this.callbacks.onDateClick?.(new Date(date.getTime()), dayEvents);

    if (this.isDisabled(date) || this.mode === 'none') {
      return;
    }

    if (this.mode === 'single') {
      this.selected = date;
    } else if (this.mode === 'multiple') {
      const current = Array.isArray(this.selected) ? [...this.selected] : [];
      const existingIndex = current.findIndex((d) => isSameDay(d, date));
      if (existingIndex >= 0) {
        current.splice(existingIndex, 1);
      } else {
        current.push(date);
      }
      this.selected = current;
    } else if (this.mode === 'range') {
      const range = this.isDateRange(this.selected)
        ? this.selected
        : { start: null, end: null };

      if (!range.start || (range.start && range.end)) {
        this.selected = { start: date, end: null };
      } else if (isBeforeDay(date, range.start)) {
        this.selected = { start: date, end: range.start };
      } else {
        this.selected = { start: range.start, end: date };
      }
    }

    this.invalidateAndNotify();
    this.callbacks.onChange?.(this.cloneSelection(this.selected));
  }

  public clearSelection(): void {
    if (this.mode === 'multiple') {
      this.selected = [];
    } else if (this.mode === 'range') {
      this.selected = { start: null, end: null };
    } else {
      this.selected = null;
    }
    this.invalidateAndNotify();
    this.callbacks.onChange?.(this.cloneSelection(this.selected));
  }

  public clickEvent(event: NormalizedEvent | string): void {
    const found =
      typeof event === 'string'
        ? this.events.find((e) => e.id === event)
        : event;
    if (found) {
      this.callbacks.onEventClick?.(found);
    }
  }

  // Events CRUD
  public setEvents(events: CalendarEvent[]): void {
    this.events = this.normalizeEvents(events);
    this.invalidateAndNotify();
  }

  public addEvent(event: CalendarEvent): void {
    this.events = this.normalizeEvents([...this.events, event]);
    this.invalidateAndNotify();
  }

  public updateEvent(id: string, patch: Partial<CalendarEvent>): void {
    this.events = this.normalizeEvents(
      this.events.map((ev) => (ev.id === id ? { ...ev, ...patch, id } : ev))
    );
    this.invalidateAndNotify();
  }

  public removeEvent(id: string): void {
    this.events = this.events.filter((ev) => ev.id !== id);
    this.invalidateAndNotify();
  }

  public getEventsForDate(date: Date): NormalizedEvent[] {
    return expandRecurringEvents(this.events, startOfDay(date), endOfDay(date));
  }

  public getEventsForRange(start: Date | string, end: Date | string): NormalizedEvent[] {
    return expandRecurringEvents(this.events, toDate(start), toDate(end));
  }

  // Smart Scheduling: Conflicts, Free Slots, NLP Command, ICS
  public detectConflicts(date?: Date | string): EventConflict[] {
    const targetEvents = date ? this.getEventsForDate(toDate(date)) : this.events;
    return detectConflicts(targetEvents);
  }

  public findFreeSlots(
    date: Date | string,
    durationMinutes = 30,
    options?: FindFreeSlotsOptions
  ): FreeSlot[] {
    const d = toDate(date);
    return findFreeSlots(d, this.getEventsForDate(d), durationMinutes, options);
  }

  public runCommand(input: string): NaturalCommandResult {
    const result = parseNaturalCommand(input, this.activeDate);

    if (result.type === 'view' && result.view) {
      this.setView(result.view);
    } else if (result.type === 'select' && result.date) {
      this.goToDate(result.date);
      if (this.mode !== 'none') {
        this.selectDate(result.date);
      }
    } else if (result.type === 'range' && result.range) {
      if (this.mode !== 'range') {
        this.mode = 'range';
      }
      this.selected = result.range;
      if (result.range.start) {
        this.activeDate = startOfDay(result.range.start);
      }
      this.invalidateAndNotify();
      this.callbacks.onChange?.(this.cloneSelection(this.selected));
    } else if (result.type === 'add-event' && result.event) {
      this.addEvent(result.event);
      this.goToDate(result.event.start);
    }

    return result;
  }

  public exportICS(calendarName = 'dj-calendar'): string {
    return exportEventsToICS(this.events, calendarName);
  }

  public importICS(icsText: string, replace = false): CalendarEvent[] {
    const imported = importEventsFromICS(icsText);
    if (replace) {
      this.setEvents(imported);
    } else {
      this.setEvents([...this.events, ...imported]);
    }
    return imported;
  }

  // Queries
  public isDisabled(date: Date): boolean {
    if (this.minDate && isBeforeDay(date, this.minDate)) return true;
    if (this.maxDate && isAfterDay(date, this.maxDate)) return true;
    if (!this.disabledDates) return false;
    if (typeof this.disabledDates === 'function') {
      return this.disabledDates(date);
    }
    return this.disabledDates.some((d) => isSameDay(toDate(d), date));
  }

  public isSelected(date: Date): boolean {
    if (!this.selected || this.mode === 'none') return false;
    if (this.selected instanceof Date) {
      return isSameDay(this.selected, date);
    }
    if (Array.isArray(this.selected)) {
      return this.selected.some((d) => isSameDay(d, date));
    }
    if (this.isDateRange(this.selected)) {
      const { start, end } = this.selected;
      if (start && isSameDay(start, date)) return true;
      if (end && isSameDay(end, date)) return true;
    }
    return false;
  }

  public isInRange(date: Date): boolean {
    if (this.mode !== 'range' || !this.isDateRange(this.selected)) return false;
    const { start, end } = this.selected;
    if (!start || !end) return false;
    return !isBeforeDay(date, start) && !isAfterDay(date, end);
  }

  // Keyboard navigation
  public handleKeyDown(key: string, focusedDate?: Date): Date | null {
    const base = focusedDate ? startOfDay(focusedDate) : this.activeDate;
    let next: Date | null = null;

    switch (key) {
      case 'ArrowLeft':
        next = addDays(base, -1);
        break;
      case 'ArrowRight':
        next = addDays(base, 1);
        break;
      case 'ArrowUp':
        next = addDays(base, -7);
        break;
      case 'ArrowDown':
        next = addDays(base, 7);
        break;
      case 'Home':
        next = startOfWeek(base, this.weekStartsOn);
        break;
      case 'End':
        next = addDays(startOfWeek(base, this.weekStartsOn), 6);
        break;
      case 'PageUp':
        next = addMonths(base, -1);
        break;
      case 'PageDown':
        next = addMonths(base, 1);
        break;
      case 'Enter':
      case ' ':
        this.selectDate(base);
        return base;
      default:
        return null;
    }

    if (next) {
      this.activeDate = next;
      this.invalidateAndNotify();
      this.callbacks.onNavigate?.(new Date(this.activeDate.getTime()));
    }
    return next;
  }

  // Grid & Schedule Builders
  public getHeaderTitle(): string {
    if (this.view === 'year') {
      return String(this.activeDate.getFullYear());
    }
    if (this.view === 'day') {
      return new Intl.DateTimeFormat(this.locale, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(this.activeDate);
    }
    if (this.view === 'week' || this.view === 'gantt') {
      const start = startOfWeek(this.activeDate, this.weekStartsOn);
      const end = addDays(start, this.view === 'gantt' ? this.ganttDays - 1 : 6);
      if (start.getMonth() === end.getMonth()) {
        return `${formatMonthName(start, this.locale)} ${start.getFullYear()}`;
      }
      if (start.getFullYear() === end.getFullYear()) {
        return `${formatMonthName(start, this.locale, 'short')} – ${formatMonthName(end, this.locale, 'short')} ${end.getFullYear()}`;
      }
      return `${formatMonthName(start, this.locale, 'short')} ${start.getFullYear()} – ${formatMonthName(end, this.locale, 'short')} ${end.getFullYear()}`;
    }
    return new Intl.DateTimeFormat(this.locale, {
      month: 'long',
      year: 'numeric',
    }).format(this.activeDate);
  }

  public getMonthGrid(): WeekRow[] {
    const firstOfMonth = new Date(this.activeDate.getFullYear(), this.activeDate.getMonth(), 1);
    const gridStart = startOfWeek(firstOfMonth, this.weekStartsOn);
    const weeks: WeekRow[] = [];

    for (let w = 0; w < 6; w++) {
      const days: DayCell[] = [];
      for (let d = 0; d < 7; d++) {
        const cellDate = addDays(gridStart, w * 7 + d);
        days.push(this.buildDayCell(cellDate, isSameMonth(cellDate, this.activeDate)));
      }
      weeks.push({
        weekNumber: getISOWeekNumber(days[0].date),
        days,
      });
    }

    return weeks;
  }

  public getWeekDays(): DayCell[] {
    const weekStart = startOfWeek(this.activeDate, this.weekStartsOn);
    const days: DayCell[] = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(weekStart, i);
      days.push(this.buildDayCell(d, isSameMonth(d, this.activeDate)));
    }
    return days;
  }

  public getWeekSchedule(): DaySchedule[] {
    const weekStart = startOfWeek(this.activeDate, this.weekStartsOn);
    const schedules: DaySchedule[] = [];
    for (let i = 0; i < 7; i++) {
      schedules.push(this.buildDaySchedule(addDays(weekStart, i)));
    }
    return schedules;
  }

  public getDaySchedule(date?: Date): DaySchedule {
    return this.buildDaySchedule(date ?? this.activeDate);
  }

  public getYearMonths(): MonthItem[] {
    const year = this.activeDate.getFullYear();
    const today = new Date();
    const items: MonthItem[] = [];

    for (let m = 0; m < 12; m++) {
      const monthDate = new Date(year, m, 1);
      const monthEnd = new Date(year, m + 1, 0);
      const isDisabled =
        (this.minDate ? isBeforeDay(monthEnd, this.minDate) : false) ||
        (this.maxDate ? isAfterDay(monthDate, this.maxDate) : false);
      const monthEvents = expandRecurringEvents(this.events, monthDate, monthEnd);
      const conflictCount = detectConflicts(monthEvents).length;

      items.push({
        month: m,
        year,
        name: formatMonthName(monthDate, this.locale, 'long'),
        shortName: formatMonthName(monthDate, this.locale, 'short'),
        isCurrentMonth: year === today.getFullYear() && m === today.getMonth(),
        isSelected: year === this.activeDate.getFullYear() && m === this.activeDate.getMonth(),
        isDisabled,
        eventCount: monthEvents.length,
        conflictCount,
      });
    }

    return items;
  }

  public getGanttTimeline(): GanttTimeline {
    const startDate = startOfWeek(this.activeDate, this.weekStartsOn);
    const endDate = endOfDay(addDays(startDate, this.ganttDays - 1));
    const today = new Date();

    const days: GanttDayColumn[] = [];
    for (let i = 0; i < this.ganttDays; i++) {
      const d = addDays(startDate, i);
      const dow = d.getDay();
      days.push({
        date: d,
        iso: toISODate(d),
        label: new Intl.DateTimeFormat(this.locale, {
          month: 'short',
          day: 'numeric',
        }).format(d),
        isToday: isSameDay(d, today),
        isWeekend: dow === 0 || dow === 6,
      });
    }

    const totalMs = endDate.getTime() - startDate.getTime() + 1;
    const expanded = expandRecurringEvents(this.events, startDate, endDate);
    const rowMap = new Map<string, GanttRow>();

    for (const ev of expanded) {
      const clampedStart = Math.max(startDate.getTime(), ev.start.getTime());
      const clampedEnd = Math.min(endDate.getTime(), Math.max(ev.end.getTime(), clampedStart + 3_600_000));
      const leftPercent = ((clampedStart - startDate.getTime()) / totalMs) * 100;
      const widthPercent = Math.max(2, ((clampedEnd - clampedStart) / totalMs) * 100);
      const progress = Math.max(0, Math.min(100, ev.progress ?? 0));

      const bar: GanttBar = {
        event: ev,
        leftPercent,
        widthPercent,
        progress,
      };

      const rowKey = ev.group ? `group:${ev.group}` : `event:${ev.id}`;
      const existing = rowMap.get(rowKey);
      if (existing) {
        existing.bars.push(bar);
      } else {
        rowMap.set(rowKey, {
          id: rowKey,
          label: ev.group ?? ev.title,
          group: ev.group,
          bars: [bar],
        });
      }
    }

    return {
      startDate,
      endDate,
      days,
      rows: Array.from(rowMap.values()),
    };
  }

  private buildSnapshot(): CalendarSnapshot {
    return {
      view: this.view,
      mode: this.mode,
      activeDate: new Date(this.activeDate.getTime()),
      selected: this.cloneSelection(this.selected),
      locale: this.locale,
      weekStartsOn: this.weekStartsOn,
      showWeekNumbers: this.showWeekNumbers,
      startHour: this.startHour,
      endHour: this.endHour,
      secondaryTimezones: [...this.secondaryTimezones],
      showCommandBar: this.showCommandBar,
      showBusynessHeatmap: this.showBusynessHeatmap,
      headerTitle: this.getHeaderTitle(),
      weekdayLabels: formatWeekdayNames(this.locale, this.weekStartsOn, 'short'),
      monthGrid: this.getMonthGrid(),
      weekDays: this.getWeekDays(),
      weekSchedule: this.getWeekSchedule(),
      daySchedule: this.getDaySchedule(),
      yearMonths: this.getYearMonths(),
      ganttTimeline: this.getGanttTimeline(),
      events: [...this.events],
    };
  }

  private buildDayCell(date: Date, isCurrentMonth: boolean): DayCell {
    const today = new Date();
    const range = this.isDateRange(this.selected) ? this.selected : null;
    const isRangeStart = Boolean(range?.start && isSameDay(range.start, date));
    const isRangeEnd = Boolean(range?.end && isSameDay(range.end, date));
    const dayOfWeek = date.getDay();

    const dayEvents = this.getEventsForDate(date);
    const hasConflict = detectConflicts(dayEvents).length > 0;
    const busyness = computeDayBusyness(dayEvents);

    return {
      date,
      iso: toISODate(date),
      day: date.getDate(),
      month: date.getMonth(),
      year: date.getFullYear(),
      isCurrentMonth,
      isToday: isSameDay(date, today),
      isSelected: this.isSelected(date),
      isRangeStart,
      isRangeEnd,
      isInRange: this.isInRange(date),
      isDisabled: this.isDisabled(date),
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      busyness,
      hasConflict,
      events: dayEvents,
    };
  }

  private buildDaySchedule(date: Date): DaySchedule {
    const dayStart = startOfDay(date);
    const dayEnd = endOfDay(date);
    const dayEvents = this.getEventsForDate(date);
    const allDayEvents: NormalizedEvent[] = [];
    const rawTimedEvents: NormalizedEvent[] = [];

    for (const ev of dayEvents) {
      if (ev.allDay || (ev.start <= dayStart && ev.end >= dayEnd)) {
        allDayEvents.push(ev);
      } else {
        rawTimedEvents.push(ev);
      }
    }

    const totalMinutes = (this.endHour - this.startHour) * 60;
    const windowStartMinutes = this.startHour * 60;

    const mapped = rawTimedEvents
      .map((ev) => {
        const clampedStart = ev.start < dayStart ? dayStart : ev.start;
        const clampedEnd = ev.end > dayEnd ? dayEnd : ev.end;
        const startMin = clampedStart.getHours() * 60 + clampedStart.getMinutes();
        const endMin = Math.max(
          startMin + 15,
          clampedEnd.getHours() * 60 + clampedEnd.getMinutes()
        );
        return {
          event: ev,
          startMin: Math.max(windowStartMinutes, startMin),
          endMin: Math.min(this.endHour * 60, endMin),
        };
      })
      .filter((item) => item.endMin > item.startMin)
      .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

    const timedEvents = this.layoutOverlappingEvents(mapped, windowStartMinutes, totalMinutes);

    const hours: TimeSlot[] = [];
    for (let h = this.startHour; h < this.endHour; h++) {
      const slotDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, 0, 0, 0);
      const secondaryLabels =
        this.secondaryTimezones.length > 0
          ? this.secondaryTimezones.map((tz) => {
              try {
                const formatted = new Intl.DateTimeFormat(this.locale, {
                  hour: 'numeric',
                  minute: '2-digit',
                  timeZone: tz,
                }).format(slotDate);
                const shortTz = tz.split('/').pop()?.replace(/_/g, ' ') ?? tz;
                return `${formatted} ${shortTz}`;
              } catch {
                return '';
              }
            })
          : undefined;

      hours.push({
        hour: h,
        label: formatHourLabel(h, this.locale),
        secondaryLabels,
        date: slotDate,
      });
    }

    return {
      date: dayStart,
      iso: toISODate(dayStart),
      isToday: isSameDay(dayStart, new Date()),
      allDayEvents,
      timedEvents,
      hours,
    };
  }

  private layoutOverlappingEvents(
    items: Array<{ event: NormalizedEvent; startMin: number; endMin: number }>,
    windowStartMinutes: number,
    totalMinutes: number
  ): PositionedEvent[] {
    if (items.length === 0) return [];

    // Group into connected overlapping clusters
    const clusters: Array<typeof items> = [];
    let currentCluster: typeof items = [];
    let clusterEnd = -1;

    for (const item of items) {
      if (currentCluster.length === 0 || item.startMin < clusterEnd) {
        currentCluster.push(item);
        clusterEnd = Math.max(clusterEnd, item.endMin);
      } else {
        clusters.push(currentCluster);
        currentCluster = [item];
        clusterEnd = item.endMin;
      }
    }
    if (currentCluster.length > 0) {
      clusters.push(currentCluster);
    }

    const positioned: PositionedEvent[] = [];

    for (const cluster of clusters) {
      const columnEnds: number[] = [];
      const assignments: Array<{ item: (typeof items)[number]; col: number }> = [];

      for (const item of cluster) {
        let placedCol = columnEnds.findIndex((end) => end <= item.startMin);
        if (placedCol === -1) {
          placedCol = columnEnds.length;
          columnEnds.push(item.endMin);
        } else {
          columnEnds[placedCol] = item.endMin;
        }
        assignments.push({ item, col: placedCol });
      }

      const totalColumns = columnEnds.length;
      for (const { item, col } of assignments) {
        const topPercent = ((item.startMin - windowStartMinutes) / totalMinutes) * 100;
        const heightPercent = ((item.endMin - item.startMin) / totalMinutes) * 100;
        positioned.push({
          event: item.event,
          topPercent,
          heightPercent,
          column: col,
          totalColumns,
        });
      }
    }

    return positioned;
  }

  private normalizeEvents(events: CalendarEvent[]): NormalizedEvent[] {
    return events
      .map((ev) => {
        const start = toDate(ev.start);
        const end = ev.end ? toDate(ev.end) : ev.allDay ? endOfDay(start) : new Date(start.getTime() + 3_600_000);
        return {
          ...ev,
          start,
          end: end < start ? start : end,
          allDay: Boolean(ev.allDay),
        };
      })
      .sort((a, b) => a.start.getTime() - b.start.getTime());
  }

  private normalizeSelection(value: SelectionValue, mode: SelectionMode): SelectionValue {
    if (mode === 'none') return null;
    if (mode === 'multiple') {
      if (Array.isArray(value)) return value.map((d) => startOfDay(toDate(d)));
      if (value instanceof Date) return [startOfDay(value)];
      return [];
    }
    if (mode === 'range') {
      if (this.isDateRange(value)) {
        return {
          start: value.start ? startOfDay(toDate(value.start)) : null,
          end: value.end ? startOfDay(toDate(value.end)) : null,
        };
      }
      return { start: null, end: null };
    }
    if (value instanceof Date) return startOfDay(value);
    return null;
  }

  private cloneSelection(value: SelectionValue): SelectionValue {
    if (value instanceof Date) return new Date(value.getTime());
    if (Array.isArray(value)) return value.map((d) => new Date(d.getTime()));
    if (this.isDateRange(value)) {
      return {
        start: value.start ? new Date(value.start.getTime()) : null,
        end: value.end ? new Date(value.end.getTime()) : null,
      };
    }
    return null;
  }

  private isDateRange(value: unknown): value is DateRange {
    return (
      typeof value === 'object' &&
      value !== null &&
      !(value instanceof Date) &&
      !Array.isArray(value) &&
      'start' in value &&
      'end' in value
    );
  }

  private areSelectionsEqual(a: SelectionValue, b: SelectionValue): boolean {
    if (a === b) return true;
    if (a instanceof Date && b instanceof Date) return isSameDay(a, b);
    if (Array.isArray(a) && Array.isArray(b)) {
      return a.length === b.length && a.every((d, i) => isSameDay(d, b[i]));
    }
    if (this.isDateRange(a) && this.isDateRange(b)) {
      const startEq =
        (a.start === null && b.start === null) ||
        (a.start !== null && b.start !== null && isSameDay(a.start, b.start));
      const endEq =
        (a.end === null && b.end === null) ||
        (a.end !== null && b.end !== null && isSameDay(a.end, b.end));
      return startEq && endEq;
    }
    return false;
  }

  private areEventsEqual(a: NormalizedEvent[], b: NormalizedEvent[]): boolean {
    if (a === b) return true;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (
        a[i].id !== b[i].id ||
        a[i].title !== b[i].title ||
        a[i].start.getTime() !== b[i].start.getTime() ||
        a[i].end.getTime() !== b[i].end.getTime() ||
        a[i].allDay !== b[i].allDay ||
        a[i].color !== b[i].color
      ) {
        return false;
      }
    }
    return true;
  }

  private invalidateAndNotify(): void {
    this.cachedSnapshot = null;
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}

export function createCalendar(options?: CalendarOptions): CalendarEngine {
  return new CalendarEngine(options);
}

export type CalendarView = 'month' | 'week' | 'day' | 'year' | 'gantt';

export type SelectionMode = 'single' | 'range' | 'multiple' | 'none';

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

export type SelectionValue = Date | Date[] | DateRange | null;

export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface RecurrenceRule {
  freq: RecurrenceFrequency;
  interval?: number;
  count?: number;
  until?: Date | string;
  byWeekday?: WeekdayIndex[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date | string;
  end?: Date | string;
  allDay?: boolean;
  color?: string;
  description?: string;
  location?: string;
  group?: string;
  progress?: number;
  recurrence?: RecurrenceRule;
  meta?: Record<string, unknown>;
}

export interface NormalizedEvent {
  id: string;
  sourceId?: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  color?: string;
  description?: string;
  location?: string;
  group?: string;
  progress?: number;
  recurrence?: RecurrenceRule;
  isRecurringInstance?: boolean;
  meta?: Record<string, unknown>;
}

export interface EventConflict {
  a: NormalizedEvent;
  b: NormalizedEvent;
  overlapStart: Date;
  overlapEnd: Date;
  overlapMinutes: number;
}

export interface FreeSlot {
  start: Date;
  end: Date;
  durationMinutes: number;
}

export interface FindFreeSlotsOptions {
  workStartHour?: number;
  workEndHour?: number;
  stepMinutes?: number;
}

export type BusynessLevel = 'none' | 'low' | 'medium' | 'high';

export interface NaturalCommandResult {
  type: 'navigate' | 'select' | 'range' | 'add-event' | 'view' | 'unknown';
  message: string;
  date?: Date;
  range?: DateRange;
  event?: CalendarEvent;
  view?: CalendarView;
}

export interface DayCell {
  date: Date;
  iso: string;
  day: number;
  month: number;
  year: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isInRange: boolean;
  isDisabled: boolean;
  isWeekend: boolean;
  busyness: BusynessLevel;
  hasConflict: boolean;
  events: NormalizedEvent[];
}

export interface WeekRow {
  weekNumber: number;
  days: DayCell[];
}

export interface PositionedEvent {
  event: NormalizedEvent;
  topPercent: number;
  heightPercent: number;
  column: number;
  totalColumns: number;
}

export interface TimeSlot {
  hour: number;
  label: string;
  secondaryLabels?: string[];
  date: Date;
}

export interface DaySchedule {
  date: Date;
  iso: string;
  isToday: boolean;
  allDayEvents: NormalizedEvent[];
  timedEvents: PositionedEvent[];
  hours: TimeSlot[];
}

export interface GanttDayColumn {
  date: Date;
  iso: string;
  label: string;
  isToday: boolean;
  isWeekend: boolean;
}

export interface GanttBar {
  event: NormalizedEvent;
  leftPercent: number;
  widthPercent: number;
  progress: number;
}

export interface GanttRow {
  id: string;
  label: string;
  group?: string;
  bars: GanttBar[];
}

export interface GanttTimeline {
  startDate: Date;
  endDate: Date;
  days: GanttDayColumn[];
  rows: GanttRow[];
}

export interface MonthItem {
  month: number;
  year: number;
  name: string;
  shortName: string;
  isCurrentMonth: boolean;
  isSelected: boolean;
  isDisabled: boolean;
  eventCount: number;
  conflictCount: number;
}

export interface CalendarOptions {
  view?: CalendarView;
  mode?: SelectionMode;
  selected?: SelectionValue;
  initialDate?: Date | string;
  minDate?: Date | string;
  maxDate?: Date | string;
  disabledDates?: Array<Date | string> | ((date: Date) => boolean);
  weekStartsOn?: WeekdayIndex;
  locale?: string;
  events?: CalendarEvent[];
  showWeekNumbers?: boolean;
  startHour?: number;
  endHour?: number;
  ganttDays?: number;
  secondaryTimezones?: string[];
  showCommandBar?: boolean;
  showBusynessHeatmap?: boolean;
  onChange?: (value: SelectionValue) => void;
  onViewChange?: (view: CalendarView) => void;
  onDateClick?: (date: Date, events: NormalizedEvent[]) => void;
  onEventClick?: (event: NormalizedEvent) => void;
  onNavigate?: (activeDate: Date) => void;
}

export interface CalendarSnapshot {
  view: CalendarView;
  mode: SelectionMode;
  activeDate: Date;
  selected: SelectionValue;
  locale: string;
  weekStartsOn: WeekdayIndex;
  showWeekNumbers: boolean;
  startHour: number;
  endHour: number;
  secondaryTimezones: string[];
  showCommandBar: boolean;
  showBusynessHeatmap: boolean;
  headerTitle: string;
  weekdayLabels: string[];
  monthGrid: WeekRow[];
  weekDays: DayCell[];
  weekSchedule: DaySchedule[];
  daySchedule: DaySchedule;
  yearMonths: MonthItem[];
  ganttTimeline: GanttTimeline;
  events: NormalizedEvent[];
}

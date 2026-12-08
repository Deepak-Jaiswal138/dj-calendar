export type CalendarView = 'month' | 'week' | 'day' | 'year';

export type SelectionMode = 'single' | 'range' | 'multiple' | 'none';

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

export type SelectionValue = Date | Date[] | DateRange | null;

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date | string;
  end?: Date | string;
  allDay?: boolean;
  color?: string;
  description?: string;
  location?: string;
  meta?: Record<string, unknown>;
}

export interface NormalizedEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  color?: string;
  description?: string;
  location?: string;
  meta?: Record<string, unknown>;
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

export interface MonthItem {
  month: number;
  year: number;
  name: string;
  shortName: string;
  isCurrentMonth: boolean;
  isSelected: boolean;
  isDisabled: boolean;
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
  headerTitle: string;
  weekdayLabels: string[];
  monthGrid: WeekRow[];
  weekDays: DayCell[];
  weekSchedule: DaySchedule[];
  daySchedule: DaySchedule;
  yearMonths: MonthItem[];
  events: NormalizedEvent[];
}

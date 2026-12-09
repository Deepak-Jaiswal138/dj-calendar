import type { Meta, StoryObj } from '@storybook/react-vite';
import { DjCalendar } from '../react';
import type { CalendarEvent } from '../core/types';

const SAMPLE_EVENTS: CalendarEvent[] = [
  {
    id: '1',
    title: 'Daily Standup',
    start: '2026-12-07T09:30:00',
    end: '2026-12-07T10:00:00',
    color: '#2563eb',
    recurrence: { freq: 'weekly', byWeekday: [1, 2, 3, 4, 5], count: 15 },
  },
  {
    id: '2',
    title: 'Design Review (Conflict)',
    start: '2026-12-09T09:45:00',
    end: '2026-12-09T11:00:00',
    color: '#dc2626',
  },
  {
    id: '3',
    title: 'Product Launch',
    start: '2026-12-15',
    allDay: true,
    color: '#16a34a',
  },
  {
    id: '4',
    title: 'Team Offsite',
    start: '2026-12-18',
    end: '2026-12-19',
    allDay: true,
    color: '#9333ea',
  },
];

const meta: Meta<typeof DjCalendar> = {
  title: 'dj-calendar/DjCalendar',
  component: DjCalendar,
  argTypes: {
    view: {
      control: 'select',
      options: ['month', 'week', 'day', 'year', 'gantt'],
    },
    mode: {
      control: 'select',
      options: ['single', 'range', 'multiple', 'none'],
    },
    dark: { control: 'boolean' },
    showWeekNumbers: { control: 'boolean' },
    showCommandBar: { control: 'boolean' },
    showBusynessHeatmap: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof DjCalendar>;

export const MonthView: Story = {
  args: {
    initialDate: '2026-12-09',
    view: 'month',
    mode: 'single',
    showWeekNumbers: true,
    showBusynessHeatmap: true,
    showCommandBar: true,
    events: SAMPLE_EVENTS,
  },
};

export const WeekScheduleWithTimezones: Story = {
  args: {
    initialDate: '2026-12-09',
    view: 'week',
    startHour: 8,
    endHour: 19,
    secondaryTimezones: ['UTC', 'Asia/Tokyo'],
    events: SAMPLE_EVENTS,
  },
};

export const DaySchedule: Story = {
  args: {
    initialDate: '2026-12-09',
    view: 'day',
    startHour: 8,
    endHour: 19,
    secondaryTimezones: ['America/New_York'],
    events: SAMPLE_EVENTS,
  },
};

export const RangePickerDark: Story = {
  args: {
    initialDate: '2026-12-09',
    view: 'month',
    mode: 'range',
    dark: true,
    weekStartsOn: 1,
    events: SAMPLE_EVENTS,
  },
};

export const YearOverview: Story = {
  args: {
    initialDate: '2026-12-09',
    view: 'year',
    events: SAMPLE_EVENTS,
  },
};

export const ManyEventsOnSingleDay: Story = {
  args: {
    initialDate: '2026-12-09',
    view: 'month',
    showBusynessHeatmap: true,
    events: Array.from({ length: 12 }, (_, i) => {
      const hour = i < 6 ? 9 : 11 + (i - 6);
      return {
        id: `many-${i + 1}`,
        title: `Session #${i + 1}`,
        start: `2026-12-09T${String(hour).padStart(2, '0')}:00:00`,
        end: `2026-12-09T${String(hour).padStart(2, '0')}:45:00`,
        color: i % 2 === 0 ? '#2563eb' : '#7c3aed',
      };
    }),
  },
};

export const GanttChartView: Story = {
  args: {
    initialDate: '2026-12-07',
    view: 'gantt',
    ganttDays: 14,
    showCommandBar: true,
    events: [
      {
        id: 'g1',
        title: 'API Architecture',
        group: 'Backend Team',
        start: '2026-12-06',
        end: '2026-12-10',
        allDay: true,
        progress: 100,
        color: '#2563eb',
      },
      {
        id: 'g2',
        title: 'Auth & Billing',
        group: 'Backend Team',
        start: '2026-12-11',
        end: '2026-12-16',
        allDay: true,
        progress: 45,
        color: '#3b82f6',
      },
      {
        id: 'g3',
        title: 'Design System',
        group: 'Design',
        start: '2026-12-07',
        end: '2026-12-12',
        allDay: true,
        progress: 80,
        color: '#9333ea',
      },
      {
        id: 'g4',
        title: 'Calendar UI & Gantt',
        group: 'Frontend',
        start: '2026-12-09',
        end: '2026-12-15',
        allDay: true,
        progress: 65,
        color: '#059669',
      },
      {
        id: 'g5',
        title: 'E2E & Load Testing',
        group: 'QA',
        start: '2026-12-14',
        end: '2026-12-18',
        allDay: true,
        progress: 15,
        color: '#d97706',
      },
    ],
  },
};

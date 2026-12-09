# dj-calendar

Zero-dependency, framework-agnostic TypeScript calendar & event scheduling library for **React**, **Next.js**, **Angular**, **Vue**, **Svelte**, **Web Components**, and **Vanilla JS**.

## Features

- **All-in-One Calendar & Scheduler**: Month, Week (time-grid), Day (time-grid), and Year views.
- **Flexible Selection Modes**: `single`, `range`, `multiple`, and `none` (event-only).
- **Event Scheduling**: All-day events, multi-day events, timed events with automatic overlapping-column layout, and CRUD methods (`addEvent`, `updateEvent`, `removeEvent`, `setEvents`).
- **Framework Adapters**:
  - `dj-calendar` — Pure TypeScript headless core (`CalendarEngine`, `createCalendar`) + date utilities.
  - `dj-calendar/react` — `<DjCalendar />` component and `useCalendar()` hook (React 18/19 & Next.js App Router ready).
  - `dj-calendar/angular` — AOT-safe `DjCalendarController` and `<dj-calendar>` Web Component integration.
  - `dj-calendar/wc` — `<dj-calendar>` Custom Element (Shadow DOM) + `mountCalendar()` for Vue, Svelte, and Vanilla JS.
- **Zero Runtime Dependencies**: Uses native `Intl.DateTimeFormat` for localization (`locale`, `weekStartsOn`).
- **Accessible**: ARIA `grid`/`gridcell` roles and full keyboard navigation (`Arrow` keys, `Home`, `End`, `PageUp`, `PageDown`, `Enter`, `Space`).
- **Themeable**: Optional CSS (`dj-calendar/styles.css`) with CSS custom properties and built-in dark mode.

### Unique Built-In Features (Zero Extra Dependencies)

- **Natural Language Command Bar (`showCommandBar` / `runCommand`)**: Jump to `"next friday"`, `"in 2 weeks"`, select `"range dec 10 to dec 15"`, switch `"view week"`, or quick-add `"add Design Sync tomorrow 10:30am for 45m"`.
- **Conflict Detection & Free-Slot Finder**: `detectConflicts()` finds overlapping meetings and marks conflicted days with a visual indicator; `findFreeSlots(date, 30)` returns open booking windows.
- **Busyness Heatmap (`showBusynessHeatmap`)**: Color-codes days by schedule load (`low`, `medium`, `high`).
- **Built-in Recurring Events (`recurrence`)**: Expand `daily`, `weekly` (`byWeekday`), `monthly`, and `yearly` rules without needing `rrule`.
- **RFC 5545 `.ics` Import & Export**: `exportICS()` and `importICS()` for Google Calendar, Apple Calendar, and Outlook interoperability.
- **Multi-Timezone Gutter (`secondaryTimezones`)**: Display secondary timezones (e.g. `['UTC', 'Asia/Tokyo']`) alongside local hours in Week and Day views.

---

## Installation

```bash
npm install dj-calendar
```

Import the default stylesheet (optional if building a custom headless UI):

```ts
import 'dj-calendar/styles.css';
```

---

## Quick Start

### React

```tsx
import { useState } from 'react';
import { DjCalendar } from 'dj-calendar/react';
import 'dj-calendar/styles.css';

export function App() {
  const [selected, setSelected] = useState<Date | null>(new Date());

  return (
    <DjCalendar
      view="month"
      mode="single"
      selected={selected}
      onChange={(val) => setSelected(val as Date)}
      events={[
        {
          id: '1',
          title: 'Team Standup',
          start: '2026-12-08T09:30:00',
          end: '2026-12-08T10:15:00',
          color: '#2563eb',
        },
        {
          id: '2',
          title: 'Product Launch',
          start: '2026-12-15',
          allDay: true,
          color: '#16a34a',
        },
      ]}
      onEventClick={(event) => alert(`Clicked: ${event.title}`)}
    />
  );
}
```

#### Headless React Hook (`useCalendar`)

```tsx
import { useCalendar } from 'dj-calendar/react';

export function CustomCalendar() {
  const { snapshot, next, prev, today, selectDate } = useCalendar({
    mode: 'range',
    weekStartsOn: 1,
  });

  return (
    <div>
      <header>
        <button onClick={prev}>Prev</button>
        <span>{snapshot.headerTitle}</span>
        <button onClick={next}>Next</button>
        <button onClick={today}>Today</button>
      </header>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
        {snapshot.monthGrid.flatMap((week) =>
          week.days.map((day) => (
            <button
              key={day.iso}
              disabled={day.isDisabled}
              onClick={() => selectDate(day.date)}
              style={{
                fontWeight: day.isToday ? 'bold' : 'normal',
                background: day.isSelected ? '#2563eb' : day.isInRange ? '#dbeafe' : 'transparent',
                color: day.isSelected ? '#fff' : 'inherit',
              }}
            >
              {day.day}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
```

---

### Next.js (App Router)

`dj-calendar/react` includes the `"use client"` directive and uses `useSyncExternalStore` with a server snapshot, making it SSR-safe out of the box.

```tsx
// app/calendar/page.tsx
import { DjCalendar } from 'dj-calendar/react';
import 'dj-calendar/styles.css';

export default function CalendarPage() {
  return (
    <main style={{ maxWidth: 900, margin: '2rem auto' }}>
      <DjCalendar mode="range" showWeekNumbers />
    </main>
  );
}
```

---

### Angular

You can use either `DjCalendarController` (recommended for full TypeScript control) or the `<dj-calendar>` Web Component with `CUSTOM_ELEMENTS_SCHEMA`.

#### Option 1: `DjCalendarController`

```ts
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { DjCalendarController } from 'dj-calendar/angular';
// Also import 'dj-calendar/styles.css' in your global styles.css or angular.json

@Component({
  selector: 'app-calendar',
  standalone: true,
  template: `<div #calendarHost></div>`,
})
export class CalendarComponent implements AfterViewInit, OnDestroy {
  @ViewChild('calendarHost', { static: true })
  host!: ElementRef<HTMLElement>;

  private calendar = new DjCalendarController();

  ngAfterViewInit(): void {
    this.calendar.mount(this.host.nativeElement, {
      view: 'month',
      mode: 'single',
      events: [
        { id: '1', title: 'Sprint Review', start: '2026-12-10T14:00:00' },
      ],
      onChange: (value) => console.log('Selected:', value),
    });
  }

  ngOnDestroy(): void {
    this.calendar.destroy();
  }
}
```

#### Option 2: `<dj-calendar>` Web Component

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import 'dj-calendar/wc';

@Component({
  selector: 'app-wc-calendar',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <dj-calendar
      view="month"
      mode="range"
      (dj-change)="onDateChange($event)"
    ></dj-calendar>
  `,
})
export class WcCalendarComponent {
  onDateChange(event: Event) {
    console.log((event as CustomEvent).detail);
  }
}
```

---

### Web Component / Vue / Svelte / Vanilla JS

#### Custom Element (`<dj-calendar>`)

```html
<script type="module">
  import 'dj-calendar/wc';

  const cal = document.querySelector('dj-calendar');
  cal.events = [
    { id: '1', title: 'Conference', start: '2026-12-18', allDay: true },
  ];
  cal.addEventListener('dj-change', (e) => {
    console.log('Selected:', e.detail);
  });
</script>

<dj-calendar view="month" mode="single" week-starts-on="1"></dj-calendar>
```

#### Imperative DOM Mount (`mountCalendar`)

```ts
import { mountCalendar } from 'dj-calendar/wc';
import 'dj-calendar/styles.css';

const cal = mountCalendar(document.getElementById('app')!, {
  view: 'week',
  startHour: 8,
  endHour: 19,
  events: [
    {
      id: '1',
      title: 'Workshop',
      start: '2026-12-08T10:00:00',
      end: '2026-12-08T12:00:00',
    },
  ],
});
```

---

## Documentation

Detailed guides are available in the [`docs/`](./docs) directory:

- [React & Next.js Guide](./docs/react-and-nextjs.md)
- [Angular Guide](./docs/angular.md)
- [Web Component, Vue, Svelte & Vanilla JS Guide](./docs/web-component-and-vanilla.md)
- [Headless Core API Reference](./docs/headless-api.md)
- [Theming & CSS Custom Properties](./docs/theming.md)

---

## API Overview

### `CalendarOptions`

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `view` | `'month' \| 'week' \| 'day' \| 'year'` | `'month'` | Active calendar view |
| `mode` | `'single' \| 'range' \| 'multiple' \| 'none'` | `'single'` | Date selection mode |
| `selected` | `Date \| Date[] \| DateRange \| null` | `null` | Selected date(s) |
| `initialDate` | `Date \| string` | `new Date()` | Initial focused/visible date |
| `minDate` | `Date \| string` | `undefined` | Minimum selectable date |
| `maxDate` | `Date \| string` | `undefined` | Maximum selectable date |
| `disabledDates` | `(Date \| string)[] \| ((date: Date) => boolean)` | `undefined` | Disabled dates or predicate |
| `weekStartsOn` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6` | `0` | First day of week (`0` = Sunday, `1` = Monday) |
| `locale` | `string` | `'en-US'` | BCP 47 locale for month/weekday/time formatting |
| `events` | `CalendarEvent[]` | `[]` | Array of calendar events |
| `showWeekNumbers` | `boolean` | `false` | Show ISO week numbers in month view |
| `startHour` | `number` | `0` | First hour in week/day schedule views |
| `endHour` | `number` | `24` | Last hour in week/day schedule views |
| `secondaryTimezones` | `string[]` | `[]` | IANA timezones shown in week/day hour gutter |
| `showCommandBar` | `boolean` | `false` | Show natural-language quick command bar |
| `showBusynessHeatmap` | `boolean` | `false` | Color-code month days by schedule busyness |
| `onChange` | `(value) => void` | `undefined` | Fired when selection changes |
| `onViewChange` | `(view) => void` | `undefined` | Fired when view changes |
| `onDateClick` | `(date, events) => void` | `undefined` | Fired when a date cell is clicked |
| `onEventClick` | `(event) => void` | `undefined` | Fired when an event is clicked |
| `onNavigate` | `(activeDate) => void` | `undefined` | Fired when navigating prev/next/today |

---

## Publishing to npm

```bash
npm login
npm run prepublishOnly
npm publish --access public
```

## License

MIT

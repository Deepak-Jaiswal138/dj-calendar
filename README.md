# dj-calendar

[![npm version](https://img.shields.io/npm/v/dj-calendar.svg)](https://www.npmjs.com/package/dj-calendar)
[![license](https://img.shields.io/npm/l/dj-calendar.svg)](https://github.com/Deepak-Jaiswal138/dj-calendar/blob/main/LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](https://www.npmjs.com/package/dj-calendar)

A **zero-runtime-dependency**, framework-agnostic TypeScript calendar, scheduler, and **Gantt timeline** library for **React**, **Next.js**, **Angular**, **Vue**, **Svelte**, **Web Components**, and **Vanilla JS**.

---

## Why `dj-calendar`?

Most JavaScript calendar libraries only render a grid and require external plugins for recurrence, `.ics` export, timezones, or scheduling logic. `dj-calendar` ships all of these built in with **zero runtime dependencies**:

| Feature | `dj-calendar` | Typical Calendar Libraries |
| --- | :---: | :---: |
| **Month, Week, Day & Year Views** | ✅ Built-in | ✅ |
| **Gantt Chart Timeline View (`view="gantt"`)** | ✅ Built-in | ❌ Paid / Separate |
| **Single, Range & Multi-Date Selection** | ✅ Built-in | ⚠️ Often separate |
| **Natural Language Command Bar (`"next friday"`, `"add Sync tomorrow 10am"`)** | ✅ Built-in | ❌ |
| **Conflict Detection & Open Free-Slot Finder** | ✅ Built-in | ❌ |
| **Busyness Heatmap & Smart Day Inspector** | ✅ Built-in | ❌ |
| **Recurring Events (`daily`, `weekly`, `monthly`, `yearly`)** | ✅ Built-in | ❌ Needs `rrule` |
| **RFC 5545 `.ics` Import & Export** | ✅ Built-in | ❌ Needs `ical.js` |
| **Multi-Timezone Gutter (`['UTC', 'Asia/Tokyo']`)** | ✅ Built-in | ⚠️ Plugin |
| **10+ Events Overflow (`+N more` Dialog & Concurrent Clustering)** | ✅ Built-in | ⚠️ Partial |
| **React, Next.js (SSR), Angular, Vue, Svelte & Web Component** | ✅ Single Package | ❌ Separate wrappers |

---

## Installation

```bash
npm install dj-calendar
```

### Package Subpath Exports

| Import Path | Purpose |
| --- | --- |
| `dj-calendar` | Headless `CalendarEngine`, `createCalendar()`, date utilities, NLP parser, `.ics` helpers, and TypeScript types |
| `dj-calendar/react` | `<DjCalendar />` component and `useCalendar()` hook (React 18/19 & Next.js `"use client"` ready) |
| `dj-calendar/angular` | AOT-safe `DjCalendarController` and `<dj-calendar>` Web Component export |
| `dj-calendar/wc` | `<dj-calendar>` Shadow DOM Custom Element + `mountCalendar()` for Vue, Svelte, and Vanilla JS |
| `dj-calendar/styles.css` | Optional default CSS theme with CSS custom properties and dark mode |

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
      showCommandBar
      showBusynessHeatmap
      showWeekNumbers
      events={[
        {
          id: '1',
          title: 'Daily Standup',
          start: '2026-12-08T09:30:00',
          end: '2026-12-08T10:00:00',
          color: '#2563eb',
          recurrence: { freq: 'weekly', byWeekday: [1, 2, 3, 4, 5], count: 10 },
        },
        {
          id: '2',
          title: 'Product Launch',
          start: '2026-12-15',
          allDay: true,
          color: '#16a34a',
        },
      ]}
      onEventClick={(event) => console.log('Clicked:', event)}
    />
  );
}
```

#### Headless React Hook (`useCalendar`)

```tsx
import { useCalendar } from 'dj-calendar/react';

export function CustomCalendar() {
  const { snapshot, next, prev, today, selectDate, findFreeSlots } = useCalendar({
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

### Next.js (App Router & Pages Router)

`dj-calendar/react` ships with `"use client";` at the top of the bundle and uses `useSyncExternalStore` with a server snapshot, making it SSR-safe out of the box.

```tsx
// app/calendar/page.tsx
import { DjCalendar } from 'dj-calendar/react';
import 'dj-calendar/styles.css';

export default function CalendarPage() {
  return (
    <main style={{ maxWidth: 960, margin: '2rem auto' }}>
      <DjCalendar
        mode="range"
        showWeekNumbers
        showCommandBar
        showBusynessHeatmap
      />
    </main>
  );
}
```

> Pure date utilities and types from `dj-calendar` can be imported directly inside Next.js Server Components.

---

### Angular

`dj-calendar/angular` is AOT-safe and works with Angular 16–19+ standalone components without needing `ng-packagr`.

#### Option 1: `DjCalendarController` (Recommended)

Import `dj-calendar/styles.css` in your global `styles.css` (or `angular.json`), then mount `DjCalendarController`:

```ts
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { DjCalendarController } from 'dj-calendar/angular';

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
      showCommandBar: true,
      showBusynessHeatmap: true,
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

### Web Component, Vue, Svelte & Vanilla JS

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
  secondaryTimezones: ['UTC', 'Asia/Tokyo'],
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

## Feature Deep-Dive

### 1. Gantt Chart Calendar View (`view="gantt"`)

Group tasks into resource lanes (`group`) with completion percentages (`progress: 0–100`) across a configurable `ganttDays` timeline (default `14` days):

```tsx
<DjCalendar
  view="gantt"
  ganttDays={14}
  events={[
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
      title: 'Calendar UI',
      group: 'Frontend',
      start: '2026-12-09',
      end: '2026-12-15',
      allDay: true,
      progress: 65,
      color: '#059669',
    },
  ]}
/>
```

### 2. Natural Language Command Bar (`showCommandBar` / `runCommand`)

Enable `showCommandBar` in the UI or call `engine.runCommand(text)` programmatically:

| Command Example | Action |
| --- | --- |
| `"today"`, `"tomorrow"`, `"next friday"`, `"in 2 weeks"` | Jumps to and selects that date |
| `"dec 25"`, `"2026-12-31"` | Jumps to a specific date |
| `"range dec 10 to dec 15"` | Selects a date range |
| `"view week"`, `"view gantt"`, `"view year"` | Switches the active calendar view |
| `"add Design Sync tomorrow 10:30am for 45m"` | Creates and adds a new event |

### 3. Conflict Detection, Free-Slot Finder & Busyness Heatmap

- **`detectConflicts(date?)`**: Returns overlapping event pairs with `overlapStart`, `overlapEnd`, and `overlapMinutes`. Conflicted days display a `⚠` badge in Month view and red outlines in Week/Day views.
- **`findFreeSlots(date, durationMinutes, { workStartHour, workEndHour })`**: Finds open booking windows. In Week/Day views and the Smart Day Inspector, open slots appear as clickable green chips/blocks for 1-click booking.
- **`showBusynessHeatmap`**: Adds green/amber/red load bars to Month cells based on daily schedule density.

### 4. Recurring Events (`recurrence`)

```ts
{
  id: 'standup',
  title: 'Daily Standup',
  start: '2026-12-07T09:30:00',
  end: '2026-12-07T10:00:00',
  recurrence: {
    freq: 'weekly', // 'daily' | 'weekly' | 'monthly' | 'yearly'
    interval: 1,
    byWeekday: [1, 2, 3, 4, 5],
    count: 20, // or until: '2027-01-31'
  },
}
```

### 5. RFC 5545 `.ics` Import & Export

```ts
const icsString = engine.exportICS('My Team Calendar');
const importedEvents = engine.importICS(icsString, /* replace */ false);
```

### 6. Multi-Timezone Gutter (`secondaryTimezones`)

Pass any IANA timezone identifiers to display them alongside local hours in Week and Day views:

```tsx
<DjCalendar view="week" secondaryTimezones={['UTC', 'Asia/Tokyo']} />
```

### 7. Handling 10+ Events on a Single Date

- **Month View**: Displays `maxEventsPerDay` (default `3`) pills plus an interactive **`+N more`** button that opens a scrollable Day Events Dialog.
- **Week & Day Views**: Caps parallel columns (`3` in Week, `4` in Day) and groups extra concurrent events into a clickable **`+N more`** block.
- **Smart Day Inspector**: Displays a scrollable `Events (N)` list for the active date, and every event shows a full hover tooltip (`title`) with its complete title, time range, location, and description.

---

## API Reference

### `CalendarOptions`

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `view` | `'month' \| 'week' \| 'day' \| 'year' \| 'gantt'` | `'month'` | Active calendar view |
| `mode` | `'single' \| 'range' \| 'multiple' \| 'none'` | `'single'` | Date selection mode |
| `selected` | `Date \| Date[] \| DateRange \| null` | `null` | Selected date(s) |
| `initialDate` | `Date \| string` | `new Date()` | Initial focused/visible date |
| `minDate` | `Date \| string` | `undefined` | Minimum selectable date |
| `maxDate` | `Date \| string` | `undefined` | Maximum selectable date |
| `disabledDates` | `(Date \| string)[] \| ((date: Date) => boolean)` | `undefined` | Disabled dates or predicate |
| `weekStartsOn` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6` | `0` | First day of week (`0` = Sun, `1` = Mon) |
| `locale` | `string` | `'en-US'` | BCP 47 locale for formatting |
| `events` | `CalendarEvent[]` | `[]` | Array of calendar/Gantt events |
| `showWeekNumbers` | `boolean` | `false` | Show ISO week numbers in month view |
| `startHour` | `number` | `0` | First hour in week/day schedule views |
| `endHour` | `number` | `24` | Last hour in week/day schedule views |
| `ganttDays` | `number` | `14` | Number of days in Gantt view (`7`–`60`) |
| `secondaryTimezones` | `string[]` | `[]` | IANA timezones shown in week/day hour gutter |
| `showCommandBar` | `boolean` | `false` | Show natural-language quick command bar |
| `showBusynessHeatmap` | `boolean` | `false` | Color-code month days by schedule load |
| `onChange` | `(value) => void` | `undefined` | Fired when selection changes |
| `onViewChange` | `(view) => void` | `undefined` | Fired when view changes |
| `onDateClick` | `(date, events) => void` | `undefined` | Fired when a date cell is clicked |
| `onEventClick` | `(event) => void` | `undefined` | Fired when an event is clicked |
| `onNavigate` | `(activeDate) => void` | `undefined` | Fired when navigating prev/next/today |

### Additional UI Props (`<DjCalendar />` & `RenderOptions`)

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `dark` | `boolean` | `false` | Enable built-in dark theme |
| `showViewSwitcher` | `boolean` | `true` | Show Month/Week/Day/Year/Gantt tabs |
| `showInspector` | `boolean` | `true` | Show Smart Day Inspector below grid |
| `showFreeSlots` | `boolean` | `true` | Show clickable open slots in Week/Day views |
| `showExportICS` | `boolean` | `true` | Show `↓ .ics` export button in header |
| `maxEventsPerDay` | `number` | `3` | Max pills before `+N more` overflow |

---

## Documentation

- [React & Next.js Guide](./docs/react-and-nextjs.md)
- [Angular Guide](./docs/angular.md)
- [Web Component, Vue, Svelte & Vanilla JS Guide](./docs/web-component-and-vanilla.md)
- [Headless Core API Reference](./docs/headless-api.md)
- [Theming & CSS Custom Properties](./docs/theming.md)

---

## Development & Storybook

```bash
npm install
npm test            # Run Vitest unit & integration tests
npm run typecheck   # Run TypeScript typechecking
npm run build       # Build ESM, CJS, .d.ts, and styles.css
npm run storybook   # Launch interactive Storybook at http://localhost:6006
```

## License

MIT

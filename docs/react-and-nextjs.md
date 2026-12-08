# React & Next.js Guide

## Installation

```bash
npm install dj-calendar
```

Import the default theme once in your root layout or app entry:

```ts
import 'dj-calendar/styles.css';
```

---

## Using `<DjCalendar />` in React

```tsx
import { useState } from 'react';
import { DjCalendar } from 'dj-calendar/react';
import type { DateRange } from 'dj-calendar';
import 'dj-calendar/styles.css';

export function BookingCalendar() {
  const [range, setRange] = useState<DateRange>({ start: null, end: null });

  return (
    <DjCalendar
      view="month"
      mode="range"
      selected={range}
      onChange={(val) => setRange(val as DateRange)}
      minDate={new Date()}
      weekStartsOn={1}
      showWeekNumbers
    />
  );
}
```

### Custom Day & Event Rendering

```tsx
<DjCalendar
  events={events}
  renderDay={(day) => (
    <div>
      <span>{day.day}</span>
      {day.events.length > 0 && <span> • {day.events.length}</span>}
    </div>
  )}
  renderEvent={(ev) => (
    <span style={{ fontWeight: 600 }}>★ {ev.title}</span>
  )}
/>
```

---

## Using `useCalendar()` Hook (Headless)

`useCalendar` uses `useSyncExternalStore`, so it is concurrent-safe in React 18/19 and SSR-safe in Next.js.

```tsx
import { useCalendar } from 'dj-calendar/react';

export function MiniDatePicker() {
  const { snapshot, prev, next, selectDate } = useCalendar({
    mode: 'single',
  });

  return (
    <div>
      <div>
        <button onClick={prev}>‹</button>
        <strong>{snapshot.headerTitle}</strong>
        <button onClick={next}>›</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
        {snapshot.monthGrid.flatMap((week) =>
          week.days.map((day) => (
            <button key={day.iso} onClick={() => selectDate(day.date)}>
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

## Next.js (App Router & Pages Router)

`dj-calendar/react` ships with `"use client";` at the top of the bundle, so you can import `<DjCalendar />` directly in App Router Server Components or Client Components.

- **Server Components**: You can import pure date utilities and types from `dj-calendar` (the root entry) without pulling in React hooks or DOM code.
- **Client Components**: Import `DjCalendar` and `useCalendar` from `dj-calendar/react`.

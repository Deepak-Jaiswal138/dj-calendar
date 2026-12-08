# Web Component, Vue, Svelte & Vanilla JS Guide

## `<dj-calendar>` Web Component

Importing `dj-calendar/wc` automatically registers the `<dj-calendar>` custom element in browser environments (and is safe to import in SSR).

```html
<dj-calendar
  view="month"
  mode="single"
  locale="en-US"
  week-starts-on="1"
  show-week-numbers
></dj-calendar>

<script type="module">
  import 'dj-calendar/wc';

  const cal = document.querySelector('dj-calendar');
  cal.events = [
    { id: '1', title: 'Demo Day', start: '2026-12-14T15:00:00' },
  ];

  cal.addEventListener('dj-change', (e) => console.log('Selected:', e.detail));
  cal.addEventListener('dj-event-click', (e) => console.log('Event:', e.detail));
</script>
```

### Attributes & Properties

| Attribute | Property | Description |
| --- | --- | --- |
| `view` | — | `'month' \| 'week' \| 'day' \| 'year'` |
| `mode` | — | `'single' \| 'range' \| 'multiple' \| 'none'` |
| `locale` | — | BCP 47 locale string (e.g. `'en-US'`, `'fr-FR'`) |
| `week-starts-on` | — | `0` (Sun) through `6` (Sat) |
| `min-date` | — | ISO date string (e.g. `'2026-01-01'`) |
| `max-date` | — | ISO date string |
| `initial-date` | — | Initial visible date |
| `show-week-numbers` | — | Boolean attribute |
| `show-view-switcher` | — | Set to `'false'` to hide view tabs |
| `theme="dark"` | — | Enable dark theme inside Shadow DOM |
| — | `.events` | `CalendarEvent[]` |
| — | `.selected` | `SelectionValue` |
| — | `.options` | `Partial<CalendarOptions>` |

### Custom Events

- `dj-change` — `detail`: `SelectionValue`
- `dj-view-change` — `detail`: `CalendarView`
- `dj-date-click` — `detail`: `{ date: Date, events: NormalizedEvent[] }`
- `dj-event-click` — `detail`: `NormalizedEvent`
- `dj-navigate` — `detail`: `Date`

---

## Vue 3 Example

```vue
<script setup lang="ts">
import { ref } from 'vue';
import 'dj-calendar/wc';

const events = ref([
  { id: '1', title: 'Release', start: '2026-12-20', allDay: true },
]);

function onDateChange(e: CustomEvent) {
  console.log('Selected:', e.detail);
}
</script>

<template>
  <dj-calendar view="month" mode="range" :events="events" @dj-change="onDateChange" />
</template>
```

---

## Svelte Example

```svelte
<script lang="ts">
  import 'dj-calendar/wc';
  const events = [{ id: '1', title: 'Meetup', start: '2026-12-12T18:00:00' }];
</script>

<dj-calendar
  view="month"
  {events}
  on:dj-change={(e) => console.log(e.detail)}
/>
```

---

## Imperative DOM (`mountCalendar`)

If you prefer Light DOM with `dj-calendar/styles.css`:

```ts
import { mountCalendar } from 'dj-calendar/wc';
import 'dj-calendar/styles.css';

const instance = mountCalendar(document.getElementById('calendar')!, {
  view: 'week',
  onChange: (val) => console.log(val),
});

// Later:
instance.update({ view: 'month' });
instance.destroy();
```

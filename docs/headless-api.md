# Headless Core API (`dj-calendar`)

The root entry `dj-calendar` has zero DOM dependencies and works in Node.js, Next.js Server Components, Deno, Bun, and any browser framework.

## `createCalendar(options?)` / `new CalendarEngine(options?)`

```ts
import { createCalendar } from 'dj-calendar';

const calendar = createCalendar({
  view: 'month',
  mode: 'single',
  weekStartsOn: 1,
  locale: 'en-US',
});

const unsubscribe = calendar.subscribe((snapshot) => {
  console.log(snapshot.headerTitle, snapshot.monthGrid);
});

calendar.next();
calendar.selectDate('2026-12-15');
unsubscribe();
```

### Methods

- **State**: `getSnapshot()`, `subscribe(listener)`, `updateOptions(partialOptions)`
- **Navigation**: `next()`, `prev()`, `today()`, `goToDate(date)`, `setView(view)`
- **Selection**: `selectDate(date)`, `clearSelection()`, `isSelected(date)`, `isInRange(date)`, `isDisabled(date)`
- **Events**: `setEvents(events)`, `addEvent(event)`, `updateEvent(id, patch)`, `removeEvent(id)`, `getEventsForDate(date)`, `getEventsForRange(start, end)`, `clickEvent(eventOrId)`
- **Smart Scheduling**: `detectConflicts(date?)`, `findFreeSlots(date, durationMinutes?, options?)`
- **Natural Language**: `runCommand(input)` (also standalone `parseNaturalDate`, `parseNaturalCommand`)
- **iCalendar (.ics)**: `exportICS(calendarName?)`, `importICS(icsText, replace?)`
- **Keyboard**: `handleKeyDown(key, focusedDate?)`
- **Grid & Schedule Builders**: `getMonthGrid()`, `getWeekDays()`, `getWeekSchedule()`, `getDaySchedule(date?)`, `getYearMonths()`, `getHeaderTitle()`

### Date Utilities

Also exported from `dj-calendar`:
`toDate`, `toISODate`, `startOfDay`, `endOfDay`, `startOfWeek`, `endOfWeek`, `addDays`, `addMonths`, `addYears`, `isSameDay`, `isSameMonth`, `isBeforeDay`, `isAfterDay`, `getISOWeekNumber`, `formatWeekdayNames`, `formatMonthName`, `formatHourLabel`, `formatTime`, `clampDate`.

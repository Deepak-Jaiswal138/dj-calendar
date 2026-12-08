import { CalendarEngine } from '../core/calendar';
import { formatTime } from '../core/date-utils';
import type { CalendarSnapshot, CalendarView, DayCell, DaySchedule } from '../core/types';

export interface RenderOptions {
  showViewSwitcher?: boolean;
  maxEventsPerDay?: number;
}

const VIEWS: Array<{ id: CalendarView; label: string }> = [
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' },
  { id: 'year', label: 'Year' },
];

export function renderCalendarDOM(
  root: HTMLElement,
  engine: CalendarEngine,
  snapshot: CalendarSnapshot,
  options: RenderOptions = {}
): void {
  const showViewSwitcher = options.showViewSwitcher ?? true;
  const maxEventsPerDay = options.maxEventsPerDay ?? 3;

  root.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.className = `dj-cal${snapshot.showWeekNumbers ? ' dj-cal-has-weeks' : ''}`;
  wrapper.setAttribute('role', 'region');
  wrapper.setAttribute('aria-label', 'Calendar');

  // Header
  const header = document.createElement('div');
  header.className = 'dj-cal-header';

  const nav = document.createElement('div');
  nav.className = 'dj-cal-nav';

  const prevBtn = createButton('‹', 'Previous', () => engine.prev());
  const todayBtn = createButton('Today', 'Go to today', () => engine.today());
  const nextBtn = createButton('›', 'Next', () => engine.next());

  nav.append(prevBtn, todayBtn, nextBtn);

  const title = document.createElement('h2');
  title.className = 'dj-cal-title';
  title.textContent = snapshot.headerTitle;

  header.append(nav, title);

  if (showViewSwitcher) {
    const views = document.createElement('div');
    views.className = 'dj-cal-views';
    views.setAttribute('role', 'tablist');
    views.setAttribute('aria-label', 'Calendar views');

    for (const v of VIEWS) {
      const btn = createButton(v.label, `${v.label} view`, () => engine.setView(v.id));
      if (snapshot.view === v.id) {
        btn.classList.add('dj-cal-btn-active');
        btn.setAttribute('aria-selected', 'true');
      } else {
        btn.setAttribute('aria-selected', 'false');
      }
      btn.setAttribute('role', 'tab');
      views.appendChild(btn);
    }
    header.appendChild(views);
  }

  wrapper.appendChild(header);

  // Body
  if (snapshot.view === 'month') {
    wrapper.appendChild(renderMonthView(engine, snapshot, maxEventsPerDay));
  } else if (snapshot.view === 'year') {
    wrapper.appendChild(renderYearView(engine, snapshot));
  } else if (snapshot.view === 'week') {
    wrapper.appendChild(renderScheduleView(engine, snapshot, snapshot.weekSchedule, 'week'));
  } else {
    wrapper.appendChild(renderScheduleView(engine, snapshot, [snapshot.daySchedule], 'day'));
  }

  root.appendChild(wrapper);
}

function renderMonthView(
  engine: CalendarEngine,
  snapshot: CalendarSnapshot,
  maxEventsPerDay: number
): HTMLElement {
  const container = document.createElement('div');
  container.setAttribute('role', 'grid');
  container.setAttribute('aria-label', snapshot.headerTitle);

  const weekdaysRow = document.createElement('div');
  weekdaysRow.className = 'dj-cal-weekdays';
  weekdaysRow.setAttribute('role', 'row');

  if (snapshot.showWeekNumbers) {
    const wkHead = document.createElement('div');
    wkHead.className = 'dj-cal-weekday';
    wkHead.textContent = 'Wk';
    wkHead.setAttribute('role', 'columnheader');
    weekdaysRow.appendChild(wkHead);
  }

  for (const label of snapshot.weekdayLabels) {
    const cell = document.createElement('div');
    cell.className = 'dj-cal-weekday';
    cell.textContent = label;
    cell.setAttribute('role', 'columnheader');
    weekdaysRow.appendChild(cell);
  }
  container.appendChild(weekdaysRow);

  const grid = document.createElement('div');
  grid.className = 'dj-cal-grid';

  for (const week of snapshot.monthGrid) {
    const row = document.createElement('div');
    row.className = 'dj-cal-week-row';
    row.setAttribute('role', 'row');

    if (snapshot.showWeekNumbers) {
      const wkNum = document.createElement('div');
      wkNum.className = 'dj-cal-week-num';
      wkNum.textContent = String(week.weekNumber);
      row.appendChild(wkNum);
    }

    for (const day of week.days) {
      row.appendChild(renderDayCell(engine, day, maxEventsPerDay));
    }
    grid.appendChild(row);
  }

  container.appendChild(grid);
  return container;
}

function renderDayCell(
  engine: CalendarEngine,
  day: DayCell,
  maxEventsPerDay: number
): HTMLElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dj-cal-day';
  btn.setAttribute('role', 'gridcell');
  btn.setAttribute('data-date', day.iso);
  btn.setAttribute('aria-label', day.date.toDateString());
  btn.setAttribute('aria-selected', day.isSelected ? 'true' : 'false');

  if (!day.isCurrentMonth) btn.classList.add('dj-cal-day-outside');
  if (day.isToday) btn.classList.add('dj-cal-day-today');
  if (day.isWeekend) btn.classList.add('dj-cal-day-weekend');
  if (day.isInRange) btn.classList.add('dj-cal-day-in-range');
  if (day.isRangeStart) btn.classList.add('dj-cal-day-range-start');
  if (day.isRangeEnd) btn.classList.add('dj-cal-day-range-end');
  if (day.isSelected) btn.classList.add('dj-cal-day-selected');
  if (day.isDisabled) {
    btn.classList.add('dj-cal-day-disabled');
    btn.disabled = true;
    btn.setAttribute('aria-disabled', 'true');
  }

  btn.addEventListener('click', () => engine.selectDate(day.date));
  btn.addEventListener('keydown', (e) => {
    const nextDate = engine.handleKeyDown(e.key, day.date);
    if (nextDate) {
      e.preventDefault();
    }
  });

  const num = document.createElement('span');
  num.className = 'dj-cal-day-num';
  num.textContent = String(day.day);
  btn.appendChild(num);

  if (day.events.length > 0) {
    const eventsBox = document.createElement('div');
    eventsBox.className = 'dj-cal-day-events';

    const visible = day.events.slice(0, maxEventsPerDay);
    for (const ev of visible) {
      const pill = document.createElement('div');
      pill.className = 'dj-cal-event-pill';
      pill.textContent = ev.title;
      if (ev.color) {
        pill.style.backgroundColor = ev.color;
      }
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        engine.clickEvent(ev);
      });
      eventsBox.appendChild(pill);
    }

    if (day.events.length > maxEventsPerDay) {
      const more = document.createElement('div');
      more.className = 'dj-cal-event-more';
      more.textContent = `+${day.events.length - maxEventsPerDay} more`;
      eventsBox.appendChild(more);
    }

    btn.appendChild(eventsBox);
  }

  return btn;
}

function renderYearView(engine: CalendarEngine, snapshot: CalendarSnapshot): HTMLElement {
  const grid = document.createElement('div');
  grid.className = 'dj-cal-year-grid';

  for (const item of snapshot.yearMonths) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dj-cal-month-btn';
    btn.textContent = item.name;
    if (item.isCurrentMonth) btn.classList.add('dj-cal-month-current');
    if (item.isSelected) btn.classList.add('dj-cal-month-selected');
    if (item.isDisabled) btn.disabled = true;

    btn.addEventListener('click', () => {
      engine.goToDate(new Date(item.year, item.month, 1));
      engine.setView('month');
    });
    grid.appendChild(btn);
  }

  return grid;
}

function renderScheduleView(
  engine: CalendarEngine,
  snapshot: CalendarSnapshot,
  schedules: DaySchedule[],
  mode: 'week' | 'day'
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'dj-cal-schedule';

  // Header row
  const header = document.createElement('div');
  header.className = `dj-cal-schedule-header dj-cal-schedule-header-${mode}`;

  const corner = document.createElement('div');
  corner.className = 'dj-cal-allday-label';
  header.appendChild(corner);

  for (const day of schedules) {
    const head = document.createElement('div');
    head.className = 'dj-cal-schedule-day-head';
    if (day.isToday) head.classList.add('dj-cal-day-today');
    head.textContent = new Intl.DateTimeFormat(snapshot.locale, {
      weekday: 'short',
      day: 'numeric',
    }).format(day.date);
    head.addEventListener('click', () => engine.selectDate(day.date));
    header.appendChild(head);
  }
  container.appendChild(header);

  // All-day row (if any all-day events exist)
  const hasAllDay = schedules.some((s) => s.allDayEvents.length > 0);
  if (hasAllDay) {
    const allDayRow = document.createElement('div');
    allDayRow.className = `dj-cal-allday-row dj-cal-schedule-header-${mode}`;

    const label = document.createElement('div');
    label.className = 'dj-cal-allday-label';
    label.textContent = 'All day';
    allDayRow.appendChild(label);

    for (const day of schedules) {
      const cell = document.createElement('div');
      cell.className = 'dj-cal-allday-cell';
      for (const ev of day.allDayEvents) {
        const pill = document.createElement('div');
        pill.className = 'dj-cal-event-pill';
        pill.textContent = ev.title;
        if (ev.color) pill.style.backgroundColor = ev.color;
        pill.addEventListener('click', () => engine.clickEvent(ev));
        cell.appendChild(pill);
      }
      allDayRow.appendChild(cell);
    }
    container.appendChild(allDayRow);
  }

  // Time body
  const body = document.createElement('div');
  body.className = `dj-cal-time-body dj-cal-time-body-${mode}`;

  const gutter = document.createElement('div');
  gutter.className = 'dj-cal-time-gutter';
  const refHours = schedules[0]?.hours ?? [];
  for (const slot of refHours) {
    const lbl = document.createElement('div');
    lbl.className = 'dj-cal-time-label';
    lbl.textContent = slot.label;
    gutter.appendChild(lbl);
  }
  body.appendChild(gutter);

  for (const day of schedules) {
    const col = document.createElement('div');
    col.className = 'dj-cal-time-col';

    for (const _slot of day.hours) {
      const slotEl = document.createElement('div');
      slotEl.className = 'dj-cal-hour-slot';
      col.appendChild(slotEl);
    }

    for (const item of day.timedEvents) {
      const evEl = document.createElement('div');
      evEl.className = 'dj-cal-timed-event';
      evEl.style.top = `${item.topPercent}%`;
      evEl.style.height = `${Math.max(item.heightPercent, 3)}%`;
      const widthPct = 100 / item.totalColumns;
      evEl.style.left = `calc(${item.column * widthPct}% + 2px)`;
      evEl.style.width = `calc(${widthPct}% - 4px)`;
      if (item.event.color) {
        evEl.style.backgroundColor = item.event.color;
      }

      const evTitle = document.createElement('div');
      evTitle.className = 'dj-cal-timed-event-title';
      evTitle.textContent = item.event.title;

      const evTime = document.createElement('div');
      evTime.className = 'dj-cal-timed-event-time';
      evTime.textContent = `${formatTime(item.event.start, snapshot.locale)} – ${formatTime(item.event.end, snapshot.locale)}`;

      evEl.append(evTitle, evTime);
      evEl.addEventListener('click', (e) => {
        e.stopPropagation();
        engine.clickEvent(item.event);
      });
      col.appendChild(evEl);
    }

    body.appendChild(col);
  }

  container.appendChild(body);
  return container;
}

function createButton(text: string, ariaLabel: string, onClick: () => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dj-cal-btn';
  btn.textContent = text;
  btn.setAttribute('aria-label', ariaLabel);
  btn.addEventListener('click', onClick);
  return btn;
}

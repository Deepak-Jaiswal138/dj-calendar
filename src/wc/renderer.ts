import { CalendarEngine } from '../core/calendar';
import { formatTime } from '../core/date-utils';
import type {
  CalendarSnapshot,
  CalendarView,
  DayCell,
  DaySchedule,
  NormalizedEvent,
} from '../core/types';

function formatEventTooltip(ev: NormalizedEvent, locale: string): string {
  const timePart = ev.allDay
    ? 'All day'
    : `${formatTime(ev.start, locale)} – ${formatTime(ev.end, locale)}`;
  const parts = [`${ev.title} (${timePart})`];
  if (ev.location) parts.push(`Location: ${ev.location}`);
  if (ev.description) parts.push(ev.description);
  return parts.join('\n');
}

export interface RenderOptions {
  showViewSwitcher?: boolean;
  showInspector?: boolean;
  showFreeSlots?: boolean;
  showExportICS?: boolean;
  maxEventsPerDay?: number;
}

const VIEWS: Array<{ id: CalendarView; label: string }> = [
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' },
  { id: 'year', label: 'Year' },
  { id: 'gantt', label: 'Gantt' },
];

export function renderCalendarDOM(
  root: HTMLElement,
  engine: CalendarEngine,
  snapshot: CalendarSnapshot,
  options: RenderOptions = {}
): void {
  const showViewSwitcher = options.showViewSwitcher ?? true;
  const showInspector = options.showInspector ?? true;
  const showFreeSlots = options.showFreeSlots ?? true;
  const showExportICS = options.showExportICS ?? true;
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

  const actions = document.createElement('div');
  actions.className = 'dj-cal-header-actions';

  if (showExportICS) {
    const icsBtn = createButton('↓ .ics', 'Export events as .ics', () => {
      const ics = engine.exportICS('dj-calendar');
      if (typeof window !== 'undefined' && typeof Blob !== 'undefined') {
        const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'dj-calendar.ics';
        a.click();
        URL.revokeObjectURL(url);
      }
    });
    icsBtn.classList.add('dj-cal-btn-subtle');
    actions.appendChild(icsBtn);
  }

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
    actions.appendChild(views);
  }

  if (actions.childElementCount > 0) {
    header.appendChild(actions);
  }

  wrapper.appendChild(header);

  if (snapshot.showCommandBar) {
    const form = document.createElement('form');
    form.className = 'dj-cal-cmd-bar';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'dj-cal-cmd-input';
    input.setAttribute('aria-label', 'Calendar natural language command');
    input.placeholder = 'Try "next friday", "add Sync tomorrow 10am for 30m", "view week"';
    const goBtn = createButton('Go', 'Run command', () => {});
    goBtn.type = 'submit';
    form.append(input, goBtn);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!input.value.trim()) return;
      engine.runCommand(input.value);
    });
    wrapper.appendChild(form);
  }

  // Body
  if (snapshot.view === 'month') {
    wrapper.appendChild(renderMonthView(engine, snapshot, maxEventsPerDay));
  } else if (snapshot.view === 'year') {
    wrapper.appendChild(renderYearView(engine, snapshot));
  } else if (snapshot.view === 'week') {
    wrapper.appendChild(
      renderScheduleView(engine, snapshot, snapshot.weekSchedule, 'week', showFreeSlots)
    );
  } else if (snapshot.view === 'gantt') {
    wrapper.appendChild(renderGanttView(engine, snapshot));
  } else {
    wrapper.appendChild(
      renderScheduleView(engine, snapshot, [snapshot.daySchedule], 'day', showFreeSlots)
    );
  }

  if (showInspector && snapshot.view !== 'year' && snapshot.view !== 'gantt') {
    wrapper.appendChild(renderInspector(engine, snapshot));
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
      row.appendChild(renderDayCell(engine, day, maxEventsPerDay, snapshot.showBusynessHeatmap));
    }
    grid.appendChild(row);
  }

  container.appendChild(grid);
  return container;
}

function renderDayCell(
  engine: CalendarEngine,
  day: DayCell,
  maxEventsPerDay: number,
  showBusynessHeatmap = false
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
  if (showBusynessHeatmap && day.busyness !== 'none') {
    btn.classList.add(`dj-cal-busy-${day.busyness}`);
  }
  if (day.isDisabled) {
    btn.classList.add('dj-cal-day-disabled');
    btn.disabled = true;
    btn.setAttribute('aria-disabled', 'true');
  }

  btn.addEventListener('click', () => {
    engine.goToDate(day.date);
    engine.selectDate(day.date);
  });
  btn.addEventListener('keydown', (e) => {
    const nextDate = engine.handleKeyDown(e.key, day.date);
    if (nextDate) {
      e.preventDefault();
    }
  });

  const topRow = document.createElement('div');
  topRow.className = 'dj-cal-day-top';

  const num = document.createElement('span');
  num.className = 'dj-cal-day-num';
  num.textContent = String(day.day);
  topRow.appendChild(num);

  if (day.hasConflict) {
    const badge = document.createElement('span');
    badge.className = 'dj-cal-conflict-badge';
    badge.textContent = '⚠';
    badge.title = 'Scheduling conflict';
    badge.setAttribute('aria-label', 'Scheduling conflict');
    topRow.appendChild(badge);
  }

  btn.appendChild(topRow);

  if (day.events.length > 0) {
    const eventsBox = document.createElement('div');
    eventsBox.className = 'dj-cal-day-events';

    const visible = day.events.slice(0, maxEventsPerDay);
    for (const ev of visible) {
      const pill = document.createElement('div');
      pill.className = 'dj-cal-event-pill';
      pill.textContent = `${ev.isRecurringInstance ? '↻ ' : ''}${ev.title}`;
      pill.title = formatEventTooltip(ev, engine.getSnapshot().locale);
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
      const more = document.createElement('span');
      more.className = 'dj-cal-event-more';
      more.setAttribute('role', 'button');
      more.tabIndex = 0;
      more.textContent = `+${day.events.length - maxEventsPerDay} more`;
      more.addEventListener('click', (e) => {
        e.stopPropagation();
        const hostCal = more.closest('.dj-cal') as HTMLElement | null;
        if (hostCal) {
          openDayEventsPopover(hostCal, engine, day);
        }
      });
      eventsBox.appendChild(more);
    }

    btn.appendChild(eventsBox);
  }

  if (showBusynessHeatmap && day.busyness !== 'none') {
    const bar = document.createElement('div');
    bar.className = `dj-cal-busy-bar dj-cal-busy-bar-${day.busyness}`;
    btn.appendChild(bar);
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
    if (item.isCurrentMonth) btn.classList.add('dj-cal-month-current');
    if (item.isSelected) btn.classList.add('dj-cal-month-selected');
    if (item.isDisabled) btn.disabled = true;

    const nameEl = document.createElement('div');
    nameEl.className = 'dj-cal-month-name';
    nameEl.textContent = item.name;

    const metaEl = document.createElement('div');
    metaEl.className = 'dj-cal-month-meta';
    const countSpan = document.createElement('span');
    countSpan.textContent = `${item.eventCount} event${item.eventCount === 1 ? '' : 's'}`;
    metaEl.appendChild(countSpan);
    if (item.conflictCount > 0) {
      const confSpan = document.createElement('span');
      confSpan.className = 'dj-cal-month-conflict';
      confSpan.textContent = `⚠ ${item.conflictCount}`;
      metaEl.appendChild(confSpan);
    }

    const track = document.createElement('div');
    track.className = 'dj-cal-month-bar-track';
    const fill = document.createElement('div');
    fill.className = 'dj-cal-month-bar-fill';
    fill.style.width = `${Math.min(100, item.eventCount * 12)}%`;
    track.appendChild(fill);

    btn.append(nameEl, metaEl, track);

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
  mode: 'week' | 'day',
  showFreeSlots = true
): HTMLElement {
  const hasTz = snapshot.secondaryTimezones.length > 0;
  const container = document.createElement('div');
  container.className = `dj-cal-schedule${hasTz ? ' dj-cal-has-tz' : ''}`;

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
        pill.title = formatEventTooltip(ev, snapshot.locale);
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
    const primary = document.createElement('span');
    primary.textContent = slot.label;
    lbl.appendChild(primary);
    if (slot.secondaryLabels) {
      for (const sec of slot.secondaryLabels) {
        const tzEl = document.createElement('span');
        tzEl.className = 'dj-cal-time-tz';
        tzEl.textContent = sec;
        lbl.appendChild(tzEl);
      }
    }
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

    if (showFreeSlots) {
      const totalMinutes = (snapshot.endHour - snapshot.startHour) * 60;
      const windowStartMin = snapshot.startHour * 60;
      const freeSlots = engine.findFreeSlots(day.date, 30, {
        workStartHour: Math.max(snapshot.startHour, 9),
        workEndHour: Math.min(snapshot.endHour, 17),
      });
      for (const slot of freeSlots) {
        const sMin = slot.start.getHours() * 60 + slot.start.getMinutes();
        const eMin = slot.end.getHours() * 60 + slot.end.getMinutes();
        const topPct = ((sMin - windowStartMin) / totalMinutes) * 100;
        const heightPct = ((eMin - sMin) / totalMinutes) * 100;

        const freeBtn = document.createElement('button');
        freeBtn.type = 'button';
        freeBtn.className = 'dj-cal-free-slot-block';
        freeBtn.style.top = `${topPct}%`;
        freeBtn.style.height = `${heightPct}%`;
        freeBtn.textContent = `+ Open (${slot.durationMinutes}m)`;
        freeBtn.addEventListener('click', () => {
          const slotEnd = new Date(
            Math.min(slot.end.getTime(), slot.start.getTime() + 30 * 60_000)
          );
          engine.addEvent({
            id: `slot-${Date.now()}`,
            title: 'Booked Slot',
            start: slot.start,
            end: slotEnd,
            color: '#10b981',
          });
        });
        col.appendChild(freeBtn);
      }
    }

    const maxCols = mode === 'week' ? 3 : 4;
    const visibleItems = day.timedEvents.filter(
      (item) => item.totalColumns <= maxCols || item.column < maxCols - 1
    );
    const overflowItems = day.timedEvents.filter(
      (item) => item.totalColumns > maxCols && item.column >= maxCols - 1
    );

    for (const item of visibleItems) {
      const durationMins = (item.event.end.getTime() - item.event.start.getTime()) / 60_000;
      const isShort = durationMins <= 45;
      const evEl = document.createElement('div');
      evEl.className = `dj-cal-timed-event${item.totalColumns > 1 ? ' dj-cal-timed-conflict' : ''}${isShort ? ' dj-cal-timed-short' : ''}`;
      evEl.title = formatEventTooltip(item.event, snapshot.locale);
      evEl.style.top = `${item.topPercent}%`;
      evEl.style.height = `${Math.max(item.heightPercent, 3.5)}%`;
      const effectiveCols = Math.min(item.totalColumns, maxCols);
      const widthPct = 100 / effectiveCols;
      evEl.style.left = `calc(${item.column * widthPct}% + 2px)`;
      evEl.style.width = `calc(${widthPct}% - 4px)`;
      if (item.event.color) {
        evEl.style.backgroundColor = item.event.color;
      }

      const evTitle = document.createElement('div');
      evTitle.className = 'dj-cal-timed-event-title';
      evTitle.textContent = `${item.totalColumns > 1 ? '⚠ ' : ''}${item.event.title}`;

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

    if (overflowItems.length > 0) {
      const overflowTop = Math.min(...overflowItems.map((i) => i.topPercent));
      const overflowBottom = Math.max(
        ...overflowItems.map((i) => i.topPercent + Math.max(i.heightPercent, 4))
      );
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'dj-cal-timed-overflow';
      moreBtn.style.top = `${overflowTop}%`;
      moreBtn.style.height = `${Math.max(overflowBottom - overflowTop, 4)}%`;
      moreBtn.style.left = `calc(${((maxCols - 1) / maxCols) * 100}% + 2px)`;
      moreBtn.style.width = `calc(${100 / maxCols}% - 4px)`;
      moreBtn.textContent = `+${overflowItems.length} more`;
      moreBtn.title = overflowItems
        .map((i) => formatEventTooltip(i.event, snapshot.locale))
        .join('\n');
      moreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const hostCal = moreBtn.closest('.dj-cal') as HTMLElement | null;
        if (hostCal) {
          openDayEventsPopover(hostCal, engine, {
            date: day.date,
            iso: day.iso,
            day: day.date.getDate(),
            month: day.date.getMonth(),
            year: day.date.getFullYear(),
            isCurrentMonth: true,
            isToday: day.isToday,
            isSelected: false,
            isRangeStart: false,
            isRangeEnd: false,
            isInRange: false,
            isDisabled: false,
            isWeekend: false,
            busyness: 'high',
            hasConflict: true,
            events: engine.getEventsForDate(day.date),
          });
        }
      });
      col.appendChild(moreBtn);
    }

    body.appendChild(col);
  }

  container.appendChild(body);
  return container;
}

function openDayEventsPopover(
  calRoot: HTMLElement,
  engine: CalendarEngine,
  day: DayCell
): void {
  const existing = calRoot.querySelector('.dj-cal-popover-backdrop');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.className = 'dj-cal-popover-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-label', `Events on ${day.date.toDateString()}`);
  backdrop.addEventListener('click', () => backdrop.remove());

  const popover = document.createElement('div');
  popover.className = 'dj-cal-popover';
  popover.addEventListener('click', (e) => e.stopPropagation());

  const head = document.createElement('div');
  head.className = 'dj-cal-popover-head';
  const title = document.createElement('strong');
  title.textContent = `${day.date.toDateString()} (${day.events.length})`;
  const closeBtn = createButton('✕', 'Close events dialog', () => backdrop.remove());
  closeBtn.classList.add('dj-cal-btn-subtle');
  head.append(title, closeBtn);

  const list = document.createElement('div');
  list.className = 'dj-cal-events-scroll dj-cal-popover-list';
  const locale = engine.getSnapshot().locale;

  for (const ev of day.events) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'dj-cal-event-list-item';
    item.title = formatEventTooltip(ev, locale);

    const dot = document.createElement('span');
    dot.className = 'dj-cal-event-dot';
    if (ev.color) dot.style.backgroundColor = ev.color;

    const evTitle = document.createElement('span');
    evTitle.className = 'dj-cal-event-list-title';
    evTitle.textContent = `${ev.isRecurringInstance ? '↻ ' : ''}${ev.title}`;

    const evTime = document.createElement('span');
    evTime.className = 'dj-cal-event-list-time';
    evTime.textContent = ev.allDay
      ? 'All day'
      : `${formatTime(ev.start, locale)} – ${formatTime(ev.end, locale)}`;

    item.append(dot, evTitle, evTime);
    item.addEventListener('click', () => engine.clickEvent(ev));
    list.appendChild(item);
  }

  popover.append(head, list);
  backdrop.appendChild(popover);
  calRoot.appendChild(backdrop);
}

function renderGanttView(engine: CalendarEngine, snapshot: CalendarSnapshot): HTMLElement {
  const container = document.createElement('div');
  container.className = 'dj-cal-gantt';
  container.setAttribute('role', 'grid');

  const gantt = snapshot.ganttTimeline;
  const header = document.createElement('div');
  header.className = 'dj-cal-gantt-header';
  header.style.gridTemplateColumns = `160px repeat(${gantt.days.length}, minmax(44px, 1fr))`;

  const corner = document.createElement('div');
  corner.className = 'dj-cal-gantt-corner';
  corner.textContent = 'Task / Group';
  header.appendChild(corner);

  for (const d of gantt.days) {
    const head = document.createElement('div');
    head.className = `dj-cal-gantt-day-head${d.isToday ? ' dj-cal-day-today' : ''}${d.isWeekend ? ' dj-cal-gantt-weekend' : ''}`;
    head.textContent = d.label;
    header.appendChild(head);
  }
  container.appendChild(header);

  const body = document.createElement('div');
  body.className = 'dj-cal-gantt-body';

  if (gantt.rows.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'dj-cal-gantt-empty';
    empty.textContent = 'No tasks or events in this range';
    body.appendChild(empty);
  } else {
    for (const row of gantt.rows) {
      const rowEl = document.createElement('div');
      rowEl.className = 'dj-cal-gantt-row';

      const labelEl = document.createElement('div');
      labelEl.className = 'dj-cal-gantt-row-label';
      labelEl.textContent = row.label;

      const track = document.createElement('div');
      track.className = 'dj-cal-gantt-track';

      const gridlines = document.createElement('div');
      gridlines.className = 'dj-cal-gantt-gridlines';
      gridlines.style.gridTemplateColumns = `repeat(${gantt.days.length}, minmax(44px, 1fr))`;
      for (const d of gantt.days) {
        const cell = document.createElement('div');
        cell.className = `dj-cal-gantt-cell${d.isWeekend ? ' dj-cal-gantt-weekend' : ''}${d.isToday ? ' dj-cal-gantt-today-col' : ''}`;
        gridlines.appendChild(cell);
      }
      track.appendChild(gridlines);

      for (const bar of row.bars) {
        const barBtn = document.createElement('button');
        barBtn.type = 'button';
        barBtn.className = 'dj-cal-gantt-bar';
        barBtn.title = `${formatEventTooltip(bar.event, snapshot.locale)} (${bar.progress}%)`;
        barBtn.style.left = `${bar.leftPercent}%`;
        barBtn.style.width = `${bar.widthPercent}%`;
        if (bar.event.color) barBtn.style.backgroundColor = bar.event.color;

        if (bar.progress > 0) {
          const prog = document.createElement('span');
          prog.className = 'dj-cal-gantt-progress';
          prog.style.width = `${bar.progress}%`;
          barBtn.appendChild(prog);
        }

        const lbl = document.createElement('span');
        lbl.className = 'dj-cal-gantt-bar-label';
        lbl.textContent = `${bar.event.title}${bar.progress > 0 ? ` · ${bar.progress}%` : ''}`;
        barBtn.appendChild(lbl);

        barBtn.addEventListener('click', () => engine.clickEvent(bar.event));
        track.appendChild(barBtn);
      }

      rowEl.append(labelEl, track);
      body.appendChild(rowEl);
    }
  }

  container.appendChild(body);
  return container;
}

function renderInspector(engine: CalendarEngine, snapshot: CalendarSnapshot): HTMLElement {
  const inspector = document.createElement('div');
  inspector.className = 'dj-cal-inspector';

  const activeDate = snapshot.activeDate;
  const conflicts = engine.detectConflicts(activeDate);
  const freeSlots = engine.findFreeSlots(activeDate, 30, { workStartHour: 9, workEndHour: 17 });
  const dayEvents = engine.getEventsForDate(activeDate);

  const head = document.createElement('div');
  head.className = 'dj-cal-inspector-head';

  const dateLabel = document.createElement('strong');
  dateLabel.textContent = new Intl.DateTimeFormat(snapshot.locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(activeDate);
  head.appendChild(dateLabel);

  const statusSpan = document.createElement('span');
  if (conflicts.length > 0) {
    statusSpan.className = 'dj-cal-inspector-conflict';
    statusSpan.textContent = `⚠ ${conflicts.length} overlap (${conflicts[0].a.title} & ${conflicts[0].b.title})`;
  } else {
    statusSpan.className = 'dj-cal-inspector-ok';
    statusSpan.textContent = '✓ No conflicts';
  }
  head.appendChild(statusSpan);
  inspector.appendChild(head);

  if (freeSlots.length > 0) {
    const slotsRow = document.createElement('div');
    slotsRow.className = 'dj-cal-inspector-slots';
    const lbl = document.createElement('span');
    lbl.className = 'dj-cal-inspector-label';
    lbl.textContent = 'Open slots (click to book 30m):';
    slotsRow.appendChild(lbl);

    for (const slot of freeSlots.slice(0, 4)) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'dj-cal-slot-chip';
      chip.textContent = `+ ${formatTime(slot.start, snapshot.locale)} – ${formatTime(slot.end, snapshot.locale)}`;
      chip.addEventListener('click', () => {
        const slotEnd = new Date(
          Math.min(slot.end.getTime(), slot.start.getTime() + 30 * 60_000)
        );
        engine.addEvent({
          id: `slot-${Date.now()}`,
          title: 'Booked Slot',
          start: slot.start,
          end: slotEnd,
          color: '#10b981',
        });
      });
      slotsRow.appendChild(chip);
    }
    inspector.appendChild(slotsRow);
  }

  if (dayEvents.length > 0) {
    const eventsWrap = document.createElement('div');
    eventsWrap.className = 'dj-cal-inspector-events';
    const lbl = document.createElement('div');
    lbl.className = 'dj-cal-inspector-label';
    lbl.textContent = `Events (${dayEvents.length}):`;
    eventsWrap.appendChild(lbl);

    const list = document.createElement('div');
    list.className = 'dj-cal-events-scroll';
    for (const ev of dayEvents) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'dj-cal-event-list-item';
      item.title = formatEventTooltip(ev, snapshot.locale);

      const dot = document.createElement('span');
      dot.className = 'dj-cal-event-dot';
      if (ev.color) dot.style.backgroundColor = ev.color;

      const evTitle = document.createElement('span');
      evTitle.className = 'dj-cal-event-list-title';
      evTitle.textContent = `${ev.isRecurringInstance ? '↻ ' : ''}${ev.title}`;

      const evTime = document.createElement('span');
      evTime.className = 'dj-cal-event-list-time';
      evTime.textContent = ev.allDay
        ? 'All day'
        : `${formatTime(ev.start, snapshot.locale)} – ${formatTime(ev.end, snapshot.locale)}`;

      item.append(dot, evTitle, evTime);
      item.addEventListener('click', () => engine.clickEvent(ev));
      list.appendChild(item);
    }
    eventsWrap.appendChild(list);
    inspector.appendChild(eventsWrap);
  }

  return inspector;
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

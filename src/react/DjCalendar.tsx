import React from 'react';
import { formatTime } from '../core/date-utils';
import type {
  CalendarOptions,
  CalendarView,
  DayCell,
  DaySchedule,
  FreeSlot,
  NormalizedEvent,
} from '../core/types';
import { useCalendar } from './useCalendar';

export interface DjCalendarProps extends CalendarOptions {
  className?: string;
  style?: React.CSSProperties;
  dark?: boolean;
  showViewSwitcher?: boolean;
  showInspector?: boolean;
  showFreeSlots?: boolean;
  showExportICS?: boolean;
  maxEventsPerDay?: number;
  renderDay?: (day: DayCell) => React.ReactNode;
  renderEvent?: (event: NormalizedEvent) => React.ReactNode;
  onFreeSlotClick?: (slot: FreeSlot) => void;
}

const VIEWS: Array<{ id: CalendarView; label: string }> = [
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' },
  { id: 'year', label: 'Year' },
  { id: 'gantt', label: 'Gantt' },
];

export const DjCalendar: React.FC<DjCalendarProps> = ({
  className = '',
  style,
  dark = false,
  showViewSwitcher = true,
  showInspector = true,
  showFreeSlots = true,
  showExportICS = true,
  maxEventsPerDay = 3,
  renderDay,
  renderEvent,
  onFreeSlotClick,
  ...options
}) => {
  const { engine, snapshot } = useCalendar(options);
  const [commandText, setCommandText] = React.useState('');
  const [commandFeedback, setCommandFeedback] = React.useState<string | null>(null);
  const [moreDay, setMoreDay] = React.useState<DayCell | null>(null);

  const rootClass = [
    'dj-cal',
    snapshot.showWeekNumbers ? 'dj-cal-has-weeks' : '',
    dark ? 'dj-cal-dark' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const handleExportICS = () => {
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
    setCommandFeedback('Exported dj-calendar.ics');
  };

  const handleBookSlot = (slot: FreeSlot) => {
    if (onFreeSlotClick) {
      onFreeSlotClick(slot);
      return;
    }
    const slotEnd = new Date(Math.min(slot.end.getTime(), slot.start.getTime() + 30 * 60_000));
    engine.addEvent({
      id: `slot-${Date.now()}`,
      title: 'Booked Slot',
      start: slot.start,
      end: slotEnd,
      color: '#10b981',
    });
    setCommandFeedback(
      `Booked ${formatTime(slot.start, snapshot.locale)} – ${formatTime(slotEnd, snapshot.locale)}`
    );
  };

  const formatEventTooltip = (ev: NormalizedEvent) => {
    const timePart = ev.allDay
      ? 'All day'
      : `${formatTime(ev.start, snapshot.locale)} – ${formatTime(ev.end, snapshot.locale)}`;
    const parts = [`${ev.title} (${timePart})`];
    if (ev.location) parts.push(`Location: ${ev.location}`);
    if (ev.description) parts.push(ev.description);
    return parts.join('\n');
  };

  const renderEventPill = (ev: NormalizedEvent) => {
    if (renderEvent) {
      return (
        <div
          key={ev.id}
          title={formatEventTooltip(ev)}
          onClick={(e) => {
            e.stopPropagation();
            engine.clickEvent(ev);
          }}
        >
          {renderEvent(ev)}
        </div>
      );
    }
    return (
      <div
        key={ev.id}
        className="dj-cal-event-pill"
        title={formatEventTooltip(ev)}
        style={ev.color ? { backgroundColor: ev.color } : undefined}
        onClick={(e) => {
          e.stopPropagation();
          engine.clickEvent(ev);
        }}
      >
        {ev.isRecurringInstance ? '↻ ' : ''}
        {ev.title}
      </div>
    );
  };

  const renderSchedule = (schedules: DaySchedule[], mode: 'week' | 'day') => {
    const hasAllDay = schedules.some((s) => s.allDayEvents.length > 0);
    const refHours = schedules[0]?.hours ?? [];
    const totalMinutes = (snapshot.endHour - snapshot.startHour) * 60;
    const windowStartMin = snapshot.startHour * 60;

    const hasTz = snapshot.secondaryTimezones.length > 0;

    return (
      <div className={`dj-cal-schedule${hasTz ? ' dj-cal-has-tz' : ''}`}>
        <div className={`dj-cal-schedule-header dj-cal-schedule-header-${mode}`}>
          <div className="dj-cal-allday-label">
            {snapshot.secondaryTimezones.length > 0 ? (
              <span className="dj-cal-tz-badge">
                +{snapshot.secondaryTimezones.length} TZ
              </span>
            ) : null}
          </div>
          {schedules.map((day) => (
            <div
              key={day.iso}
              className={`dj-cal-schedule-day-head${day.isToday ? ' dj-cal-day-today' : ''}`}
              onClick={() => engine.selectDate(day.date)}
            >
              {new Intl.DateTimeFormat(snapshot.locale, {
                weekday: 'short',
                day: 'numeric',
              }).format(day.date)}
            </div>
          ))}
        </div>

        {hasAllDay && (
          <div className={`dj-cal-allday-row dj-cal-schedule-header-${mode}`}>
            <div className="dj-cal-allday-label">All day</div>
            {schedules.map((day) => {
              const visibleAllDay = day.allDayEvents.slice(0, maxEventsPerDay);
              const extraAllDay = day.allDayEvents.length - visibleAllDay.length;
              return (
                <div key={day.iso} className="dj-cal-allday-cell">
                  {visibleAllDay.map(renderEventPill)}
                  {extraAllDay > 0 && (
                    <span
                      role="button"
                      tabIndex={0}
                      className="dj-cal-event-more"
                      onClick={() => {
                        const cell = snapshot.monthGrid
                          .flatMap((w) => w.days)
                          .find((d) => d.iso === day.iso);
                        if (cell) setMoreDay(cell);
                      }}
                    >
                      +{extraAllDay} more
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className={`dj-cal-time-body dj-cal-time-body-${mode}`}>
          <div className="dj-cal-time-gutter">
            {refHours.map((slot) => (
              <div key={slot.hour} className="dj-cal-time-label">
                <span>{slot.label}</span>
                {slot.secondaryLabels?.map((sec, idx) => (
                  <span key={idx} className="dj-cal-time-tz">
                    {sec}
                  </span>
                ))}
              </div>
            ))}
          </div>

          {schedules.map((day) => {
            const freeSlots = showFreeSlots
              ? engine.findFreeSlots(day.date, 30, {
                  workStartHour: Math.max(snapshot.startHour, 9),
                  workEndHour: Math.min(snapshot.endHour, 17),
                })
              : [];

            return (
              <div key={day.iso} className="dj-cal-time-col">
                {day.hours.map((slot) => (
                  <div key={slot.hour} className="dj-cal-hour-slot" />
                ))}

                {freeSlots.map((slot, idx) => {
                  const sMin = slot.start.getHours() * 60 + slot.start.getMinutes();
                  const eMin = slot.end.getHours() * 60 + slot.end.getMinutes();
                  const topPct = ((sMin - windowStartMin) / totalMinutes) * 100;
                  const heightPct = ((eMin - sMin) / totalMinutes) * 100;
                  return (
                    <button
                      key={`free-${idx}`}
                      type="button"
                      className="dj-cal-free-slot-block"
                      style={{
                        top: `${topPct}%`,
                        height: `${heightPct}%`,
                      }}
                      title={`Free ${formatTime(slot.start, snapshot.locale)} – ${formatTime(slot.end, snapshot.locale)} (${slot.durationMinutes}m) — Click to book`}
                      onClick={() => handleBookSlot(slot)}
                    >
                      <span className="dj-cal-free-slot-label">
                        + Open ({slot.durationMinutes}m)
                      </span>
                    </button>
                  );
                })}

                {(() => {
                  const maxCols = mode === 'week' ? 3 : 4;
                  const visibleItems = day.timedEvents.filter(
                    (item) => item.totalColumns <= maxCols || item.column < maxCols - 1
                  );
                  const overflowItems = day.timedEvents.filter(
                    (item) => item.totalColumns > maxCols && item.column >= maxCols - 1
                  );

                  const overflowTop = overflowItems.length
                    ? Math.min(...overflowItems.map((i) => i.topPercent))
                    : 0;
                  const overflowBottom = overflowItems.length
                    ? Math.max(...overflowItems.map((i) => i.topPercent + Math.max(i.heightPercent, 4)))
                    : 0;

                  return (
                    <>
                      {visibleItems.map((item) => {
                        const effectiveCols = Math.min(item.totalColumns, maxCols);
                        const widthPct = 100 / effectiveCols;
                        const hasOverlap = item.totalColumns > 1;
                        const durationMins =
                          (item.event.end.getTime() - item.event.start.getTime()) / 60_000;
                        const isShort = durationMins <= 45;
                        return (
                          <div
                            key={item.event.id}
                            className={`dj-cal-timed-event${hasOverlap ? ' dj-cal-timed-conflict' : ''}${isShort ? ' dj-cal-timed-short' : ''}`}
                            title={formatEventTooltip(item.event)}
                            style={{
                              top: `${item.topPercent}%`,
                              height: `${Math.max(item.heightPercent, 3.5)}%`,
                              left: `calc(${item.column * widthPct}% + 2px)`,
                              width: `calc(${widthPct}% - 4px)`,
                              backgroundColor: item.event.color,
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              engine.clickEvent(item.event);
                            }}
                          >
                            <div className="dj-cal-timed-event-title">
                              {hasOverlap ? '⚠ ' : ''}
                              {item.event.title}
                            </div>
                            <div className="dj-cal-timed-event-time">
                              {formatTime(item.event.start, snapshot.locale)} –{' '}
                              {formatTime(item.event.end, snapshot.locale)}
                            </div>
                          </div>
                        );
                      })}

                      {overflowItems.length > 0 && (
                        <button
                          type="button"
                          className="dj-cal-timed-overflow"
                          title={overflowItems.map((i) => formatEventTooltip(i.event)).join('\n')}
                          style={{
                            top: `${overflowTop}%`,
                            height: `${Math.max(overflowBottom - overflowTop, 4)}%`,
                            left: `calc(${((maxCols - 1) / maxCols) * 100}% + 2px)`,
                            width: `calc(${100 / maxCols}% - 4px)`,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setMoreDay({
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
                          }}
                        >
                          +{overflowItems.length} more
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const activeDayEvents = showInspector ? engine.getEventsForDate(snapshot.activeDate) : [];
  const activeConflicts = showInspector ? engine.detectConflicts(snapshot.activeDate) : [];
  const activeFreeSlots = showInspector
    ? engine.findFreeSlots(snapshot.activeDate, 30, { workStartHour: 9, workEndHour: 17 })
    : [];

  return (
    <div className={rootClass} style={style} role="region" aria-label="Calendar">
      <div className="dj-cal-header">
        <div className="dj-cal-nav">
          <button
            type="button"
            className="dj-cal-btn"
            aria-label="Previous"
            onClick={() => engine.prev()}
          >
            ‹
          </button>
          <button
            type="button"
            className="dj-cal-btn"
            aria-label="Go to today"
            onClick={() => engine.today()}
          >
            Today
          </button>
          <button
            type="button"
            className="dj-cal-btn"
            aria-label="Next"
            onClick={() => engine.next()}
          >
            ›
          </button>
        </div>

        <h2 className="dj-cal-title">{snapshot.headerTitle}</h2>

        <div className="dj-cal-header-actions">
          {showExportICS && (
            <button
              type="button"
              className="dj-cal-btn dj-cal-btn-subtle"
              title="Export events as .ics"
              onClick={handleExportICS}
            >
              ↓ .ics
            </button>
          )}
          {showViewSwitcher && (
            <div className="dj-cal-views" role="tablist" aria-label="Calendar views">
              {VIEWS.map((v) => {
                const active = snapshot.view === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`dj-cal-btn${active ? ' dj-cal-btn-active' : ''}`}
                    onClick={() => engine.setView(v.id)}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {snapshot.showCommandBar && (
        <form
          className="dj-cal-cmd-bar"
          onSubmit={(e) => {
            e.preventDefault();
            if (!commandText.trim()) return;
            const res = engine.runCommand(commandText);
            setCommandFeedback(res.message);
            if (res.type !== 'unknown') setCommandText('');
          }}
        >
          <span className="dj-cal-cmd-icon" aria-hidden="true">
            ✨
          </span>
          <input
            type="text"
            className="dj-cal-cmd-input"
            aria-label="Calendar natural language command"
            placeholder='Try "next friday", "add Sync tomorrow 10am for 30m", "range dec 10 to dec 15", "view week"'
            value={commandText}
            onChange={(e) => setCommandText(e.target.value)}
          />
          <button type="submit" className="dj-cal-btn">
            Run
          </button>
          {commandFeedback && <span className="dj-cal-cmd-status">{commandFeedback}</span>}
        </form>
      )}

      {snapshot.view === 'month' && (
        <div role="grid" aria-label={snapshot.headerTitle}>
          <div className="dj-cal-weekdays" role="row">
            {snapshot.showWeekNumbers && (
              <div className="dj-cal-weekday" role="columnheader">
                Wk
              </div>
            )}
            {snapshot.weekdayLabels.map((label) => (
              <div key={label} className="dj-cal-weekday" role="columnheader">
                {label}
              </div>
            ))}
          </div>

          <div className="dj-cal-grid">
            {snapshot.monthGrid.map((week) => (
              <div key={week.days[0].iso} className="dj-cal-week-row" role="row">
                {snapshot.showWeekNumbers && (
                  <div className="dj-cal-week-num">{week.weekNumber}</div>
                )}
                {week.days.map((day) => {
                  const dayClasses = [
                    'dj-cal-day',
                    !day.isCurrentMonth ? 'dj-cal-day-outside' : '',
                    day.isToday ? 'dj-cal-day-today' : '',
                    day.isWeekend ? 'dj-cal-day-weekend' : '',
                    day.isInRange ? 'dj-cal-day-in-range' : '',
                    day.isRangeStart ? 'dj-cal-day-range-start' : '',
                    day.isRangeEnd ? 'dj-cal-day-range-end' : '',
                    day.isSelected ? 'dj-cal-day-selected' : '',
                    day.isDisabled ? 'dj-cal-day-disabled' : '',
                    snapshot.showBusynessHeatmap && day.busyness !== 'none'
                      ? `dj-cal-busy-${day.busyness}`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  const visibleEvents = day.events.slice(0, maxEventsPerDay);
                  const remaining = day.events.length - visibleEvents.length;

                  return (
                    <button
                      key={day.iso}
                      type="button"
                      role="gridcell"
                      data-date={day.iso}
                      aria-label={day.date.toDateString()}
                      aria-selected={day.isSelected}
                      aria-disabled={day.isDisabled || undefined}
                      disabled={day.isDisabled}
                      className={dayClasses}
                      onClick={() => {
                        engine.goToDate(day.date);
                        engine.selectDate(day.date);
                      }}
                      onKeyDown={(e) => {
                        const nextDate = engine.handleKeyDown(e.key, day.date);
                        if (nextDate) e.preventDefault();
                      }}
                    >
                      {renderDay ? (
                        renderDay(day)
                      ) : (
                        <>
                          <div className="dj-cal-day-top">
                            <span className="dj-cal-day-num">{day.day}</span>
                            {day.hasConflict && (
                              <span
                                className="dj-cal-conflict-badge"
                                title="Scheduling conflict"
                                aria-label="Scheduling conflict"
                              >
                                ⚠
                              </span>
                            )}
                          </div>
                          {day.events.length > 0 && (
                            <div className="dj-cal-day-events">
                              {visibleEvents.map(renderEventPill)}
                              {remaining > 0 && (
                                <span
                                  role="button"
                                  tabIndex={0}
                                  className="dj-cal-event-more"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMoreDay(day);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setMoreDay(day);
                                    }
                                  }}
                                >
                                  +{remaining} more
                                </span>
                              )}
                            </div>
                          )}
                          {snapshot.showBusynessHeatmap && day.busyness !== 'none' && (
                            <div className={`dj-cal-busy-bar dj-cal-busy-bar-${day.busyness}`} />
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {snapshot.view === 'year' && (
        <div className="dj-cal-year-grid">
          {snapshot.yearMonths.map((item) => (
            <button
              key={item.month}
              type="button"
              disabled={item.isDisabled}
              className={[
                'dj-cal-month-btn',
                item.isCurrentMonth ? 'dj-cal-month-current' : '',
                item.isSelected ? 'dj-cal-month-selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => {
                engine.goToDate(new Date(item.year, item.month, 1));
                engine.setView('month');
              }}
            >
              <div className="dj-cal-month-name">{item.name}</div>
              <div className="dj-cal-month-meta">
                <span>{item.eventCount} event{item.eventCount === 1 ? '' : 's'}</span>
                {item.conflictCount > 0 && (
                  <span className="dj-cal-month-conflict">⚠ {item.conflictCount}</span>
                )}
              </div>
              <div className="dj-cal-month-bar-track">
                <div
                  className="dj-cal-month-bar-fill"
                  style={{ width: `${Math.min(100, item.eventCount * 12)}%` }}
                />
              </div>
            </button>
          ))}
        </div>
      )}

      {snapshot.view === 'week' && renderSchedule(snapshot.weekSchedule, 'week')}
      {snapshot.view === 'day' && renderSchedule([snapshot.daySchedule], 'day')}
      {snapshot.view === 'gantt' && (
        <div className="dj-cal-gantt" role="grid" aria-label="Gantt timeline">
          <div
            className="dj-cal-gantt-header"
            style={{
              gridTemplateColumns: `160px repeat(${snapshot.ganttTimeline.days.length}, minmax(44px, 1fr))`,
            }}
          >
            <div className="dj-cal-gantt-corner">Task / Group</div>
            {snapshot.ganttTimeline.days.map((d) => (
              <div
                key={d.iso}
                className={[
                  'dj-cal-gantt-day-head',
                  d.isToday ? 'dj-cal-day-today' : '',
                  d.isWeekend ? 'dj-cal-gantt-weekend' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {d.label}
              </div>
            ))}
          </div>

          <div className="dj-cal-gantt-body">
            {snapshot.ganttTimeline.rows.length === 0 ? (
              <div className="dj-cal-gantt-empty">No tasks or events in this range</div>
            ) : (
              snapshot.ganttTimeline.rows.map((row) => (
                <div key={row.id} className="dj-cal-gantt-row">
                  <div className="dj-cal-gantt-row-label" title={row.label}>
                    {row.label}
                  </div>
                  <div className="dj-cal-gantt-track">
                    <div
                      className="dj-cal-gantt-gridlines"
                      style={{
                        gridTemplateColumns: `repeat(${snapshot.ganttTimeline.days.length}, minmax(44px, 1fr))`,
                      }}
                    >
                      {snapshot.ganttTimeline.days.map((d) => (
                        <div
                          key={d.iso}
                          className={`dj-cal-gantt-cell${d.isWeekend ? ' dj-cal-gantt-weekend' : ''}${d.isToday ? ' dj-cal-gantt-today-col' : ''}`}
                        />
                      ))}
                    </div>
                    {row.bars.map((bar) => (
                      <button
                        key={bar.event.id}
                        type="button"
                        className="dj-cal-gantt-bar"
                        style={{
                          left: `${bar.leftPercent}%`,
                          width: `${bar.widthPercent}%`,
                          backgroundColor: bar.event.color ?? 'var(--dj-cal-primary)',
                        }}
                        title={`${formatEventTooltip(bar.event)} (${bar.progress}%)`}
                        onClick={() => engine.clickEvent(bar.event)}
                      >
                        {bar.progress > 0 && (
                          <span
                            className="dj-cal-gantt-progress"
                            style={{ width: `${bar.progress}%` }}
                          />
                        )}
                        <span className="dj-cal-gantt-bar-label">
                          {bar.event.title}
                          {bar.progress > 0 ? ` · ${bar.progress}%` : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {showInspector && snapshot.view !== 'year' && (
        <div className="dj-cal-inspector">
          <div className="dj-cal-inspector-head">
            <strong>
              {new Intl.DateTimeFormat(snapshot.locale, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              }).format(snapshot.activeDate)}
            </strong>
            {activeConflicts.length > 0 ? (
              <span className="dj-cal-inspector-conflict">
                ⚠ {activeConflicts.length} overlap ({activeConflicts[0].a.title} &amp;{' '}
                {activeConflicts[0].b.title})
              </span>
            ) : (
              <span className="dj-cal-inspector-ok">✓ No conflicts</span>
            )}
          </div>

          {activeFreeSlots.length > 0 && (
            <div className="dj-cal-inspector-slots">
              <span className="dj-cal-inspector-label">Open slots (click to book 30m):</span>
              {activeFreeSlots.slice(0, 4).map((slot, i) => (
                <button
                  key={i}
                  type="button"
                  className="dj-cal-slot-chip"
                  onClick={() => handleBookSlot(slot)}
                >
                  + {formatTime(slot.start, snapshot.locale)} –{' '}
                  {formatTime(slot.end, snapshot.locale)}
                </button>
              ))}
            </div>
          )}

          {activeDayEvents.length > 0 && (
            <div className="dj-cal-inspector-events">
              <div className="dj-cal-inspector-label">
                Events ({activeDayEvents.length}):
              </div>
              <div className="dj-cal-events-scroll">
                {activeDayEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    className="dj-cal-event-list-item"
                    title={formatEventTooltip(ev)}
                    onClick={() => engine.clickEvent(ev)}
                  >
                    <span
                      className="dj-cal-event-dot"
                      style={{ backgroundColor: ev.color ?? 'var(--dj-cal-event-bg)' }}
                    />
                    <span className="dj-cal-event-list-title">
                      {ev.isRecurringInstance ? '↻ ' : ''}
                      {ev.title}
                    </span>
                    <span className="dj-cal-event-list-time">
                      {ev.allDay
                        ? 'All day'
                        : `${formatTime(ev.start, snapshot.locale)} – ${formatTime(ev.end, snapshot.locale)}`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {moreDay && (
        <div
          className="dj-cal-popover-backdrop"
          role="dialog"
          aria-label={`Events on ${moreDay.date.toDateString()}`}
          onClick={() => setMoreDay(null)}
        >
          <div className="dj-cal-popover" onClick={(e) => e.stopPropagation()}>
            <div className="dj-cal-popover-head">
              <strong>
                {new Intl.DateTimeFormat(snapshot.locale, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                }).format(moreDay.date)}{' '}
                ({moreDay.events.length})
              </strong>
              <button
                type="button"
                className="dj-cal-btn dj-cal-btn-subtle"
                aria-label="Close events dialog"
                onClick={() => setMoreDay(null)}
              >
                ✕
              </button>
            </div>
            <div className="dj-cal-events-scroll dj-cal-popover-list">
              {moreDay.events.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  className="dj-cal-event-list-item"
                  title={formatEventTooltip(ev)}
                  onClick={() => {
                    engine.clickEvent(ev);
                  }}
                >
                  <span
                    className="dj-cal-event-dot"
                    style={{ backgroundColor: ev.color ?? 'var(--dj-cal-event-bg)' }}
                  />
                  <span className="dj-cal-event-list-title">
                    {ev.isRecurringInstance ? '↻ ' : ''}
                    {ev.title}
                  </span>
                  <span className="dj-cal-event-list-time">
                    {ev.allDay
                      ? 'All day'
                      : `${formatTime(ev.start, snapshot.locale)} – ${formatTime(ev.end, snapshot.locale)}`}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

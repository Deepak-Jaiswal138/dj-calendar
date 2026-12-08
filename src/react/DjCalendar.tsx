import React from 'react';
import { formatTime } from '../core/date-utils';
import type {
  CalendarOptions,
  CalendarView,
  DayCell,
  DaySchedule,
  NormalizedEvent,
} from '../core/types';
import { useCalendar } from './useCalendar';

export interface DjCalendarProps extends CalendarOptions {
  className?: string;
  style?: React.CSSProperties;
  dark?: boolean;
  showViewSwitcher?: boolean;
  maxEventsPerDay?: number;
  renderDay?: (day: DayCell) => React.ReactNode;
  renderEvent?: (event: NormalizedEvent) => React.ReactNode;
}

const VIEWS: Array<{ id: CalendarView; label: string }> = [
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' },
  { id: 'year', label: 'Year' },
];

export const DjCalendar: React.FC<DjCalendarProps> = ({
  className = '',
  style,
  dark = false,
  showViewSwitcher = true,
  maxEventsPerDay = 3,
  renderDay,
  renderEvent,
  ...options
}) => {
  const { engine, snapshot } = useCalendar(options);

  const rootClass = [
    'dj-cal',
    snapshot.showWeekNumbers ? 'dj-cal-has-weeks' : '',
    dark ? 'dj-cal-dark' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const renderEventPill = (ev: NormalizedEvent) => {
    if (renderEvent) {
      return (
        <div
          key={ev.id}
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
        style={ev.color ? { backgroundColor: ev.color } : undefined}
        onClick={(e) => {
          e.stopPropagation();
          engine.clickEvent(ev);
        }}
      >
        {ev.title}
      </div>
    );
  };

  const renderSchedule = (schedules: DaySchedule[], mode: 'week' | 'day') => {
    const hasAllDay = schedules.some((s) => s.allDayEvents.length > 0);
    const refHours = schedules[0]?.hours ?? [];

    return (
      <div className="dj-cal-schedule">
        <div className={`dj-cal-schedule-header dj-cal-schedule-header-${mode}`}>
          <div className="dj-cal-allday-label" />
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
            {schedules.map((day) => (
              <div key={day.iso} className="dj-cal-allday-cell">
                {day.allDayEvents.map(renderEventPill)}
              </div>
            ))}
          </div>
        )}

        <div className={`dj-cal-time-body dj-cal-time-body-${mode}`}>
          <div className="dj-cal-time-gutter">
            {refHours.map((slot) => (
              <div key={slot.hour} className="dj-cal-time-label">
                {slot.label}
              </div>
            ))}
          </div>

          {schedules.map((day) => (
            <div key={day.iso} className="dj-cal-time-col">
              {day.hours.map((slot) => (
                <div key={slot.hour} className="dj-cal-hour-slot" />
              ))}
              {day.timedEvents.map((item) => {
                const widthPct = 100 / item.totalColumns;
                return (
                  <div
                    key={item.event.id}
                    className="dj-cal-timed-event"
                    style={{
                      top: `${item.topPercent}%`,
                      height: `${Math.max(item.heightPercent, 3)}%`,
                      left: `calc(${item.column * widthPct}% + 2px)`,
                      width: `calc(${widthPct}% - 4px)`,
                      backgroundColor: item.event.color,
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      engine.clickEvent(item.event);
                    }}
                  >
                    <div className="dj-cal-timed-event-title">{item.event.title}</div>
                    <div className="dj-cal-timed-event-time">
                      {formatTime(item.event.start, snapshot.locale)} –{' '}
                      {formatTime(item.event.end, snapshot.locale)}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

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
                      onClick={() => engine.selectDate(day.date)}
                      onKeyDown={(e) => {
                        const nextDate = engine.handleKeyDown(e.key, day.date);
                        if (nextDate) e.preventDefault();
                      }}
                    >
                      {renderDay ? (
                        renderDay(day)
                      ) : (
                        <>
                          <span className="dj-cal-day-num">{day.day}</span>
                          {day.events.length > 0 && (
                            <div className="dj-cal-day-events">
                              {visibleEvents.map(renderEventPill)}
                              {remaining > 0 && (
                                <div className="dj-cal-event-more">+{remaining} more</div>
                              )}
                            </div>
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
              {item.name}
            </button>
          ))}
        </div>
      )}

      {snapshot.view === 'week' && renderSchedule(snapshot.weekSchedule, 'week')}
      {snapshot.view === 'day' && renderSchedule([snapshot.daySchedule], 'day')}
    </div>
  );
};

import { CalendarEngine } from '../core/calendar';
import type {
  CalendarEvent,
  CalendarOptions,
  CalendarView,
  SelectionMode,
  SelectionValue,
  WeekdayIndex,
} from '../core/types';
import { renderCalendarDOM } from './renderer';

// Inline minimal shadow styles fallback + CSS variable inheritance
const SHADOW_BASE_STYLES = `
:host {
  display: block;
  --dj-cal-bg: #ffffff;
  --dj-cal-surface: #f8fafc;
  --dj-cal-border: #e2e8f0;
  --dj-cal-text: #0f172a;
  --dj-cal-muted: #64748b;
  --dj-cal-primary: #2563eb;
  --dj-cal-primary-fg: #ffffff;
  --dj-cal-range-bg: #dbeafe;
  --dj-cal-range-fg: #1e40af;
  --dj-cal-today-bg: #eff6ff;
  --dj-cal-hover-bg: #f1f5f9;
  --dj-cal-disabled-fg: #cbd5e1;
  --dj-cal-weekend-fg: #475569;
  --dj-cal-event-bg: #3b82f6;
  --dj-cal-event-fg: #ffffff;
  --dj-cal-radius: 10px;
  --dj-cal-cell-radius: 6px;
  --dj-cal-font: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
:host([theme="dark"]) {
  --dj-cal-bg: #0f172a;
  --dj-cal-surface: #1e293b;
  --dj-cal-border: #334155;
  --dj-cal-text: #f8fafc;
  --dj-cal-muted: #94a3b8;
  --dj-cal-primary: #3b82f6;
  --dj-cal-range-bg: #1e3a8a;
  --dj-cal-range-fg: #bfdbfe;
  --dj-cal-today-bg: #172554;
  --dj-cal-hover-bg: #1e293b;
  --dj-cal-disabled-fg: #475569;
  --dj-cal-weekend-fg: #cbd5e1;
}
.dj-cal { font-family: var(--dj-cal-font); background: var(--dj-cal-bg); color: var(--dj-cal-text); border: 1px solid var(--dj-cal-border); border-radius: var(--dj-cal-radius); padding: 16px; box-sizing: border-box; user-select: none; width: 100%; }
.dj-cal *, .dj-cal *::before, .dj-cal *::after { box-sizing: border-box; }
.dj-cal-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.dj-cal-nav { display: flex; align-items: center; gap: 6px; }
.dj-cal-title { margin: 0; font-size: 1.05rem; font-weight: 600; }
.dj-cal-btn { appearance: none; background: var(--dj-cal-surface); color: var(--dj-cal-text); border: 1px solid var(--dj-cal-border); border-radius: var(--dj-cal-cell-radius); padding: 6px 10px; font-size: 0.85rem; font-weight: 500; cursor: pointer; line-height: 1.2; }
.dj-cal-btn:hover { background: var(--dj-cal-hover-bg); }
.dj-cal-btn-active { background: var(--dj-cal-primary); color: var(--dj-cal-primary-fg); border-color: var(--dj-cal-primary); }
.dj-cal-views { display: flex; gap: 4px; }
.dj-cal-weekdays, .dj-cal-week-row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
.dj-cal-has-weeks .dj-cal-weekdays, .dj-cal-has-weeks .dj-cal-week-row { grid-template-columns: 36px repeat(7, minmax(0, 1fr)); }
.dj-cal-weekday { text-align: center; font-size: 0.75rem; font-weight: 600; color: var(--dj-cal-muted); padding: 6px 0; text-transform: uppercase; }
.dj-cal-week-num { display: flex; align-items: flex-start; justify-content: center; padding-top: 8px; font-size: 0.72rem; color: var(--dj-cal-muted); }
.dj-cal-grid { display: flex; flex-direction: column; gap: 4px; }
.dj-cal-day { min-height: 76px; padding: 6px; border-radius: var(--dj-cal-cell-radius); border: 1px solid transparent; background: transparent; color: var(--dj-cal-text); text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 4px; }
.dj-cal-day:hover:not(:disabled) { background: var(--dj-cal-hover-bg); }
.dj-cal-day-outside { color: var(--dj-cal-muted); opacity: 0.55; }
.dj-cal-day-weekend:not(.dj-cal-day-outside) { color: var(--dj-cal-weekend-fg); }
.dj-cal-day-today { background: var(--dj-cal-today-bg); border-color: var(--dj-cal-primary); }
.dj-cal-day-in-range { background: var(--dj-cal-range-bg); color: var(--dj-cal-range-fg); }
.dj-cal-day-selected, .dj-cal-day-range-start, .dj-cal-day-range-end { background: var(--dj-cal-primary); color: var(--dj-cal-primary-fg); }
.dj-cal-day-disabled { color: var(--dj-cal-disabled-fg); cursor: not-allowed; opacity: 0.5; }
.dj-cal-day-num { font-size: 0.85rem; font-weight: 600; line-height: 1; }
.dj-cal-day-events { display: flex; flex-direction: column; gap: 2px; width: 100%; overflow: hidden; }
.dj-cal-event-pill { font-size: 0.72rem; line-height: 1.25; padding: 2px 5px; border-radius: 4px; background: var(--dj-cal-event-bg); color: var(--dj-cal-event-fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
.dj-cal-event-more { font-size: 0.7rem; color: var(--dj-cal-muted); }
.dj-cal-year-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.dj-cal-month-btn { padding: 18px 12px; border-radius: var(--dj-cal-cell-radius); border: 1px solid var(--dj-cal-border); background: var(--dj-cal-surface); color: var(--dj-cal-text); font-size: 0.92rem; font-weight: 500; cursor: pointer; }
.dj-cal-month-current { border-color: var(--dj-cal-primary); background: var(--dj-cal-today-bg); }
.dj-cal-month-selected { background: var(--dj-cal-primary); color: var(--dj-cal-primary-fg); border-color: var(--dj-cal-primary); }
.dj-cal-schedule { border: 1px solid var(--dj-cal-border); border-radius: var(--dj-cal-cell-radius); overflow: hidden; }
.dj-cal-schedule-header { display: grid; background: var(--dj-cal-surface); border-bottom: 1px solid var(--dj-cal-border); }
.dj-cal-schedule-header-week { grid-template-columns: 64px repeat(7, minmax(0, 1fr)); }
.dj-cal-schedule-header-day { grid-template-columns: 64px minmax(0, 1fr); }
.dj-cal-has-tz .dj-cal-schedule-header-week, .dj-cal-has-tz .dj-cal-time-body-week { grid-template-columns: 112px repeat(7, minmax(0, 1fr)); }
.dj-cal-has-tz .dj-cal-schedule-header-day, .dj-cal-has-tz .dj-cal-time-body-day { grid-template-columns: 112px minmax(0, 1fr); }
.dj-cal-schedule-day-head { padding: 8px 6px; text-align: center; font-size: 0.8rem; font-weight: 600; border-left: 1px solid var(--dj-cal-border); cursor: pointer; }
.dj-cal-allday-row { display: grid; border-bottom: 1px solid var(--dj-cal-border); }
.dj-cal-allday-label { font-size: 0.7rem; color: var(--dj-cal-muted); padding: 6px; display: flex; align-items: center; justify-content: flex-end; }
.dj-cal-allday-cell { border-left: 1px solid var(--dj-cal-border); padding: 4px; display: flex; flex-direction: column; gap: 2px; min-height: 28px; }
.dj-cal-time-body { display: grid; position: relative; max-height: 520px; overflow-y: auto; }
.dj-cal-time-body-week { grid-template-columns: 64px repeat(7, minmax(0, 1fr)); }
.dj-cal-time-body-day { grid-template-columns: 64px minmax(0, 1fr); }
.dj-cal-time-gutter { display: flex; flex-direction: column; }
.dj-cal-time-label { height: 56px; padding: 3px 6px 0 4px; text-align: right; font-size: 0.72rem; line-height: 1.15; color: var(--dj-cal-muted); overflow: hidden; display: flex; flex-direction: column; gap: 1px; }
.dj-cal-has-tz .dj-cal-time-label, .dj-cal-has-tz .dj-cal-hour-slot { height: 60px; }
.dj-cal-time-col { position: relative; border-left: 1px solid var(--dj-cal-border); }
.dj-cal-hour-slot { height: 56px; border-bottom: 1px solid var(--dj-cal-border); }
.dj-cal-timed-event { position: absolute; padding: 4px 6px; border-radius: 4px; background: var(--dj-cal-event-bg); color: var(--dj-cal-event-fg); font-size: 0.74rem; line-height: 1.2; overflow: hidden; cursor: pointer; border: 1px solid rgba(255,255,255,0.25); z-index: 1; display: flex; flex-direction: column; justify-content: flex-start; gap: 2px; }
.dj-cal-timed-short { flex-direction: row; align-items: center; padding: 0 6px; }
.dj-cal-timed-short .dj-cal-timed-event-time { display: none; }
.dj-cal-timed-event-title { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dj-cal-timed-event-time { font-size: 0.65rem; opacity: 0.9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dj-cal-cmd-bar { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
.dj-cal-cmd-input { flex: 1; min-width: 200px; padding: 6px 10px; border: 1px solid var(--dj-cal-border); border-radius: var(--dj-cal-cell-radius); background: var(--dj-cal-surface); color: var(--dj-cal-text); font-size: 0.85rem; }
.dj-cal-day-top { display: flex; align-items: center; justify-content: space-between; width: 100%; }
.dj-cal-conflict-dot { width: 7px; height: 7px; border-radius: 999px; background: #ef4444; flex-shrink: 0; }
.dj-cal-busy-low { background: rgba(34, 197, 94, 0.12); }
.dj-cal-busy-medium { background: rgba(245, 158, 11, 0.16); }
.dj-cal-busy-high { background: rgba(239, 68, 68, 0.18); }
.dj-cal-time-tz { display: block; font-size: 0.62rem; line-height: 1.15; color: var(--dj-cal-muted); opacity: 0.85; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dj-cal-header-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dj-cal-conflict-badge { font-size: 0.72rem; color: #dc2626; font-weight: 700; line-height: 1; }
.dj-cal-busy-bar { margin-top: auto; height: 4px; border-radius: 999px; width: 100%; }
.dj-cal-busy-bar-low { background: #22c55e; width: 35%; }
.dj-cal-busy-bar-medium { background: #f59e0b; width: 70%; }
.dj-cal-busy-bar-high { background: #ef4444; width: 100%; }
.dj-cal-free-slot-block { position: absolute; left: 4px; right: 4px; border: 1.5px dashed #10b981; background: rgba(16,185,129,0.08); color: #047857; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 0.7rem; font-weight: 600; z-index: 0; }
.dj-cal-timed-conflict { box-shadow: inset 0 0 0 2px #ef4444; }
.dj-cal-month-name { font-weight: 600; margin-bottom: 6px; }
.dj-cal-month-meta { display: flex; justify-content: space-between; font-size: 0.74rem; color: var(--dj-cal-muted); margin-bottom: 8px; }
.dj-cal-month-bar-track { height: 4px; border-radius: 999px; background: var(--dj-cal-border); overflow: hidden; }
.dj-cal-month-bar-fill { height: 100%; background: var(--dj-cal-primary); border-radius: 999px; }
.dj-cal-inspector { margin-top: 14px; padding: 12px 14px; border-radius: var(--dj-cal-cell-radius); background: var(--dj-cal-surface); border: 1px solid var(--dj-cal-border); display: flex; flex-direction: column; gap: 8px; }
.dj-cal-inspector-head { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 0.86rem; }
.dj-cal-inspector-slots { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dj-cal-slot-chip { border: 1px solid #10b981; background: rgba(16,185,129,0.1); color: #047857; border-radius: 999px; padding: 4px 10px; font-size: 0.76rem; font-weight: 600; cursor: pointer; }
.dj-cal-event-more { font-size: 0.72rem; font-weight: 600; color: var(--dj-cal-primary); padding: 2px 4px; border-radius: 4px; cursor: pointer; display: inline-block; }
.dj-cal-events-scroll { max-height: 220px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }
.dj-cal-event-list-item { appearance: none; display: flex; align-items: center; gap: 8px; width: 100%; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--dj-cal-border); background: var(--dj-cal-bg); color: var(--dj-cal-text); font-size: 0.8rem; text-align: left; cursor: pointer; }
.dj-cal-event-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--dj-cal-event-bg); flex-shrink: 0; }
.dj-cal-event-list-title { flex: 1; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dj-cal-event-list-time { font-size: 0.72rem; color: var(--dj-cal-muted); }
.dj-cal-popover-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.45); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 50; }
.dj-cal-popover { width: 100%; max-width: 420px; background: var(--dj-cal-bg); color: var(--dj-cal-text); border: 1px solid var(--dj-cal-border); border-radius: var(--dj-cal-radius); padding: 14px; box-shadow: 0 20px 40px rgba(0,0,0,0.22); display: flex; flex-direction: column; gap: 10px; }
.dj-cal-popover-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 0.92rem; }
.dj-cal-popover-list { max-height: 320px; }
.dj-cal-timed-overflow { position: absolute; appearance: none; border: 1px solid var(--dj-cal-primary); background: var(--dj-cal-today-bg); color: var(--dj-cal-primary); border-radius: 4px; font-size: 0.72rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; z-index: 2; }
.dj-cal-gantt { border: 1px solid var(--dj-cal-border); border-radius: var(--dj-cal-cell-radius); overflow-x: auto; background: var(--dj-cal-bg); }
.dj-cal-gantt-header { display: grid; background: var(--dj-cal-surface); border-bottom: 1px solid var(--dj-cal-border); }
.dj-cal-gantt-corner { padding: 8px 10px; font-size: 0.76rem; font-weight: 700; color: var(--dj-cal-muted); border-right: 1px solid var(--dj-cal-border); }
.dj-cal-gantt-day-head { padding: 8px 4px; text-align: center; font-size: 0.72rem; font-weight: 600; border-left: 1px solid var(--dj-cal-border); }
.dj-cal-gantt-row { display: grid; grid-template-columns: 160px 1fr; border-bottom: 1px solid var(--dj-cal-border); min-height: 44px; }
.dj-cal-gantt-row-label { padding: 10px; font-size: 0.8rem; font-weight: 600; border-right: 1px solid var(--dj-cal-border); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; }
.dj-cal-gantt-track { position: relative; min-height: 44px; display: flex; align-items: center; }
.dj-cal-gantt-gridlines { position: absolute; inset: 0; display: grid; }
.dj-cal-gantt-cell { border-left: 1px solid var(--dj-cal-border); height: 100%; }
.dj-cal-gantt-bar { position: absolute; top: 8px; bottom: 8px; appearance: none; border: none; border-radius: 6px; color: #fff; font-size: 0.74rem; font-weight: 600; cursor: pointer; overflow: hidden; display: flex; align-items: center; padding: 0 8px; z-index: 1; }
.dj-cal-gantt-progress { position: absolute; left: 0; top: 0; bottom: 0; background: rgba(255,255,255,0.22); }
.dj-cal-gantt-bar-label { position: relative; z-index: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
`;

const BaseHTMLElement = (typeof HTMLElement !== 'undefined'
  ? HTMLElement
  : class {}) as typeof HTMLElement;

export class DjCalendarElement extends BaseHTMLElement {
  public static get observedAttributes(): string[] {
    return [
      'view',
      'mode',
      'locale',
      'week-starts-on',
      'min-date',
      'max-date',
      'initial-date',
      'show-week-numbers',
      'show-view-switcher',
    ];
  }

  private engine: CalendarEngine;
  private container: HTMLDivElement | null = null;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super();
    this.engine = new CalendarEngine({
      onChange: (value) => {
        this.dispatchEvent(new CustomEvent('dj-change', { detail: value, bubbles: true, composed: true }));
      },
      onViewChange: (view) => {
        this.dispatchEvent(new CustomEvent('dj-view-change', { detail: view, bubbles: true, composed: true }));
      },
      onDateClick: (date, events) => {
        this.dispatchEvent(
          new CustomEvent('dj-date-click', { detail: { date, events }, bubbles: true, composed: true })
        );
      },
      onEventClick: (event) => {
        this.dispatchEvent(new CustomEvent('dj-event-click', { detail: event, bubbles: true, composed: true }));
      },
      onNavigate: (activeDate) => {
        this.dispatchEvent(
          new CustomEvent('dj-navigate', { detail: activeDate, bubbles: true, composed: true })
        );
      },
    });
  }

  public connectedCallback(): void {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = SHADOW_BASE_STYLES;
      this.container = document.createElement('div');
      shadow.append(style, this.container);
    }

    this.syncAttributes();
    this.unsubscribe = this.engine.subscribe((snapshot) => {
      if (this.container) {
        renderCalendarDOM(this.container, this.engine, snapshot, {
          showViewSwitcher: this.getAttribute('show-view-switcher') !== 'false',
        });
      }
    });

    if (this.container) {
      renderCalendarDOM(this.container, this.engine, this.engine.getSnapshot(), {
        showViewSwitcher: this.getAttribute('show-view-switcher') !== 'false',
      });
    }
  }

  public disconnectedCallback(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
  }

  public attributeChangedCallback(): void {
    this.syncAttributes();
  }

  public get events(): CalendarEvent[] {
    return this.engine.getSnapshot().events;
  }

  public set events(value: CalendarEvent[]) {
    this.engine.setEvents(value ?? []);
  }

  public get selected(): SelectionValue {
    return this.engine.getSnapshot().selected;
  }

  public set selected(value: SelectionValue) {
    this.engine.updateOptions({ selected: value });
  }

  public set options(value: Partial<CalendarOptions>) {
    this.engine.updateOptions(value);
  }

  public getEngine(): CalendarEngine {
    return this.engine;
  }

  private syncAttributes(): void {
    const view = this.getAttribute('view') as CalendarView | null;
    const mode = this.getAttribute('mode') as SelectionMode | null;
    const locale = this.getAttribute('locale');
    const weekStartsOnAttr = this.getAttribute('week-starts-on');
    const minDate = this.getAttribute('min-date');
    const maxDate = this.getAttribute('max-date');
    const initialDate = this.getAttribute('initial-date');
    const showWeekNumbers = this.hasAttribute('show-week-numbers');

    const patch: Partial<CalendarOptions> = {};
    if (view) patch.view = view;
    if (mode) patch.mode = mode;
    if (locale) patch.locale = locale;
    if (weekStartsOnAttr !== null) {
      const parsed = Number(weekStartsOnAttr);
      if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 6) {
        patch.weekStartsOn = parsed as WeekdayIndex;
      }
    }
    if (minDate) patch.minDate = minDate;
    if (maxDate) patch.maxDate = maxDate;
    if (initialDate) patch.initialDate = initialDate;
    if (this.hasAttribute('show-week-numbers')) {
      patch.showWeekNumbers = showWeekNumbers;
    }

    this.engine.updateOptions(patch);
  }
}

export function registerDjCalendarElement(tagName = 'dj-calendar'): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, DjCalendarElement);
  }
}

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
.dj-cal-schedule-header-week { grid-template-columns: 60px repeat(7, minmax(0, 1fr)); }
.dj-cal-schedule-header-day { grid-template-columns: 60px minmax(0, 1fr); }
.dj-cal-schedule-day-head { padding: 8px 6px; text-align: center; font-size: 0.8rem; font-weight: 600; border-left: 1px solid var(--dj-cal-border); cursor: pointer; }
.dj-cal-allday-row { display: grid; border-bottom: 1px solid var(--dj-cal-border); }
.dj-cal-allday-label { font-size: 0.7rem; color: var(--dj-cal-muted); padding: 6px; display: flex; align-items: center; justify-content: flex-end; }
.dj-cal-allday-cell { border-left: 1px solid var(--dj-cal-border); padding: 4px; display: flex; flex-direction: column; gap: 2px; min-height: 28px; }
.dj-cal-time-body { display: grid; position: relative; max-height: 520px; overflow-y: auto; }
.dj-cal-time-body-week { grid-template-columns: 60px repeat(7, minmax(0, 1fr)); }
.dj-cal-time-body-day { grid-template-columns: 60px minmax(0, 1fr); }
.dj-cal-time-gutter { display: flex; flex-direction: column; }
.dj-cal-time-label { height: 48px; padding: 2px 6px 0 0; text-align: right; font-size: 0.7rem; color: var(--dj-cal-muted); }
.dj-cal-time-col { position: relative; border-left: 1px solid var(--dj-cal-border); }
.dj-cal-hour-slot { height: 48px; border-bottom: 1px solid var(--dj-cal-border); }
.dj-cal-timed-event { position: absolute; padding: 3px 6px; border-radius: 4px; background: var(--dj-cal-event-bg); color: var(--dj-cal-event-fg); font-size: 0.74rem; line-height: 1.2; overflow: hidden; cursor: pointer; border: 1px solid rgba(255,255,255,0.25); z-index: 1; }
.dj-cal-timed-event-title { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dj-cal-timed-event-time { font-size: 0.68rem; opacity: 0.9; }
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

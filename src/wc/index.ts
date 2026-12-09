import { CalendarEngine } from '../core/calendar';
import type { CalendarOptions } from '../core/types';
import { DjCalendarElement, registerDjCalendarElement } from './dj-calendar-element';
import { renderCalendarDOM, type RenderOptions } from './renderer';

export { DjCalendarElement, registerDjCalendarElement };
export { renderCalendarDOM };
export type { RenderOptions };

export interface MountedCalendar {
  engine: CalendarEngine;
  update: (options: Partial<CalendarOptions>) => void;
  destroy: () => void;
}

/**
 * Imperatively mount a calendar into any DOM container (Vanilla JS, Vue, Svelte, Angular, etc.).
 */
export function mountCalendar(
  container: HTMLElement,
  options: CalendarOptions & RenderOptions = {}
): MountedCalendar {
  const {
    showViewSwitcher,
    showInspector,
    showFreeSlots,
    showExportICS,
    maxEventsPerDay,
    ...calendarOptions
  } = options;
  const engine = new CalendarEngine(calendarOptions);
  const renderOpts: RenderOptions = {
    showViewSwitcher,
    showInspector,
    showFreeSlots,
    showExportICS,
    maxEventsPerDay,
  };

  const render = () => {
    renderCalendarDOM(container, engine, engine.getSnapshot(), renderOpts);
  };

  const unsubscribe = engine.subscribe(render);
  render();

  return {
    engine,
    update: (nextOptions: Partial<CalendarOptions>) => {
      engine.updateOptions(nextOptions);
    },
    destroy: () => {
      unsubscribe();
      container.innerHTML = '';
    },
  };
}

// Auto-register <dj-calendar> when imported in a browser environment
registerDjCalendarElement();

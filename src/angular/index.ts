import { CalendarEngine, type CalendarListener } from '../core/calendar';
import type {
  CalendarEvent,
  CalendarOptions,
  CalendarSnapshot,
  CalendarView,
  EventConflict,
  FindFreeSlotsOptions,
  FreeSlot,
  NaturalCommandResult,
  NormalizedEvent,
} from '../core/types';
import {
  DjCalendarElement,
  registerDjCalendarElement,
} from '../wc/dj-calendar-element';
import { mountCalendar, type MountedCalendar } from '../wc/index';
import type { RenderOptions } from '../wc/renderer';

export const DJ_CALENDAR_TAG = 'dj-calendar';

export { DjCalendarElement, mountCalendar, registerDjCalendarElement };
export type { MountedCalendar, RenderOptions };

/**
 * Angular-friendly lifecycle controller for dj-calendar.
 * Works safely with Angular AOT/SSR without requiring ng-packagr partial compilation.
 *
 * Usage in an Angular standalone component:
 * - Call `controller.mount(this.hostRef.nativeElement, options)` in `ngAfterViewInit`
 * - Call `controller.update(options)` in `ngOnChanges`
 * - Call `controller.destroy()` in `ngOnDestroy`
 */
export class DjCalendarController {
  private mounted: MountedCalendar | null = null;
  private engine: CalendarEngine;

  constructor(options: CalendarOptions = {}) {
    this.engine = new CalendarEngine(options);
  }

  public mount(container: HTMLElement, options: CalendarOptions & RenderOptions = {}): void {
    this.destroy();
    this.mounted = mountCalendar(container, options);
    this.engine = this.mounted.engine;
  }

  public update(options: Partial<CalendarOptions>): void {
    if (this.mounted) {
      this.mounted.update(options);
    } else {
      this.engine.updateOptions(options);
    }
  }

  public destroy(): void {
    this.mounted?.destroy();
    this.mounted = null;
  }

  public getSnapshot(): CalendarSnapshot {
    return this.engine.getSnapshot();
  }

  public subscribe(listener: CalendarListener): () => void {
    return this.engine.subscribe(listener);
  }

  public next(): void {
    this.engine.next();
  }

  public prev(): void {
    this.engine.prev();
  }

  public today(): void {
    this.engine.today();
  }

  public goToDate(date: Date | string): void {
    this.engine.goToDate(date);
  }

  public setView(view: CalendarView): void {
    this.engine.setView(view);
  }

  public selectDate(date: Date | string): void {
    this.engine.selectDate(date);
  }

  public setEvents(events: CalendarEvent[]): void {
    this.engine.setEvents(events);
  }

  public addEvent(event: CalendarEvent): void {
    this.engine.addEvent(event);
  }

  public updateEvent(id: string, patch: Partial<CalendarEvent>): void {
    this.engine.updateEvent(id, patch);
  }

  public removeEvent(id: string): void {
    this.engine.removeEvent(id);
  }

  public clearSelection(): void {
    this.engine.clearSelection();
  }

  public getEventsForDate(date: Date): NormalizedEvent[] {
    return this.engine.getEventsForDate(date);
  }

  public getEventsForRange(start: Date | string, end: Date | string): NormalizedEvent[] {
    return this.engine.getEventsForRange(start, end);
  }

  public runCommand(input: string): NaturalCommandResult {
    return this.engine.runCommand(input);
  }

  public detectConflicts(date?: Date | string): EventConflict[] {
    return this.engine.detectConflicts(date);
  }

  public findFreeSlots(
    date: Date | string,
    durationMinutes = 30,
    options?: FindFreeSlotsOptions
  ): FreeSlot[] {
    return this.engine.findFreeSlots(date, durationMinutes, options);
  }

  public exportICS(calendarName?: string): string {
    return this.engine.exportICS(calendarName);
  }

  public importICS(icsText: string, replace = false): CalendarEvent[] {
    return this.engine.importICS(icsText, replace);
  }

  public getEngine(): CalendarEngine {
    return this.engine;
  }
}

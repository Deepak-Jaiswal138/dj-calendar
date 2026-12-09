import { useEffect, useRef, useSyncExternalStore } from 'react';
import { CalendarEngine } from '../core/calendar';
import type {
  CalendarEvent,
  CalendarOptions,
  CalendarSnapshot,
  CalendarView,
  EventConflict,
  FindFreeSlotsOptions,
  FreeSlot,
  NaturalCommandResult,
} from '../core/types';

export interface UseCalendarReturn {
  engine: CalendarEngine;
  snapshot: CalendarSnapshot;
  next: () => void;
  prev: () => void;
  today: () => void;
  goToDate: (date: Date | string) => void;
  setView: (view: CalendarView) => void;
  selectDate: (date: Date | string) => void;
  clearSelection: () => void;
  setEvents: (events: CalendarEvent[]) => void;
  addEvent: (event: CalendarEvent) => void;
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  removeEvent: (id: string) => void;
  runCommand: (input: string) => NaturalCommandResult;
  detectConflicts: (date?: Date | string) => EventConflict[];
  findFreeSlots: (date: Date | string, durationMinutes?: number, options?: FindFreeSlotsOptions) => FreeSlot[];
  exportICS: (calendarName?: string) => string;
  importICS: (icsText: string, replace?: boolean) => CalendarEvent[];
}

export function useCalendar(options: CalendarOptions = {}): UseCalendarReturn {
  const engineRef = useRef<CalendarEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new CalendarEngine(options);
  }
  const engine = engineRef.current;

  useEffect(() => {
    engine.updateOptions(options);
  });

  const snapshot = useSyncExternalStore(
    (onStoreChange) => engine.subscribe(onStoreChange),
    () => engine.getSnapshot(),
    () => engine.getSnapshot()
  );

  return {
    engine,
    snapshot,
    next: () => engine.next(),
    prev: () => engine.prev(),
    today: () => engine.today(),
    goToDate: (date) => engine.goToDate(date),
    setView: (view) => engine.setView(view),
    selectDate: (date) => engine.selectDate(date),
    clearSelection: () => engine.clearSelection(),
    setEvents: (events) => engine.setEvents(events),
    addEvent: (event) => engine.addEvent(event),
    updateEvent: (id, patch) => engine.updateEvent(id, patch),
    removeEvent: (id) => engine.removeEvent(id),
    runCommand: (input) => engine.runCommand(input),
    detectConflicts: (date) => engine.detectConflicts(date),
    findFreeSlots: (date, durationMinutes, opts) => engine.findFreeSlots(date, durationMinutes, opts),
    exportICS: (name) => engine.exportICS(name),
    importICS: (icsText, replace) => engine.importICS(icsText, replace),
  };
}

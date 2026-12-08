# Angular Guide

`dj-calendar/angular` is designed to be 100% compatible with Angular AOT compilation, standalone components, and Angular SSR.

## Option 1: `DjCalendarController` (Recommended)

1. Import `dj-calendar/styles.css` in your global `styles.css` (or `angular.json` `styles` array):

```css
@import 'dj-calendar/styles.css';
```

2. Mount `DjCalendarController` in your standalone component:

```ts
import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  EventEmitter,
  ViewChild,
} from '@angular/core';
import { DjCalendarController } from 'dj-calendar/angular';
import type { CalendarEvent, CalendarView, SelectionValue } from 'dj-calendar';

@Component({
  selector: 'app-calendar',
  standalone: true,
  template: `<div #host></div>`,
})
export class CalendarComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('host', { static: true }) host!: ElementRef<HTMLElement>;

  @Input() view: CalendarView = 'month';
  @Input() events: CalendarEvent[] = [];
  @Output() dateChange = new EventEmitter<SelectionValue>();

  private controller = new DjCalendarController();

  ngAfterViewInit(): void {
    this.controller.mount(this.host.nativeElement, {
      view: this.view,
      events: this.events,
      onChange: (value) => this.dateChange.emit(value),
    });
  }

  ngOnChanges(): void {
    this.controller.update({
      view: this.view,
      events: this.events,
    });
  }

  ngOnDestroy(): void {
    this.controller.destroy();
  }
}
```

---

## Option 2: `<dj-calendar>` Web Component

Because `<dj-calendar>` uses Shadow DOM, you don't even need to import `styles.css` globally.

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import 'dj-calendar/wc';
import type { CalendarEvent } from 'dj-calendar';

@Component({
  selector: 'app-wc-calendar',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <dj-calendar
      view="month"
      mode="range"
      [events]="events"
      (dj-change)="onChange($event)"
    ></dj-calendar>
  `,
})
export class WcCalendarComponent {
  events: CalendarEvent[] = [
    { id: '1', title: 'Planning', start: '2026-12-11T10:00:00' },
  ];

  onChange(event: Event): void {
    console.log('Selection:', (event as CustomEvent).detail);
  }
}
```

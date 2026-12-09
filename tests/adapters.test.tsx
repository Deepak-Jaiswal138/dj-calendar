import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { DjCalendar } from '../src/react';
import { DjCalendarController } from '../src/angular';
import { mountCalendar, registerDjCalendarElement } from '../src/wc';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

describe('React DjCalendar', () => {
  it('renders month view, handles date selection and view switching', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const onChange = vi.fn();
    const root = createRoot(container);

    act(() => {
      root.render(
        <DjCalendar
          initialDate="2026-12-01"
          onChange={onChange}
          events={[
            {
              id: 'ev1',
              title: 'Launch Day',
              start: '2026-12-15',
              allDay: true,
            },
          ]}
        />
      );
    });

    expect(container.textContent).toContain('December 2026');
    expect(container.textContent).toContain('Launch Day');

    const dayBtn = container.querySelector('[data-date="2026-12-15"]') as HTMLButtonElement;
    expect(dayBtn).toBeTruthy();

    act(() => {
      dayBtn.click();
    });

    expect(onChange).toHaveBeenCalledTimes(1);

    const weekTab = Array.from(container.querySelectorAll('[role="tab"]')).find(
      (el) => el.textContent === 'Week'
    ) as HTMLButtonElement;

    act(() => {
      weekTab.click();
    });

    expect(container.querySelector('.dj-cal-schedule')).toBeTruthy();

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('handles more than 10 events on a single date with clickable +N more popover', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    const manyEvents = Array.from({ length: 12 }, (_, i) => ({
      id: `ev-${i + 1}`,
      title: `Event ${i + 1}`,
      start: `2026-12-09T${String(8 + (i % 9)).padStart(2, '0')}:00:00`,
      end: `2026-12-09T${String(8 + (i % 9)).padStart(2, '0')}:30:00`,
    }));

    act(() => {
      root.render(<DjCalendar initialDate="2026-12-09" events={manyEvents} />);
    });

    const moreBtn = container.querySelector('.dj-cal-event-more') as HTMLElement;
    expect(moreBtn).toBeTruthy();
    expect(moreBtn.textContent).toBe('+9 more');

    act(() => {
      moreBtn.click();
    });

    const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    expect(dialog.querySelectorAll('.dj-cal-event-list-item')).toHaveLength(12);

    // Switch to Week view and verify concurrent timed event overflow clustering
    const closeBtn = dialog.querySelector('[aria-label="Close events dialog"]') as HTMLButtonElement;
    act(() => {
      closeBtn.click();
    });

    const concurrentEvents = Array.from({ length: 8 }, (_, i) => ({
      id: `conc-${i + 1}`,
      title: `Concurrent ${i + 1}`,
      start: '2026-12-09T09:00:00',
      end: '2026-12-09T10:00:00',
    }));

    act(() => {
      root.render(
        <DjCalendar initialDate="2026-12-09" view="week" events={concurrentEvents} />
      );
    });

    const overflowBtn = container.querySelector('.dj-cal-timed-overflow') as HTMLButtonElement;
    expect(overflowBtn).toBeTruthy();
    expect(overflowBtn.textContent).toBe('+6 more');

    act(() => {
      overflowBtn.click();
    });

    const weekDialog = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(weekDialog).toBeTruthy();
    expect(weekDialog.querySelectorAll('.dj-cal-event-list-item')).toHaveLength(8);

    act(() => {
      root.unmount();
    });
    container.remove();
  });
});

describe('Web Component <dj-calendar>', () => {
  it('registers custom element and emits dj-change on date click', () => {
    registerDjCalendarElement();
    const el = document.createElement('dj-calendar') as HTMLElement & {
      events: unknown[];
    };
    el.setAttribute('initial-date', '2026-12-01');
    el.setAttribute('mode', 'single');

    const onChange = vi.fn();
    el.addEventListener('dj-change', onChange);

    document.body.appendChild(el);

    const shadow = el.shadowRoot!;
    expect(shadow).toBeTruthy();
    expect(shadow.textContent).toContain('December 2026');

    const dayBtn = shadow.querySelector('[data-date="2026-12-10"]') as HTMLButtonElement;
    dayBtn.click();
    expect(onChange).toHaveBeenCalledTimes(1);

    el.remove();
  });
});

describe('Vanilla mountCalendar & Angular DjCalendarController', () => {
  it('mounts, updates, and destroys cleanly', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    const mounted = mountCalendar(host, { initialDate: '2026-12-01' });
    expect(host.textContent).toContain('December 2026');

    mounted.update({ view: 'year' });
    expect(host.textContent).toContain('January');

    mounted.destroy();
    expect(host.innerHTML).toBe('');

    const controller = new DjCalendarController();
    controller.mount(host, {
      initialDate: '2026-12-09',
      view: 'gantt',
      ganttDays: 14,
      events: [
        {
          id: 'g1',
          title: 'Angular Gantt Task',
          group: 'Platform',
          start: '2026-12-08',
          end: '2026-12-12',
          allDay: true,
          progress: 75,
        },
      ],
    });
    expect(host.querySelector('.dj-cal-gantt')).toBeTruthy();
    expect(host.textContent).toContain('Platform');
    expect(host.textContent).toContain('Angular Gantt Task · 75%');
    expect(controller.exportICS('ng')).toContain('SUMMARY:Angular Gantt Task');

    controller.runCommand('view month');
    expect(host.querySelector('.dj-cal-inspector')).toBeTruthy();
    expect(controller.findFreeSlots('2026-12-09', 60).length).toBeGreaterThan(0);

    controller.destroy();
    host.remove();
  });
});

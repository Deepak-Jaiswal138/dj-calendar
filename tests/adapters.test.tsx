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
    controller.mount(host, { initialDate: '2026-12-01' });
    expect(host.textContent).toContain('December 2026');
    controller.destroy();
    host.remove();
  });
});

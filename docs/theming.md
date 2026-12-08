# Theming & CSS Custom Properties

Import the default theme:

```ts
import 'dj-calendar/styles.css';
```

## Dark Mode

- **Light DOM**: Add `.dj-cal-dark` to the calendar or `[data-theme="dark"]` to an ancestor element.
- **Web Component**: Add `theme="dark"` attribute: `<dj-calendar theme="dark"></dj-calendar>`.

## CSS Custom Properties

Override any of these variables on `:root`, `.dj-cal`, or `dj-calendar`:

```css
:root,
dj-calendar {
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
  --dj-cal-font: system-ui, -apple-system, sans-serif;
}
```

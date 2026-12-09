import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { DjCalendar, useCalendar } from '../react';

function SmartSchedulerDemo() {
  const { snapshot, runCommand, detectConflicts, findFreeSlots, exportICS } = useCalendar({
    initialDate: '2026-12-09',
    view: 'month',
    showCommandBar: true,
    showBusynessHeatmap: true,
    events: [
      {
        id: 'a',
        title: 'Architecture Sync',
        start: '2026-12-09T10:00:00',
        end: '2026-12-09T11:30:00',
        color: '#2563eb',
      },
      {
        id: 'b',
        title: '1:1 Check-in',
        start: '2026-12-09T11:00:00',
        end: '2026-12-09T12:00:00',
        color: '#dc2626',
      },
    ],
  });

  const [output, setOutput] = useState<string>('');

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="dj-cal-btn"
          onClick={() => {
            const conflicts = detectConflicts('2026-12-09');
            setOutput(
              conflicts.length
                ? `Found ${conflicts.length} conflict(s): ${conflicts.map((c) => `${c.a.title} vs ${c.b.title} (${c.overlapMinutes}m)`).join(', ')}`
                : 'No conflicts on 2026-12-09'
            );
          }}
        >
          Detect Conflicts (Dec 9)
        </button>
        <button
          type="button"
          className="dj-cal-btn"
          onClick={() => {
            const slots = findFreeSlots('2026-12-09', 60, { workStartHour: 9, workEndHour: 17 });
            setOutput(
              `Free 60m+ slots on Dec 9:\n` +
                slots
                  .map(
                    (s) =>
                      `• ${s.start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – ${s.end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (${s.durationMinutes}m)`
                  )
                  .join('\n')
            );
          }}
        >
          Find Free Slots (Dec 9)
        </button>
        <button
          type="button"
          className="dj-cal-btn"
          onClick={() => setOutput(exportICS('dj-calendar-demo'))}
        >
          Export .ics
        </button>
        <button
          type="button"
          className="dj-cal-btn"
          onClick={() => {
            const res = runCommand('add Coffee Chat tomorrow 3pm for 30m');
            setOutput(res.message);
          }}
        >
          Quick Command: Add Tomorrow 3pm
        </button>
      </div>

      {output && (
        <pre
          style={{
            margin: 0,
            padding: 12,
            borderRadius: 8,
            background: '#0f172a',
            color: '#e2e8f0',
            fontSize: 12,
            overflowX: 'auto',
          }}
        >
          {output}
        </pre>
      )}

      <DjCalendar
        initialDate="2026-12-09"
        events={snapshot.events}
        showBusynessHeatmap
        showCommandBar
      />
    </div>
  );
}

const meta: Meta = {
  title: 'dj-calendar/Smart Scheduler & ICS',
  component: SmartSchedulerDemo,
};

export default meta;
type Story = StoryObj;

export const InteractiveDemo: Story = {};

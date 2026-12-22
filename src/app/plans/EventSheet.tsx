import { useState } from 'react';
import { Icon, type IconName } from '../../components/Icon';
import { Btn, cx } from '../../components/kit';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { useEventPlans } from '../../data/hooks';
import { openEvent } from '../../platform/calendar';
import { isAndroid } from '../../platform/native';
import { calendarNote, fromEvent, type EventPlan } from '../../rules/calendar';
import { manyDays } from '../../rules/planTime';
import { PlanSheet } from './PlanSheet';
import { dateRange, planIcon, shortDate } from './planText';
import css from './plans.module.css';

/** The picture for an event without a scene. */
export const eventIcon = (p: EventPlan): IconName => (p.kind !== 'other' ? planIcon(p) : /\b(lunch|breakfast|coffee|tea|birthday|drinks)\b/i.test(p.title) ? 'party' : /^Work\b/.test(p.cal.calendar_name) ? 'work' : 'cal');

/** "Wed 23 Dec, 15:00 to 16:00" */
export const eventWhen = (p: EventPlan): string => {
  const days = manyDays(p) ? dateRange(p.start_date, p.end_date!) : shortDate(p.start_date);
  return p.time ? `${days}, ${p.time}${p.end_time ? ` to ${p.end_time}` : ''}` : manyDays(p) ? days : `${days}, all day`;
};

/** An event from the calendar: when and where, a way to the calendar, and "Make it a plan". Never a tick. */
export function EventSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const p = useEventPlans().find((e) => e.id === id);
  const [planning, setPlanning] = useState<EventPlan | null>(null);
  const [note, setNote] = useState<string | null>(null);
  if (planning) {
    const { title, start_date, end_date, time, end_time, place, kind, going_by, cal } = planning;
    return <PlanSheet open from={{ title, start_date, end_date, time, end_time: end_time ?? null, place, kind, going_by: going_by ?? null, calendar_event: fromEvent(cal) }} onClose={onClose} />;
  }
  if (!p) return null;
  return (
    <Sheet open title={p.title} onClose={onClose}>
      <ul className={css.about}>
        <li>
          <Icon name="clock" size={20} />
          {eventWhen(p)}
        </li>
        {p.place && (
          <li>
            <Icon name="pin" size={20} />
            {p.place}
          </li>
        )}
        <li>
          <Icon name="cal" size={20} />
          {calendarNote(p.cal)}
        </li>
      </ul>
      <div className={css.cardBtns}>
        <Btn onClick={() => setPlanning(p)}>Make it a plan</Btn>
        <Btn ghost onClick={async () => setNote((await openEvent(p.cal, p.start_date)) ? null : 'No calendar app answered.')}>
          Open in Calendar
        </Btn>
      </div>
      {note && (
        <p className={ui.faint} role="status">
          {note}
        </p>
      )}
      {!isAndroid() && <p className={cx(ui.faint, css.more)}>Changes are made in Google Calendar. Your phone brings them here.</p>}
    </Sheet>
  );
}

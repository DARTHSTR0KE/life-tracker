import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Btn, cx, TextLink } from '../../components/kit';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { useCalendars, useEventPlans, useSettings, useTodayKey } from '../../data/hooks';
import { openEvent } from '../../platform/calendar';
import { isAndroid } from '../../platform/native';
import { calendarNote, eventAt, eventLink, fromEvent, looksWork, type EventPlan } from '../../rules/calendar';
import { mins, until } from '../../rules/myDay';
import { MeetingAnswers } from '../day/MeetingAsk';
import { isMeeting, repeats, seriesOf } from '../../rules/meetings';
import { setTravel } from '../../data/meetingsRepo';
import { AddTask } from '../tasks/AddTask';
import { manyDays } from '../../rules/planTime';
import { TravelChips } from './TravelChips';
import { CalendarName } from './CalendarName';
import { dateRange, shortDate } from './planText';
import css from './plans.module.css';
import { span12, time12 } from '../../rules/clock12';

/** "Wed 23 Dec, 3:00 to 4:00 pm" */
export const eventWhen = (p: EventPlan): string => {
  const days = manyDays(p) ? dateRange(p.start_date, p.end_date!) : shortDate(p.start_date);
  return p.time ? `${days}, ${p.end_time ? span12(mins(p.time), mins(p.end_time)) : time12(p.time)}` : manyDays(p) ? days : `${days}, all day`;
};

/** An event from the calendar: when and where, a way to the calendar, and "Make it a task" or a plan. A meeting of today has its two answers. */
/** task: straight to "Make it a task". */
export function EventSheet({ id, task: atOnce, onClose }: { id: string; task?: boolean; onClose: () => void }) {
  const all = useEventPlans();
  const { travel } = useSettings();
  const p = all.find((e) => e.id === id);
  const navigate = useNavigate();
  const [tasking, setTasking] = useState<EventPlan | null>(atOnce ? (p ?? null) : null);
  const [note, setNote] = useState<string | null>(null);
  const today = useTodayKey();
  const calendars = useCalendars()?.calendars;
  const calendar = calendars?.find((c) => c.key === (p ?? tasking)?.cal.calendar);
  const work = calendar?.work ?? !!(p && looksWork(p.cal));
  /** The plan is made on its own page, with everything the event already says. */
  const makePlan = ({ title, start_date, end_date, time, end_time, place, kind, going_by, cal }: EventPlan) => {
    onClose();
    navigate('/us/plans/new', { state: { from: { title, start_date, end_date, time, end_time: end_time ?? null, place, kind, going_by: going_by ?? null, calendar_event: fromEvent(cal) } } });
  };
  if (tasking) {
    const { title, start_date, time, end_time, cal } = tasking;
    return (
      <AddTask
        start={{
          title,
          list: work ? 'work' : 'personal',
          when: start_date >= today ? { day: start_date, time } : undefined,
          minutes: time && end_time ? until(mins(time), mins(end_time)) : null,
          event: { link: eventLink(cal), at: eventAt(cal) },
        }}
        onClose={onClose}
      />
    );
  }
  if (!p) return null;
  const task = (
    <Btn key="task" ghost={!work} onClick={() => setTasking(p)}>
      Make it a task
    </Btn>
  );
  const plan = (
    <Btn key="plan" ghost={work} onClick={() => makePlan(p)}>
      Make it a plan
    </Btn>
  );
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
          {calendar ? <CalendarName c={calendar} /> : calendarNote(p.cal)}
        </li>
      </ul>
      {isMeeting(p.cal) && p.start_date === today && (
        <div className={css.meeting}>
          <MeetingAnswers p={p} onDone={onClose} />
        </div>
      )}
      {p.time && <TravelChips value={travel[seriesOf(p.cal)] ?? null} onChange={(min) => void setTravel(p.cal, min)} ask={`Time to get there${repeats(p.cal, all.map((e) => e.cal)) ? ', each time' : ''}`} />}
      <div className={css.cardBtns}>
        {work ? [task, plan] : [plan, task]}
      </div>
      <div className={css.openCal}>
        <TextLink quiet onClick={async () => setNote((await openEvent(p.cal, p.start_date)) ? null : 'No calendar app answered.')}>
          Open in Calendar
        </TextLink>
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

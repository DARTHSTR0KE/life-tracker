import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { cx } from '../components/kit';
import { PageHead } from '../components/PageHead';
import ui from '../components/ui.module.css';
import type { Task } from '../data/db';
import { type RouteStop } from '../rules/route';
import { say12 } from '../rules/clock12';
import { titleOn } from '../rules/specialDays';
import { usePicture } from '../scenes/backdrop';
import { useRoom } from '../scenes/room';
import { useWide } from '../theme/useWide';
import { HabitRow } from './Habits';
import { EventSheet } from './plans/EventSheet';
import { useOpenTask } from './tasks/useOneTask';
import { useDeck } from './useDeck';
import { AskSheet, CallRo } from './mentor/AppAsk';
import { useMentor } from './mentor/useMentor';
import { NowCard } from './day/NowCard';
import { usePlanned } from './day/usePlanner';
import { doneAround, endsOf } from '../rules/planner';
import { OWN_HOUR } from '../rules/ownHour';
import { shortDay, useDay, type Day } from './useDay';
import { usePictureNow } from './usePictureNow';
import { useSecretsOut } from './useSecretsOut';
import { useWishLine, useWrapOpens } from './year/useWrap';
import { WideToday } from './wide/WideToday';
import css from './today.module.css';

/** The room the cards of Today take on the phone, with the bar: the picture ends above them. */
const CARDS = 398;

/** Today: the thing that is on with one button, what comes next, and four small habits. */
export function TodayScreen() {
  const wide = useWide();
  const d = useDay();
  const sheets = useTodaySheets();
  useWrapOpens();
  return (
    <>
      {wide ? <WideToday d={d} sheets={sheets} /> : <PhoneToday d={d} sheets={sheets} />}
      {sheets.view}
    </>
  );
}

/** Under the date: a birthday today, then how much is left. On 1 January what he wished for. */
export function useUnderDate(d: Day): string {
  const wish = useWishLine(d.day);
  return [...d.others.map((o) => titleOn(o, d.day, d.partner)), wish ?? d.summary].join(wish ? '. ' : ', ');
}

function PhoneToday({ d, sheets }: { d: Day; sheets: ReturnType<typeof useTodaySheets> }) {
  const { cards, rows } = useDeck(d);
  const navigate = useNavigate();
  const plan = usePlanned(d);
  const m = useMentor();
  const ends = d.dateDay || d.away ? null : endsOf(plan).at;
  const done = ends === null ? '' : ends > plan.stop ? `${doneAround(ends)}, you wanted ${say12(plan.stop)}` : doneAround(ends);
  const below = useRef<HTMLDivElement>(null);
  usePicture(usePictureNow(d), { cards: useRoom(below, CARDS), secrets: useSecretsOut(d) });
  return (
    <div className={css.page}>
      <PageHead title={shortDay(d.day)} sub={useUnderDate(d)} points />
      <CallRo m={m} className={css.room} />
      <AskSheet m={m} />
      <div ref={below}>
        <NowCard d={d} cards={cards} sheets={sheets} />
        <section className={cx(ui.glass, css.today)} aria-label="What comes next">
          <button type="button" className={css.rows} onClick={() => navigate('/day')} aria-label={`Open my day. ${done && `${done}. `}${rows.map((r) => `${r.time}: ${r.title}`).join('. ')}`}>
            <span>
              {done && <span className={css.ends}>{done}</span>}
              {rows.map((r) => (
                <span key={r.id} className={css.row}>
                  <span>{r.time}</span>
                  <span className={ui.cut}>{r.title}</span>
                </span>
              ))}
            </span>
            <span className={css.more}>
              <Icon name="chev" size={18} />
            </span>
          </button>
          <div className={css.habits}>
            <HabitRow />
          </div>
        </section>
      </div>
    </div>
  );
}

/** What Today opens: a task, something new, a plan (each has its page), an event of the calendar. */
export function useTodaySheets() {
  const navigate = useNavigate();
  const openTask = useOpenTask();
  const openPlan = (p: { id: string }) => navigate(`/us/plan/${p.id.split(':')[0]}`);
  const [eventId, setEventId] = useState<string | null>(null);
  // His own hour is no event of a calendar: it leads to where he can stop it.
  const openEvent = (id: string) => (id === OWN_HOUR ? navigate('/me/why') : setEventId(id));
  return {
    openPlan,
    openTask,
    openEvent: openEvent,
    add: () => navigate('/tasks/new'),
    openStop: (s: RouteStop<Task>) => {
      if (s.kind === 'event') openEvent(s.id);
      else if (s.kind === 'lunch') navigate('/me/settings/day');
      else openPlan(s);
    },
    view: eventId && <EventSheet id={eventId} onClose={() => setEventId(null)} />,
  };
}


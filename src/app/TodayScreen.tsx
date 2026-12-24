import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Deck } from '../components/Deck';
import { Icon } from '../components/Icon';
import { cx } from '../components/kit';
import { PageHead } from '../components/PageHead';
import ui from '../components/ui.module.css';
import type { SpecialDay, Task } from '../data/db';
import { usePlans, useSpecialDays } from '../data/hooks';
import { type RouteStop } from '../rules/route';
import { titleOn } from '../rules/specialDays';
import { usePicture } from '../scenes/backdrop';
import { useRoom } from '../scenes/room';
import { useWide } from '../theme/useWide';
import { AddSheet } from './AddSheet';
import { HabitRow } from './Habits';
import { MovieSheet } from './MovieSheet';
import { EventSheet } from './plans/EventSheet';
import { PlanSheet } from './plans/PlanSheet';
import { TaskSheet } from './TaskSheet';
import { useDeck, useDeckActions } from './useDeck';
import { shortDay, useDay, type Day } from './useDay';
import { usePictureNow } from './usePictureNow';
import { WholeDaySheet } from './WholeDay';
import { WideToday } from './wide/WideToday';
import css from './today.module.css';

/** The room the cards of Today take on the phone, with the bar: the picture ends above them. */
const CARDS = 398;

/** Today: the thing that is on with one button, what comes next, and four small habits. */
export function TodayScreen() {
  const wide = useWide();
  const d = useDay();
  const sheets = useTodaySheets();
  return (
    <>
      {wide ? <WideToday d={d} sheets={sheets} /> : <PhoneToday d={d} sheets={sheets} />}
      {sheets.view}
    </>
  );
}

/** Under the date: a birthday today, then how much is left. */
export const underDate = (d: Day): string => [...d.others.map((o) => titleOn(o, d.day, d.partner)), d.summary].join(', ');

function PhoneToday({ d, sheets }: { d: Day; sheets: ReturnType<typeof useTodaySheets> }) {
  const { cards, rows } = useDeck(d);
  const { run, open, pointsOf } = useDeckActions(d, sheets);
  const [whole, setWhole] = useState(false);
  const below = useRef<HTMLDivElement>(null);
  usePicture(usePictureNow(d), { cards: useRoom(below, CARDS) });
  return (
    <div className={css.page}>
      <PageHead title={shortDay(d.day)} sub={underDate(d)} points />
      <div className={css.room} />
      <div ref={below}>
        <Deck cards={cards} onAct={run} onOpen={open} pointsOf={pointsOf} />
        <section className={cx(ui.glass, css.today)} aria-label="What comes next">
          <button type="button" className={css.rows} onClick={() => setWhole(true)} aria-label={`See the whole day. ${rows.map((r) => `${r.time}: ${r.title}`).join('. ')}`}>
            <span>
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
      {whole && <WholeDaySheet d={d} sheets={sheets} onClose={() => setWhole(false)} />}
    </div>
  );
}

/** The sheets Today opens: a task, something new, a plan, movie night. Date days have their page. */
export function useTodaySheets() {
  const navigate = useNavigate();
  const [taskId, setTaskId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [movie, setMovie] = useState<SpecialDay | null>(null);
  const plans = usePlans();
  // Always the plan as it is saved: a weekly one shows up with the day it is on.
  const [planId, setPlanId] = useState<string | null>(null);
  const plan = plans.find((p) => p.id === planId);
  const specialDays = useSpecialDays();
  const [eventId, setEventId] = useState<string | null>(null);
  return {
    openPlan: (p: { id: string }) => setPlanId(p.id),
    openTask: setTaskId,
    openEvent: setEventId,
    add: () => setAdding(true),
    openStop: (s: RouteStop<Task>) => {
      if (s.kind === 'movie') setMovie(specialDays.find((x) => x.id === s.id) ?? null);
      else if (s.kind === 'date') navigate(`/us/days/${s.id.split(':')[0]}/plan`);
      else if (s.kind === 'event') setEventId(s.id);
      else if (s.kind === 'lunch') navigate('/me/settings/day');
      else setPlanId(s.id);
    },
    view: (
      <>
        <TaskSheet taskId={taskId} onClose={() => setTaskId(null)} />
        {adding && <AddSheet onClose={() => setAdding(false)} />}
        {plan && <PlanSheet open plan={plan} onClose={() => setPlanId(null)} />}
        {eventId && <EventSheet id={eventId} onClose={() => setEventId(null)} />}
        {movie && <MovieSheet day={movie} onClose={() => setMovie(null)} />}
      </>
    ),
  };
}


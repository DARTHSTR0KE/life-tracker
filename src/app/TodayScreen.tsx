import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { cx, Heading } from '../components/kit';
import ui from '../components/ui.module.css';
import type { SpecialDay, Task } from '../data/db';
import { findSecret } from '../data/secretsRepo';
import { useBalances, useStreakInfo } from '../data/hooks';
import { wrapUpTime, type RouteStop } from '../rules/route';
import { daysBetween } from '../rules/day';
import { titleOn } from '../rules/specialDays';
import { useVocab } from '../theme/themeStore';
import { useWide } from '../theme/useWide';
import { DayRoute } from './DayRoute';
import { HabitRow } from './Habits';
import { NoStepsNotice } from './NoStepsNotice';
import { useFeedback } from './feedback';
import { MovieSheet } from './MovieSheet';
import { NewTaskSheet } from './NewTaskSheet';
import { ClearDateDay } from './ClearDateDay';
import { offerPlan, PlanDaySheet } from './PlanDay';
import { clearReminder, RoSays, useReminderDue } from './RoSays';
import { TaskSheet } from './TaskSheet';
import { MOMENT_WORDS, useCuteMoment } from './useCuteMoment';
import { shortDay, useDay, type Day } from './useDay';
import { useUs } from './us/useUs';
import { useWorld } from './useWorld';
import { WorldScene } from './WorldScene';
import { WideToday } from './wide/WideToday';
import css from './today.module.css';

/** Today: what is now, in the world, with the day as a route below it. */
export function TodayScreen() {
  const v = useVocab();
  const wide = useWide();
  const d = useDay();
  const world = useWorld();
  const { pts, loading } = useBalances();
  const { doneCount } = useStreakInfo(d.day);
  const moment = useFeedback((s) => s.moment);
  const due = useReminderDue(d.now);
  const [asked, setAsked] = useState(false);
  // "Plan the day" from the laptop's link opens here on the phone.
  const [planning, setPlanning] = useState(useLocation().state === 'plan');
  const cute = useCuteMoment({ dateDay: !!d.dateDay, movieNight: !!d.movie, blocked: !!moment || asked, habitsDone: doneCount });
  const sheets = useTodaySheets(d);

  /** Two of the secrets are about him: the first tap finds one, after that he answers as always. */
  const tapRo = async () => {
    const secret = ['dressed_up', 'upside_down'].find((c) => world.activity === 'walk' && world.out.has(c));
    if (secret && (await findSecret(secret))) return useFeedback.getState().showSecret(secret, true);
    setAsked(!asked);
  };

  if (wide) return <WideToday d={d} world={world} sheets={sheets} />;
  return (
    <>
      <header className={css.scene}>
        <WorldScene world={world} activity={cute.moment ? 'visit' : undefined} />
        <div className={ui.scrim} />
        <button type="button" className={css.ro} onClick={() => (cute.moment ? cute.skip() : void tapRo())} aria-label={`${v.characterName}: what now?`} />
        <div className={css.head}>
          <Heading as="h1" size="screen" className={ui.shade}>
            {shortDay(d.day)}
          </Heading>
          <p className={ui.shade}>{cute.moment ? MOMENT_WORDS[cute.moment] : d.summary}</p>
          {d.others.length > 0 && <p className={ui.shade}>{d.others.map((o) => titleOn(o, d.day, d.partner)).join(', ')}</p>}
        </div>
        <Link to="/me" className={css.points} style={loading ? { visibility: 'hidden' } : undefined} aria-label={`${pts.toLocaleString('en-IN')} ${v.pointsLong}. Points, streak and treats`}>
          <span>{pts.toLocaleString('en-IN')}</span>
        </Link>
      </header>
      <DayRoute
        d={d}
        onOpenTask={sheets.openTask}
        onOpenStop={sheets.openStop}
        onAdd={sheets.add}
        top={
          <>
            <HabitRow />
            <NoStepsNotice />
            <RoSays
              d={d}
              asked={asked || due}
              onClose={() => {
                setAsked(false);
                clearReminder();
              }}
              onPlan={!d.dateDay && offerPlan(d) ? () => setPlanning(true) : undefined}
            />
            {d.dateDay && <ClearDateDay d={d} />}
          </>
        }
        after={
          <>
            <SoonRow today={d.day} />
            {wrapUpTime(d.clockMin, d.settings.rolloverMin) && (
              <Link to="/goodnight" className={css.stop} data-stop="next">
                <span className={ui.grow}>Wrap up the day</span>
                <Icon name="moon" size={18} />
              </Link>
            )}
          </>
        }
      />
      <button type="button" className={css.fab} onClick={sheets.add} aria-label={v.newTask}>
        <Icon name="plus" size={26} weight={2.8} />
      </button>
      {sheets.view}
      {planning && <PlanDaySheet onClose={() => setPlanning(false)} />}
    </>
  );
}

/** The next thing for the two of you, when it is this week. */
function SoonRow({ today }: { today: string }) {
  const { coming } = useUs();
  const soon = coming.find((r) => r.date > today);
  const n = soon ? daysBetween(today, soon.date) : 0;
  if (!soon || n > 7) return null;
  return (
    <Link to="/us" className={css.stop} data-stop="next">
      <span className={cx(ui.grow, ui.cut)}>{soon.title}</span>
      <span className={css.time}>{n === 1 ? 'tomorrow' : `in ${n} days`}</span>
    </Link>
  );
}

/** The sheets Today opens: a task, a new task, movie night. Plans and date days have their page. */
export function useTodaySheets(d: Day) {
  const navigate = useNavigate();
  const [taskId, setTaskId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [movie, setMovie] = useState<SpecialDay | null>(null);
  return {
    openTask: setTaskId,
    add: () => setAdding(true),
    openStop: (s: RouteStop<Task>) => {
      if (s.kind === 'movie') setMovie(d.movie);
      else if (s.kind === 'date' && d.dateDay) navigate(`/us/days/${d.dateDay.id}/plan`);
      else navigate('/us/plans');
    },
    view: (
      <>
        <TaskSheet taskId={taskId} onClose={() => setTaskId(null)} />
        {adding && <NewTaskSheet onClose={() => setAdding(false)} />}
        {movie && <MovieSheet day={movie} onClose={() => setMovie(null)} />}
      </>
    ),
  };
}


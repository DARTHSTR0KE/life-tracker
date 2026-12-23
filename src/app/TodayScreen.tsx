import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { cx, Heading } from '../components/kit';
import ui from '../components/ui.module.css';
import type { Plan, SpecialDay, Task } from '../data/db';
import { findSecret } from '../data/secretsRepo';
import { useBalances, usePlans, useSpecialDays, useStreakInfo } from '../data/hooks';
import { ruleOf } from '../data/settings';
import { nextLine, shortName } from '../rules/planTime';
import { type RouteStop } from '../rules/route';
import { daysBetween } from '../rules/day';
import { titleOn } from '../rules/specialDays';
import { useVocab } from '../theme/themeStore';
import { useWide } from '../theme/useWide';
import { DayRoute } from './DayRoute';
import { HabitRow } from './Habits';
import { NoStepsNotice } from './NoStepsNotice';
import { MyDayAsk } from './settings/MyDayAsk';
import { useFeedback } from './feedback';
import { MovieSheet } from './MovieSheet';
import { AddSheet } from './AddSheet';
import { EventSheet } from './plans/EventSheet';
import { PlanCard } from './plans/PlanCard';
import { PlanSheet } from './plans/PlanSheet';
import { inDays } from './plans/planText';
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
  const { pts } = useBalances();
  const { doneCount } = useStreakInfo(d.day);
  const moment = useFeedback((s) => s.moment);
  const due = useReminderDue(d.now);
  const [asked, setAsked] = useState(false);
  // "Plan the day" from the laptop's link opens here on the phone.
  const [planning, setPlanning] = useState(useLocation().state === 'plan');
  const cute = useCuteMoment({ dateDay: !!d.dateDay, movieNight: !!d.movie, blocked: !!moment || asked, habitsDone: doneCount, world });
  const sheets = useTodaySheets();
  const plan = world.activity === 'plan' && !cute.moment;

  /** Two of the secrets are about him: the first tap finds one, after that he answers as always. */
  const tapRo = async () => {
    const secret = ['dressed_up', 'upside_down'].find((c) => world.activity === 'walk' && world.out.has(c));
    if (secret && (await findSecret(secret))) return useFeedback.getState().showSecret(secret, true);
    setAsked(!asked);
  };

  if (wide) return <WideToday d={d} world={world} sheets={sheets} />;
  return (
    <>
      <header className={cx(css.scene, plan && css.scenePlan)}>
        <WorldScene world={world} activity={cute.moment ? 'visit' : undefined} {...(plan ? { viewH: 480, top: -80 } : {})} />
        <div className={ui.scrim} />
        <button type="button" className={css.ro} onClick={() => (cute.moment ? cute.skip() : void tapRo())} aria-label={`${v.characterName}: what now?`} />
        <div className={css.head}>
          <Heading as="h1" size="screen" className={ui.shade}>
            {shortDay(d.day)}
          </Heading>
          <p className={ui.shade}>{cute.moment ? MOMENT_WORDS[cute.moment] : d.summary}</p>
          {d.others.length > 0 && <p className={ui.shade}>{d.others.map((o) => titleOn(o, d.day, d.partner)).join(', ')}</p>}
        </div>
        <Link to="/me" className={css.points} aria-label={`${pts.toLocaleString('en-IN')} ${v.pointsLong}. Points, streak and treats`}>
          <span>{pts.toLocaleString('en-IN')}</span>
        </Link>
      </header>
      <DayRoute
        d={d}
        onOpenTask={sheets.openTask}
        onOpenStop={sheets.openStop}
        onAdd={sheets.add}
        card={d.card && !d.dateDay ? <PlanCard m={d.card} now={d.now} onEdit={sheets.openPlan} /> : undefined}
        top={
          <>
            <MyDayAsk />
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
            <PlanLine d={d} onOpen={sheets.openPlan} />
            <SoonRow today={d.day} />
            {d.wrapUp && (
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

/** "Goa in 4 days": one quiet line up to a week before. */
function PlanLine({ d, onOpen }: { d: Day; onOpen: (p: Plan) => void }) {
  const line = nextLine(usePlans(), d.now, ruleOf(d.settings));
  if (!line || line.plan.id === d.card?.plan.id || d.afterMidnight.some((s) => s.id === line.plan.id)) return null;
  return (
    <button type="button" className={css.stop} data-stop="next" onClick={() => onOpen(line.plan)}>
      <span className={cx(ui.grow, ui.cut)}>{shortName(line.plan)}</span>
      <span className={css.time}>{inDays(line.inDays)}</span>
    </button>
  );
}

/** The next thing for the two of you, when it is this week. */
function SoonRow({ today }: { today: string }) {
  const { coming } = useUs();
  const soon = coming.find((r) => !!r.day && r.date > today);
  const n = soon ? daysBetween(today, soon.date) : 0;
  if (!soon || n > 7) return null;
  return (
    <Link to="/us" className={css.stop} data-stop="next">
      <span className={cx(ui.grow, ui.cut)}>{soon.title}</span>
      <span className={css.time}>{n === 1 ? 'tomorrow' : `in ${n} days`}</span>
    </Link>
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
    add: () => setAdding(true),
    openStop: (s: RouteStop<Task>) => {
      if (s.kind === 'movie') setMovie(specialDays.find((x) => x.id === s.id) ?? null);
      else if (s.kind === 'date') navigate(`/us/days/${s.id.split(':')[0]}/plan`);
      else if (s.kind === 'event') setEventId(s.id);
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


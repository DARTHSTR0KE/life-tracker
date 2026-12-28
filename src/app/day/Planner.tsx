// The planner with everything behind it: the same on Today of the laptop and on "Your day" of the phone.
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { cx, Btn, TextLink } from '../../components/kit';
import { NOTHING } from '../../data/outcome';
import { usePlans, useSettings } from '../../data/hooks';
import { ruleOf } from '../../data/settings';
import { daysBetween } from '../../rules/day';
import { LUNCH_ID } from '../../rules/planner';
import { nextLine, shortName } from '../../rules/planTime';
import ui from '../../components/ui.module.css';
import { useWide } from '../../theme/useWide';
import { ClearDateDay } from '../ClearDateDay';
import { useFeedback } from '../feedback';
import { FromBefore } from '../FromBefore';
import { NoStepsNotice } from '../NoStepsNotice';
import { inDays } from '../plans/planText';
import type { useTodaySheets } from '../TodayScreen';
import { useAddLine } from '../useAddLine';
import type { Day } from '../useDay';
import { useTaskActions } from '../useTaskActions';
import { useUs } from '../us/useUs';
import { DayPlan } from './DayPlan';
import { MeetingAsk } from './MeetingAsk';
import { TomorrowAsk } from './TomorrowAsk';
import { usePlanner, useTakeUp } from './usePlanner';
import css from './planner.module.css';
import { time12 } from '../../rules/clock12';

type Sheets = ReturnType<typeof useTodaySheets>;

export function Planner({ d, sheets, children }: { d: Day; sheets: Sheets; children?: ReactNode }) {
  const wide = useWide();
  const navigate = useNavigate();
  const { reduceMotion } = useSettings();
  const { plan, change, tomorrow } = usePlanner(d);
  const act = useTaskActions();
  const takeUp = useTakeUp(d);
  const line = useAddLine();
  const report = useFeedback((s) => s.report);
  const [ask, setAsk] = useState<{ meeting: string } | 'tomorrow' | null>(null);
  const still = reduceMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const openThing = (id: string) => {
    if (id === LUNCH_ID) navigate('/me/settings/day');
    else if (d.calendar.some((p) => p.id === id)) sheets.openEvent(id);
    else sheets.openPlan({ id });
  };
  return (
    <>
      <DayPlan
        plan={plan}
        wide={wide}
        still={still}
        calm={d.dateDay ? 'Work can wait today' : d.away ? 'The rest can wait' : undefined}
        onChange={change}
        onAdd={async (text, now) => {
          const got = await line.add(text, now ? 'now' : 'line');
          if (got) report(NOTHING, { undo: got.undo, text: got.say });
        }}
        onDone={(id) => {
          const t = d.tasks.find((x) => x.id === id);
          if (t) void act.done(t);
        }}
        onStart={(id) => void takeUp(id)}
        onOpen={sheets.openTask}
        onEvent={openThing}
        onMeeting={(meeting) => setAsk({ meeting })}
        onWait={() => setAsk('tomorrow')}
        end={<End d={d} sheets={sheets} />}
      >
        {children}
      </DayPlan>
      {ask === 'tomorrow' && <TomorrowAsk plan={plan} onMove={tomorrow} onClose={() => setAsk(null)} />}
      {ask && ask !== 'tomorrow' && <MeetingAsk id={ask.meeting} onClose={() => setAsk(null)} />}
    </>
  );
}

/** Under the three groups: what is from before, the bag, what comes soon, and the ends of a day. */
function End({ d, sheets }: { d: Day; sheets: Sheets }) {
  const navigate = useNavigate();
  return (
    <div className={css.end}>
      <FromBefore closed tasks={d.before} steps={d.steps} today={d.day} onOpen={sheets.openTask} className={css.before} />
      {d.card && !d.dateDay && <PlanRow d={d} sheets={sheets} />}
      <Coming d={d} sheets={sheets} />
      <NoStepsNotice />
      {d.dateDay && <ClearDateDay d={d} />}
      <div className={css.links}>
        {!d.dateDay && d.tasks.some((t) => t.status === 'open') && <TextLink to="/plan">Plan the day</TextLink>}
        <Btn ghost size="mid" icon="moon" onClick={() => navigate('/goodnight')}>
          Close the day
        </Btn>
      </div>
    </div>
  );
}

/** Today's plan, or tomorrow's while it is packed for: when he leaves, and the bag. */
function PlanRow({ d, sheets }: { d: Day; sheets: Sheets }) {
  const { plan, phase } = d.card!;
  const bag = plan.bag ?? [];
  const pack = bag.some((b) => !b.done) ? `Pack: ${bag.filter((b) => b.done).length} of ${bag.length}` : null;
  const leave = plan.leave_at && !plan.left_at ? `Leave the house at ${time12(plan.leave_at)}` : null;
  return (
    <button type="button" className={css.row} onClick={() => sheets.openPlan(plan)}>
      <span>
        {plan.title}
        <small>{[leave, pack].filter(Boolean).join(', ') || (phase === 'eve' ? 'Everything is packed' : 'Today')}</small>
      </span>
      <em>{phase === 'eve' ? 'tomorrow' : plan.time && time12(plan.time)}</em>
    </button>
  );
}

/** "Goa in 4 days", and the next thing for the two of them when it is this week. */
function Coming({ d, sheets }: { d: Day; sheets: Sheets }) {
  const navigate = useNavigate();
  const line = nextLine(usePlans(), d.now, ruleOf(d.settings));
  const { coming } = useUs();
  const soon = coming.find((r) => r.table === 'day' && r.date > d.day);
  const n = soon ? daysBetween(d.day, soon.date) : 0;
  const plan = line && line.plan.id !== d.card?.plan.id && !d.afterMidnight.some((s) => s.id === line.plan.id) ? line : null;
  return (
    <>
      {plan && (
        <button type="button" className={css.row} onClick={() => sheets.openPlan(plan.plan)}>
          <span className={cx(ui.cut)}>{shortName(plan.plan)}</span>
          <em>{inDays(plan.inDays)}</em>
        </button>
      )}
      {soon && n <= 7 && (
        <button type="button" className={css.row} onClick={() => navigate(`/us/plan/${soon.id}`)}>
          <span>{soon.title}</span>
          <em>{inDays(n)}</em>
        </button>
      )}
    </>
  );
}

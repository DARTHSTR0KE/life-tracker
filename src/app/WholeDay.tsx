// "See the whole day": everything of today as a list. Done, now, with a time, without one, what is
// from before, and closing the day.
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Btn, cx, Tick } from '../components/kit';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import type { Task } from '../data/db';
import { usePlans } from '../data/hooks';
import { ruleOf } from '../data/settings';
import { addDays, daysBetween } from '../rules/day';
import { nextLine, shortName } from '../rules/planTime';
import { lengthLabel, type RouteStop } from '../rules/route';
import { ClearDateDay } from './ClearDateDay';
import { FromBefore } from './FromBefore';
import { NoStepsNotice } from './NoStepsNotice';
import { inDays } from './plans/planText';
import type { useTodaySheets } from './TodayScreen';
import { useTaskActions } from './useTaskActions';
import { briefDay, fullDay, type Day } from './useDay';
import { useUs } from './us/useUs';
import { useWhenAsk } from './WhenSheet';
import css from './today.module.css';
import { time12 } from '../rules/clock12';

type Sheets = ReturnType<typeof useTodaySheets>;

export function WholeDaySheet({ d, sheets, onClose }: { d: Day; sheets: Sheets; onClose: () => void }) {
  return (
    <Sheet open title={fullDay(d.day)} onClose={onClose}>
      <WholeDay d={d} sheets={sheets} />
    </Sheet>
  );
}

function WholeDay({ d, sheets }: { d: Day; sheets: Sheets }) {
  const navigate = useNavigate();
  const { route } = d;
  const now = route.now;
  const timed = [...route.later];
  const nowTimed = !!now && now.plan_day === d.day && !!now.plan_time;
  const loose = route.whenever;
  const stop = (s: RouteStop<Task>) => <Stop key={s.id} s={s} sheets={sheets} />;
  return (
    <div className={css.list}>
      {now && <Stop s={{ id: now.id, kind: 'task', title: now.title, time: nowTimed ? now.plan_time! : null, task: now }} sheets={sheets} now />}
      {d.card && !d.dateDay && <PlanRow d={d} sheets={sheets} />}
      {timed.map(stop)}
      {loose.length > 0 && <p className={css.group}>No time yet</p>}
      {loose.map(stop)}
      {d.afterMidnight.length > 0 && <p className={css.group}>After midnight, {briefDay(addDays(d.day, 1))}</p>}
      {d.afterMidnight.map(stop)}
      {d.waits.length > 0 && <p className={css.group}>The rest can wait</p>}
      {d.waits.map((t) => stop({ id: t.id, kind: 'task', title: t.title, time: null, task: t }))}
      <FromBefore tasks={d.before} steps={d.steps} today={d.day} onOpen={sheets.openTask} />
      {route.done.length > 0 && <p className={css.group}>{route.done.length} done</p>}
      {route.done.map((t) => (
        <button key={t.id} type="button" className={cx(css.stop, css.done)} onClick={() => sheets.openTask(t.id)}>
          <Icon name="tick" size={20} />
          <span className={css.words}>{t.title}</span>
        </button>
      ))}
      <Coming d={d} sheets={sheets} />
      <NoStepsNotice />
      <div className={css.buttons}>
        {d.dateDay && <ClearDateDay d={d} />}
        {!d.dateDay && d.tasks.some((t) => t.status === 'open') && (
          <Btn ghost block onClick={() => navigate('/plan')}>
            Plan the day
          </Btn>
        )}
        <Btn ghost block icon="moon" onClick={() => navigate('/goodnight')}>
          Close the day
        </Btn>
      </div>
    </div>
  );
}

/** Today's plan, or tomorrow's while it is packed for. */
function PlanRow({ d, sheets }: { d: Day; sheets: Sheets }) {
  const { plan, phase } = d.card!;
  const bag = plan.bag ?? [];
  const pack = bag.length > 0 && bag.some((b) => !b.done) ? `Pack: ${bag.filter((b) => b.done).length} of ${bag.length}` : null;
  const leave = plan.leave_at && !plan.left_at ? `Leave the house at ${time12(plan.leave_at)}` : null;
  return (
    <button type="button" className={css.stop} onClick={() => sheets.openPlan(plan)}>
      <span className={css.words}>
        {plan.title}
        <span className={css.note}>{[leave, pack].filter(Boolean).join(', ') || (phase === 'eve' ? 'Everything is packed' : 'Today')}</span>
      </span>
      <span className={css.end}>{phase === 'eve' ? 'tomorrow' : plan.time && time12(plan.time)}</span>
    </button>
  );
}

function Stop({ s, sheets, now }: { s: RouteStop<Task>; sheets: Sheets; now?: boolean }) {
  const act = useTaskActions();
  const change = useWhenAsk((a) => a.change);
  const t = s.task;
  const row = (
    <button type="button" className={css.stop} onClick={() => (t ? sheets.openTask(t.id) : sheets.openStop(s))}>
      <span className={css.words}>
        {s.title}
        {(now || s.note) && <span className={css.note}>{now ? 'Now' : s.note}</span>}
      </span>
      {s.cal && <Icon name="cal" size={18} />}
      {!s.time && !!t?.estimate_min && <span className={css.end}>{lengthLabel(t.estimate_min)}</span>}
    </button>
  );
  return (
    <div className={css.line}>
      {s.time &&
        (t ? (
          <button type="button" className={css.time} onClick={() => change(t.id)} aria-label={`${s.title}: ${time12(s.time)}, change the time`}>
            {time12(s.time)}
          </button>
        ) : (
          <span className={css.time}>{time12(s.time)}</span>
        ))}
      {row}
      {t && <Tick done={false} label={t.title} onChange={() => void act.done(t)} />}
    </div>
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
  if (!plan && (!soon || n > 7)) return null;
  return (
    <>
      <p className={css.group}>Coming up</p>
      {plan && (
        <button type="button" className={css.stop} onClick={() => sheets.openPlan(plan.plan)}>
          <span className={cx(css.words, ui.cut)}>{shortName(plan.plan)}</span>
          <span className={css.end}>{inDays(plan.inDays)}</span>
        </button>
      )}
      {soon && n <= 7 && (
        <button type="button" className={css.stop} onClick={() => navigate(`/us/plan/${soon.id}`)}>
          <span className={css.words}>{soon.title}</span>
          <span className={css.end}>{inDays(n)}</span>
        </button>
      )}
    </>
  );
}

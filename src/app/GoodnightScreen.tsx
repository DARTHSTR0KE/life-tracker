// [71] [146] [84] Closing the day: what got done, a time for what is left, one question about the
// biggest thing that slipped, and good night. Changes no points beyond what he ticks.
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Btn, Heading, IconBtn, TextLink } from '../components/kit';
import { Card, CardPage, ListPage } from '../components/Page';
import { said, SAY, type Lesson } from '../content/mentor';
import { now, updateSettings } from '../data/base';
import { db, type Slip, type Task } from '../data/db';
import { factOf, noteAsleep, setHeart } from '../data/factsRepo';
import { useHabitDay, useStreakInfo, useTargets } from '../data/hooks';
import { takeBack } from '../data/mentorRepo';
import { merge, NOTHING } from '../data/outcome';
import { ruleOf } from '../data/settings';
import { closeDay, eveningSlip, mayAskWhy, noteWhy } from '../data/slipsRepo';
import { BoxFullError, completeTask, planTask } from '../data/tasksRepo';
import { addDays, dayKey, istClock } from '../rules/day';
import { habitsDoneCount } from '../rules/habits';
import { order, real } from '../rules/mentor';
import { isWorkDay, plainTime } from '../rules/myDay';
import { minutesLeft, todayTasks } from '../rules/route';
import { count } from '../rules/words';
import { worldArt } from '../scenes/pictures';
import { useWide } from '../theme/useWide';
import { useFeedback } from './feedback';
import { asHeading, dayWords } from './goodnightWords';
import { About, Next, TickRow, Ticks } from './mentor/parts';
import { useMentor, type Mentor } from './mentor/useMentor';
import { WhyCards, lessonFor } from './WhySlipped';
import { dueLabel } from './taskLabels';
import { shortDay } from './useDay';
import { useWhen } from './useWhen';
import { WhenSheet } from './WhenSheet';
import css from './mentor/mentor.module.css';

/** "Tomorrow, 11:00", "Monday 28", "17:10" */
export function whenBack(at: string | Date, today: string): string {
  const day = dayKey(at);
  const c = istClock(at);
  const time = `${c.hour}:${String(c.minute).padStart(2, '0')}`;
  return day === today ? time : `${dueLabel(day, today)}, ${time}`;
}
interface Moved {
  title: string;
  day: string;
  time: string | null;
}
interface Closed {
  done: number;
  of: number;
  moved: Moved[];
}

/** The rows of the evening, and what the button does with them. */
function useClosing(m: Mentor) {
  const { d } = m;
  const eve = d.evening;
  const when = useWhen();
  const report = useFeedback((s) => s.report);
  const opened = useRef(now().toISOString());
  // Ticked here, and only counted when he presses the button or leaves: a wrong tap is taken back.
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const rule = ruleOf(d.settings);
  const done = d.tasks.filter((t) => t.status === 'done' && t.completed_at && dayKey(t.completed_at, rule) >= eve).sort((a, b) => a.completed_at!.localeCompare(b.completed_at!));
  const later = (t: Task) => !!t.hold_at && dayKey(t.hold_at) > eve && Date.parse(t.hold_at) > d.now.getTime();
  // On a day for both of them work was out of sight, and it stays so.
  const open = (d.night ? todayTasks(d.tasks, eve) : [d.route.now, ...d.route.later.map((s) => s.task), ...d.route.whenever.map((s) => s.task)]).filter((t): t is Task => !!t && t.status === 'open' && !later(t));
  const held = m.held.filter(later);

  /** What he ticked is done now, with its points. */
  const countTicks = async () => {
    let all = NOTHING;
    for (const id of ticked) all = merge(all, await completeTask(id));
    if (ticked.size) report(all);
    setTicked(new Set());
  };
  /** A time for what is left: the first free gaps of tomorrow; work waits for a work day. */
  const giveTimes = async (left: Task[]): Promise<Moved[]> => {
    const next = addDays(eve, 1);
    const dayOf = (t: Task) => {
      let day = next;
      if (d.settings.myDay && t.list === 'work' && d.hours.workDays.length) while (!isWorkDay(day, d.hours)) day = addDays(day, 1);
      return day;
    };
    const rows = order(left.map((t) => m.task(t)), m.past).map((x) => left.find((t) => t.id === x.id)!);
    const moved: Moved[] = [];
    for (const day of [...new Set(rows.map(dayOf))]) {
      const of = rows.filter((t) => dayOf(t) === day);
      const times = when.gaps(day, of.map((t) => (minutesLeft(t, d.steps) ? real(m.task(t), m.past) : null)));
      for (const [i, t] of of.entries())
        try {
          await planTask(t.id, day, times[i]);
          await takeBack(t.id);
          moved.push({ title: t.title, day, time: times[i] });
        } catch (e) {
          // Its box is full that day: it stays where it is, and comes up under "From before".
          if (!(e instanceof BoxFullError)) throw e;
        }
    }
    return moved;
  };
  const close = async (): Promise<{ closed: Closed; slip: Slip | null }> => {
    const left = open.filter((t) => !ticked.has(t.id));
    const closed = { done: done.length + ticked.size, of: done.length + open.length, moved: [] as Moved[] };
    await countTicks();
    closed.moved = await giveTimes(left);
    await closeDay(eve);
    const slip = await eveningSlip(eve, opened.current);
    const ask = slip && (await mayAskWhy(eve, true)) ? slip : null;
    if (ask) await noteWhy(eve, 'asked');
    return { closed, slip: ask };
  };
  // Leaving without the button: what he ticked counts all the same.
  const latest = useRef(countTicks);
  latest.current = countTicks;
  useEffect(() => () => void latest.current(), []);
  const toggle = (id: string) => setTicked((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : new Set([...s, id])));
  return { eve, done, open, held, ticked, toggle, close };
}
type Closing = ReturnType<typeof useClosing>;

const Rows = ({ c, onOther }: { c: Closing; onOther: (t: Task) => void }) => (
  <Ticks label="Today">
    {c.done.map((t) => (
      <TickRow key={t.id} on disabled title={t.title} onClick={() => {}} />
    ))}
    {c.open.map((t) => (
      <TickRow key={t.id} on={c.ticked.has(t.id)} title={t.title} onClick={() => c.toggle(t.id)} end={!c.ticked.has(t.id) && <IconBtn icon="cal" label={`${t.title}: another day`} className={css.other} onClick={() => onOther(t)} />} />
    ))}
    {!c.done.length && !c.open.length && <p className={css.none}>Nothing on the list today. That is fine too.</p>}
  </Ticks>
);
const Held = ({ tasks, today }: { tasks: readonly Task[]; today: string }) => (
  <>
    {tasks.map((t) => (
      <div key={t.id} className={css.held}>
        <span>
          {t.title}
          {t.hold_line && <small>You were at: {t.hold_line}</small>}
        </span>
        <span>{whenBack(t.hold_at!, today)}</span>
      </div>
    ))}
  </>
);

export function GoodnightScreen() {
  const navigate = useNavigate();
  const wide = useWide();
  const m = useMentor();
  const c = useClosing(m);
  const [step, setStep] = useState<{ closed: Closed; slip: Slip | null; lesson: Lesson | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [other, setOther] = useState<Task | null>(null);
  const leave = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));
  const go = async () => {
    if (busy) return;
    setBusy(true);
    setStep({ ...(await c.close()), lesson: null });
  };
  const night = async () => {
    await noteAsleep(now(), 'goodnight');
    await updateSettings({ goodnightDay: c.eve });
    navigate('/', { replace: true });
  };
  if (step?.slip) {
    const slip = step.slip;
    return <WhyCards slip={slip} onDone={(a) => setStep({ closed: step.closed, slip: null, lesson: a && lessonFor(m, slip, a) })} />;
  }
  if (step) return <Last m={m} closed={step.closed} lesson={step.lesson} onNight={() => void night()} onBack={() => navigate('/')} />;

  const say = SAY.night[m.world];
  const button = (
    <Btn block size="lg" onClick={() => void go()} disabled={busy}>
      That was the day
    </Btn>
  );
  const clock = istClock(m.d.now);
  const sheet = other && <WhenSheet task={other} onClose={() => setOther(null)} />;
  if (wide)
    return (
      <ListPage title="Close the day" sub={`${clock.hour}:${String(clock.minute).padStart(2, '0')}`} picture="chai" cols="minmax(0, 1fr) minmax(0, 1fr)">
        <Card label="The mentor" className={css.closeCard}>
          <div className={css.close}>
            <img src={worldArt('mentor', m.world, '-calm')} alt="" />
            <div>
              <Heading>What got done today?</Heading>
              <p>One minute. Whatever is left gets a time, so you can stop thinking about it.</p>
            </div>
          </div>
          {c.held.map((t) => (
            <div key={t.id} className={css.held}>
              <span>
                I’m holding: {t.title}
                {t.hold_line && <small>You were at: {t.hold_line}</small>}
              </span>
              <span>{whenBack(t.hold_at!, m.d.day)}</span>
            </div>
          ))}
        </Card>
        <Card label="Today" className={css.floorCard}>
          <Rows c={c} onOther={setOther} />
          <div className={css.floorFoot}>{button}</div>
        </Card>
        {sheet}
      </ListPage>
    );
  return (
    <CardPage picture="chai" blur talk={{ mood: 'calm', say }} back={leave} foot={button}>
      <Rows c={c} onOther={setOther} />
      {c.held.length > 0 && (
        <>
          <p className={css.head}>I’m holding</p>
          <Held tasks={c.held} today={m.d.day} />
        </>
      )}
      {sheet}
    </CardPage>
  );
}

/** The last card: a good word, where the rest went, and good night. */
function Last({ m, closed, lesson, onNight, onBack }: { m: Mentor; closed: Closed; lesson: Lesson | null; onNight: () => void; onBack: () => void }) {
  const { d } = m;
  const eve = d.evening;
  const row = useHabitDay(eve);
  const targets = useTargets(eve);
  const { streak } = useStreakInfo(d.day);
  const pts = useLiveQuery(async () => (await db.ledger.where('day').equals(eve).toArray()).reduce((n, r) => n + r.pts_delta, 0), [eve], 0);
  const heart = useLiveQuery(async () => (await factOf(eve, 'heart')) === '1', [eve], false);
  const habits = d.dateDay || !row ? 0 : habitsDoneCount(row, targets);
  const { done, of, moved } = closed;
  const first = moved[0];
  const where = (x: Moved) => {
    const day = x.day === addDays(eve, 1) ? 'tomorrow' : shortDay(x.day);
    return `${said(x.title)}: ${day}${x.time ? `, ${plainTime(x.time)}` : ''}.`;
  };
  return (
    <CardPage picture="chai" say={lesson?.say ?? asHeading(done, habits)} sub={lesson?.sub ?? dayWords(done, row?.steps ?? 0, row?.pages_read ?? 0)} back={onBack}>
      {of > 0 ? (
        <Next
          lead={`${done}/${of}`}
          title={done >= of ? 'Everything on the list' : done >= of / 2 ? 'A decent day' : 'Some days are like that'}
          small={first && (moved.length > 1 ? `${where(first)} And ${moved.length - 1} more.` : where(first))}
        />
      ) : (
        <About title="A day without a list" />
      )}
      <p className={css.then}>
        <b>{`${pts.toLocaleString('en-IN')} points`}</b> {d.night ? 'yesterday' : 'today'}
        {streak > 1 && (
          <>
            {', '}
            <b>{count(streak, 'day')}</b> in a row
          </>
        )}
      </p>
      <Btn block size="lg" className={css.button} onClick={onNight}>
        Good night
      </Btn>
      <div className={css.links}>
        <TextLink icon="us" quiet={!heart} onClick={() => void setHeart(eve, !heart)} pressed={heart}>
          {heart ? 'You will remember this day' : 'Remember this day'}
        </TextLink>
      </div>
    </CardPage>
  );
}

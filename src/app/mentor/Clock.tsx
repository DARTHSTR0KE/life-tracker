// One task and its short clock, [25] to [31], at /focus/:taskId: the ring, "How's it going?" when it
// ends, stuck, something came up, coming back, the last bit, done, ten minutes off. What is open is in
// the address (?v=), so the phone's back button, a notification and the pop-up all lead to it.
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Btn, cx, IconBtn, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Option, Options } from '../../components/rows';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { cap1, finishOf, GETTING_IN, lastBits, longSays, said, SAY, SMALL_PARTS, STUCK, wayOut, type Stuck } from '../../content/mentor';
import type { FocusSession, Task, TaskStep } from '../../data/db';
import { useActiveFocus, useDayFact, useFocusSessions, useSteps, useTask } from '../../data/hooks';
import { askLater, closeAsk, noteAsk, partDone, snoozeOf, startOn, takeBreak } from '../../data/mentorRepo';
import { NOTHING } from '../../data/outcome';
import { breakOf } from '../../data/settings';
import { extendFocus, keepForLater } from '../../data/tasksRepo';
import { addDays } from '../../rules/day';
import { because, dur, finishAs, MENTOR, quicks, real, type MTask } from '../../rules/mentor';
import { continuousFocusMin } from '../../rules/panel';
import { clockPicture, isCallTask } from '../../rules/scene';
import { dayAfter } from '../../rules/slips';
import { TRY } from '../../rules/tries';
import { useFeedback } from '../feedback';
import { whenBack } from '../taskLabels';
import { useTaskActions } from '../useTaskActions';
import { MORE } from './AskCard';
import { openTalk } from './talk';
import { LATER } from './useAnswers';
import ask from './ask.module.css';
import { CameUp, Held } from './cards';
import css from './mentor.module.css';
import { useMorning } from './Morning';
import { lineNumber, useLine } from './lines';
import { Next, Ring, TickRow, Ticks } from './parts';
import { doingOf, useRun, type Run } from './run';
import { useEnded } from './useEnded';
import { useMentor, type Mentor } from './useMentor';

const BREAK = 10;
type Show = (v: string | null, replace?: boolean) => void;
interface Ctx {
  m: Mentor;
  run: Run;
  task: Task;
  t: MTask;
  running: FocusSession | null;
  show: Show;
  leave: () => void;
  go: (to: string) => void;
}

export function ClockScreen() {
  const { taskId = '' } = useParams();
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const m = useMentor();
  const run = useRun(m);
  const task = useTask(taskId || null);
  const focus = useActiveFocus();
  const running = focus && focus.task_id === taskId ? focus : null;
  const ended = useEnded(running);
  // "Ask in 5 min": until then the clock stays.
  const snooze = useDayFact(m.d.day, 'snooze');
  const waits = snoozeOf(snooze, running?.id);
  // "Start now" and "Do it now" on a note: the clock begins as the page opens.
  const go = sp.get('go') === '1';
  const begun = useRef(false);
  useEffect(() => {
    if (!go || !task || begun.current) return;
    begun.current = true;
    if (task.status !== 'open' || running) return void setSp({}, { replace: true });
    void startOn(task, m.clock).then((page) => navigate(page ?? `/focus/${task.id}`, { replace: true }));
  }, [go, task, running, m.clock, setSp, navigate]);
  if (task === undefined || snooze === undefined) return null;
  // An old link to a task that was deleted.
  if (!task) return <Navigate to="/" replace />;
  const show: Show = (v, replace = false) => setSp(v ? { v } : {}, { replace });
  const c: Ctx = { m, run, task, t: m.task(task), running, show, leave: () => navigate('/'), go: (to) => navigate(to) };
  const v = sp.get('v');
  if (v === 'rest') return <Rest c={c} />;
  if (v === 'done' || task.status !== 'open') return <Done c={c} />;
  if (v === 'came') return <CameUp m={m} task={task} onHeld={() => (void closeAsk(), show('held', true))} back={() => navigate(-1)} />;
  if (v === 'held') return <Held m={m} task={task} />;
  if (v === 'stuck') return <StuckAt c={c} />;
  if (v === 'last') return <LastBit c={c} />;
  if (v === 'big' || v === 'bore' || v === 'good' || v === 'lost') return <WayOut c={c} why={v} first={!!sp.get('piece')} />;
  if (ended && !(waits && waits > m.d.now.getTime())) return <How c={c} />;
  if (!running && task.hold_at) return <BackIn c={c} />;
  return <Round c={c} />;
}

/** "It's done": the last look, today's part, or all of it. */
function useFinish({ m, task, t, show }: Ctx) {
  const act = useTaskActions();
  const navigate = useNavigate();
  const report = useFeedback((s) => s.report);
  const openSteps = m.d.steps.filter((s) => s.task_id === task.id && !s.done && !s.deleted_at).length;
  const all = async () => {
    await closeAsk();
    await act.done(task);
    const morning = useMorning.getState();
    // A two-minute thing in the morning: on with the next one.
    if (morning.on && t.est <= MENTOR.quick) {
      const more = quicks(m.tasks).some((x) => x.id !== task.id);
      morning.set({ say: !more ? null : t.carried > 1 ? `It moved ${t.carried} times, and it’s gone in two minutes. And this one?` : 'Gone. And this one?' });
      return navigate(more || !m.tasks.length ? '/plan/quick' : m.tasks.some((x) => morning.asked.includes(x.id) && !x.wait) ? '/plan/ask' : '/plan/one', { replace: true });
    }
    show('done', true);
  };
  const done = async () => {
    const how = finishAs(t, { enough: task.enough, openSteps, work: task.list === 'work' && !isCallTask(task.title) });
    if (how === 'last') return show('last');
    if (how === 'all') return all();
    await closeAsk();
    const undo = await partDone(task.id, m.nextDay(task.list));
    report(NOTHING, { undo });
    useMorning.getState().set({ say: SAY.part[m.world] });
    show('done', true);
  };
  return { done, all };
}

/* ---- [25] The clock ---- */
function Round({ c }: { c: Ctx }) {
  const { m, run, task, t, running, show, leave } = c;
  const act = useTaskActions();
  const finish = useFinish(c);
  const steps: TaskStep[] = useSteps(task.id);
  const [menu, setMenu] = useState(false);
  const paused = m.d.settings.focusPaused?.taskId === task.id ? m.d.settings.focusPaused : null;
  const planned = running?.planned_min ?? paused?.leftMin ?? run.length(t);
  const open = steps.find((s) => !s.done);
  const doing = doingOf(running?.id) ?? (open ? `Step ${steps.indexOf(open) + 1} of ${steps.length}: ${open.title}` : task.enough ? `Enough today: ${finishOf(task.enough)}` : paused ? 'Paused' : t.due === 0 ? 'Due today' : t.due === 1 ? 'Due tomorrow' : t.dueOn && t.due! < 7 ? `Due ${t.dueOn}` : 'One round');
  const more = dayAfter(m.slips, addDays(m.d.evening, -1)).cameUp;
  const { helps } = m.d;
  const first = helps.start === TRY.two ? Math.min(TRY.two, planned) : planned;
  // "Stop at good enough" asks for the finish line first.
  const go = () => void (!paused && helps.enoughOver && !task.enough && run.asksLine(t) ? run.begin(t) : run.start(task.id, planned));
  const close = (f: () => unknown) => () => {
    setMenu(false);
    void f();
  };
  return (
    <CardPage picture={clockPicture(task.title)} label={task.title} back={leave} tools={<IconBtn icon="more" label="More" onClick={() => setMenu(true)} />}>
      <div className={css.clock}>
        <button type="button" className={css.ringBtn} onClick={() => (running ? void act.pause(running.id) : go())} aria-label={running ? 'Pause' : paused ? 'Go on' : 'Start'}>
          <Ring size={104} width={9} startedAt={running?.started_at ?? null} planned={planned} />
        </button>
        <div>
          <h1>{task.title}</h1>
          <p className={css.line}>{doing}</p>
        </div>
      </div>
      {!running ? (
        <Btn block size="lg" className={css.button} onClick={go}>
          {paused ? `Go on, ${dur(planned)}` : `Start, ${dur(first)}`}
        </Btn>
      ) : open ? (
        <Btn block size="lg" className={css.button} onClick={() => void act.tickStep(open.id)}>
          Step done
        </Btn>
      ) : (
        <Btn block size="lg" className={css.button} onClick={() => void finish.done()}>
          {t.est <= MENTOR.quick ? 'Done' : 'It’s done'}
        </Btn>
      )}
      {/* The day after something came up, that way out is easier to see. */}
      {more && (
        <Btn line block className={css.second} onClick={() => show('came')}>
          Something came up
        </Btn>
      )}
      <div className={cx(css.links, !more && css.apartLinks)}>
        <TextLink onClick={() => show('stuck')}>I’m stuck</TextLink>
        {!more && <TextLink onClick={() => show('came')}>Something came up</TextLink>}
      </div>
      <Sheet open={menu} title={task.title} onClose={() => setMenu(false)}>
        <div className={ui.stack}>
          {running && (
            <>
              <Btn ghost block icon="pause" onClick={close(() => act.pause(running.id))}>
                Pause
              </Btn>
              <Btn ghost block icon="plus" onClick={close(() => extendFocus(running.id))}>
                10 more minutes
              </Btn>
            </>
          )}
          <Btn ghost block icon="tasks" onClick={close(() => c.go(`/tasks/${task.id}`))}>
            Break it up
          </Btn>
          <Btn ghost block icon="clock" onClick={close(async () => (await keepForLater(task.id), leave()))}>
            Keep for later
          </Btn>
          <Btn ghost block icon="tick" onClick={close(finish.all)}>
            The whole task is done
          </Btn>
        </div>
      </Sheet>
    </CardPage>
  );
}

/* ---- [26] How's it going? ---- */
function How({ c }: { c: Ctx }) {
  const { m, run, task, running, show } = c;
  const finish = useFinish(c);
  const sessions = useFocusSessions();
  const f = running!;
  const about = `${f.id} ${f.planned_min} `;
  const says = useLine(m.world, 'round', about, { t: dur(f.planned_min) });
  useEffect(() => void noteAsk('round', task.id, undefined, lineNumber(m.world, 'round', about)), [task.id, about, m.world]);
  const inOneGo = continuousFocusMin(sessions, Date.parse(f.started_at) + f.planned_min * 60_000);
  const long = inOneGo >= breakOf(m.d.settings);
  return (
    <CardPage picture="chai" back={c.leave} say={long ? longSays(m.world, dur(inOneGo)) : says} sub={`${dur(f.planned_min)} on ${said(task.title)}.`}>
      {long && (
        <Btn block size="lg" className={css.button} onClick={async () => (await takeBreak(BREAK), await closeAsk(), show('rest', true))}>
          Ten minutes off
        </Btn>
      )}
      <div className={cx(ask.row, css.more)}>
        {MORE.map((n) => (
          <Btn key={n} size="mid" className={cx(ask.small, (long || n !== MENTOR.more) && ask.calm)} onClick={() => void run.start(task.id, n, { doing: doingOf(f.id) ?? undefined })}>
            +{n} min
          </Btn>
        ))}
        <Btn size="mid" className={cx(ask.small, ask.calm)} onClick={() => void finish.done()}>
          It’s done
        </Btn>
      </div>
      <div className={cx(css.links, css.apartLinks)}>
        <TextLink onClick={() => show('stuck')}>I’m stuck</TextLink>
        <TextLink onClick={() => (openTalk('other', 'main', { id: task.id }), c.leave())}>Something else</TextLink>
        <TextLink onClick={() => (void askLater(f.id, LATER), c.leave())}>Ask in {LATER} min</TextLink>
      </div>
    </CardPage>
  );
}

/* ---- [27] Stuck/* ---- [27] Stuck, and the ways out ---- */
function StuckAt({ c }: { c: Ctx }) {
  const navigate = useNavigate();
  return (
    <CardPage picture="chai" back={() => navigate(-1)} say={useLine(c.m.world, 'stuck', `page ${c.task.id}`)}>
      <Options>
        {STUCK.map((s) => (
          <Option key={s.code} icon={s.icon} onClick={() => c.show(s.code)}>
            {s.words}
          </Option>
        ))}
      </Options>
    </CardPage>
  );
}
function WayOut({ c, why, first }: { c: Ctx; why: Stuck; /** Before the first round: his last answer said it was too big. */ first: boolean }) {
  const { run, task, t, show } = c;
  const navigate = useNavigate();
  const w = wayOut(c.m.world, why);
  const steps = useSteps(task.id).filter((s) => !s.done).map((s) => s.title);
  const parts = steps.length > 1 ? steps.slice(0, 4) : SMALL_PARTS;
  const small = (p: string) => (/^[A-Z][a-z]/.test(p) ? p[0].toLowerCase() + p.slice(1) : p);
  return (
    <CardPage picture="chai" back={() => navigate(-1)} say={w.say} sub={w.sub || undefined}>
      {why === 'big' ? (
        <div className={cx(ui.chips, css.chips)}>
          {parts.map((p) => (
            <button key={p} type="button" className={ui.chip} onClick={() => void run.start(task.id, w.min, { doing: `Only: ${small(p)}` })}>
              {p}
            </button>
          ))}
        </div>
      ) : (
        <Btn block size="lg" className={css.button} onClick={() => void run.start(task.id, w.min, { doing: w.doing })}>
          {w.go}
        </Btn>
      )}
      {first ? <TextLink className={css.link} onClick={() => void run.start(task.id, run.length(t))}>Just start</TextLink> : <TextLink className={css.link} onClick={() => show('stuck', true)}>Something else</TextLink>}
    </CardPage>
  );
}

/* ---- [29] Coming back ---- */
function BackIn({ c }: { c: Ctx }) {
  const { m, run, task, t, show } = c;
  const due = Date.parse(task.hold_at!) <= m.d.now.getTime();
  const about = `${task.id} ${task.hold_at}`;
  const says = useLine(m.world, 'back', about, { task: said(task.title) });
  useEffect(() => {
    if (due) void noteAsk('held', task.id, undefined, lineNumber(m.world, 'back', about));
  }, [due, task.id, about, m.world]);
  const min = run.length(t);
  return (
    <CardPage picture="chai" back={c.leave} say={says} sub={task.hold_line ? `You were at: ${task.hold_line}.` : due ? `${cap1(because(t))}.` : `I’m holding it until ${whenBack(task.hold_at!, m.d.day)}.`}>
      <Options>
        <Option icon="glass" onClick={() => void run.start(task.id, MENTOR.quick, { doing: GETTING_IN })}>
          Two minutes, just to get in
        </Option>
        {min > MENTOR.quick && (
          <Option icon="play" onClick={() => void run.start(task.id, min)}>
            {dur(min)}
          </Option>
        )}
        <Option icon="clock" onClick={() => show('came')}>
          Later again
        </Option>
      </Options>
    </CardPage>
  );
}

/* ---- [30] The last bit ---- */
function LastBit({ c }: { c: Ctx }) {
  const { task, t, show } = c;
  const act = useTaskActions();
  const finish = useFinish(c);
  const navigate = useNavigate();
  const steps = useSteps(task.id);
  const [ticks, setTicks] = useState<number[]>([]);
  const who = t.who?.trim() || null;
  const own = steps.some((s) => !s.done);
  // Once its own steps are ticked they stay on the page.
  const [withSteps] = useState(own);
  const rows = withSteps || own ? steps.map((s) => ({ id: s.id, title: s.title, on: s.done, tick: () => void act.tickStep(s.id) })) : lastBits(who).map((title, i) => ({ id: title, title, on: ticks.includes(i), tick: () => setTicks(ticks.includes(i) ? ticks.filter((x) => x !== i) : [...ticks, i]) }));
  const left = rows.filter((r) => !r.on).length;
  return (
    <CardPage picture="mentor" back={() => navigate(-1)} say={who ? `What is left before ${who} can have it?` : 'What is left before it’s gone?'}>
      <Ticks>
        {rows.map((r) => (
          <TickRow key={r.id} on={r.on} title={r.title} onClick={r.tick} />
        ))}
      </Ticks>
      <Btn block size="lg" className={css.button} disabled={left > 0} onClick={() => void finish.all()}>
        {!left ? 'Gone' : left < rows.length ? `${left} to go` : 'Tick them as you go'}
      </Btn>
      <TextLink className={css.link} onClick={() => show('came')}>Hold the last bit</TextLink>
    </CardPage>
  );
}

/* ---- [31] Done, and one next thing ---- */
function Done({ c }: { c: Ctx }) {
  const { m, run, task, show } = c;
  const finish = useFinish(c);
  const [part] = useState(() => (task.status === 'open' ? useMorning.getState().say : null));
  const one = m.lead([], task.id).one;
  const evening = m.now >= m.day.end - 60;
  return (
    <CardPage picture="chai" back={c.leave} say={part ?? SAY.done[m.world]} sub={[one ? `Shall we go on with ${said(one.title)}?` : 'There is nothing left for today.'].filter(Boolean).join(' ')}>
      {one ? (
        <>
          <Next lead={dur(Math.min(real(one, m.past), m.clock))} title={one.title} small={`${cap1(because(one))}.`} />
          <Btn block size="lg" className={css.button} onClick={() => void run.begin(one)}>
            Go on with it
          </Btn>
          <div className={cx(css.links, css.apartLinks)}>
            <TextLink to="/plan/one">Another one</TextLink>
            <TextLink onClick={async () => (await takeBreak(BREAK), show('rest', true))}>Ten minutes off</TextLink>
          </div>
        </>
      ) : (
        <Btn block size="lg" className={css.button} to={evening ? '/goodnight' : '/'}>
          {evening ? 'Close the day' : 'Back to Today'}
        </Btn>
      )}
      {part && <TextLink className={css.link} onClick={() => void finish.all()}>All of it is done</TextLink>}
    </CardPage>
  );
}

function Rest({ c }: { c: Ctx }) {
  const [until] = useState(() => new Date(Date.now() + BREAK * 60_000));
  const over = c.m.d.now >= until;
  const rests = useLine(c.m.world, 'rest', until.toISOString());
  return (
    <CardPage picture="chai" back={c.leave} say={over ? SAY.rested[c.m.world] : `${rests} I’ll ask again at ${whenBack(until, c.m.d.day)}.`} sub={over ? undefined : 'Away from the screen, if you can.'}>
      <Btn block size="lg" className={css.button} to="/plan/one">
        I’m back
      </Btn>
    </CardPage>
  );
}

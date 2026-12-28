// The mentor's card: his face, what he asks, and the answers, all on it. The same on the pop-up, on
// Today and at the lower right of the laptop's other pages (docs/FEATURE-ROUND-4.md § 7 to § 9).
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Btn, cx, TextLink } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { cap1, FINISH, finishOf, GETTING_IN, lastBits, longSays, said, SAY, SMALL_PARTS, STUCK, wayOut } from '../../content/mentor';
import type { LineMoment } from '../../content/lines';
import type { Task } from '../../data/db';
import { notToday } from '../../data/mentorRepo';
import { savePlan } from '../../data/plannerRepo';
import { NOTHING } from '../../data/outcome';
import { openStepsEditor } from '../../platform/desktop';
import { say12, read12 } from '../../rules/clock12';
import { dayStart } from '../../rules/day';
import { fitAll, PLAN } from '../../rules/dayPlan';
import { because, dur, MENTOR, real, type MTask } from '../../rules/mentor';
import type { Where } from '../../rules/popup';
import { blocksOf, changesOf, at as putAt, toFit } from '../../rules/planner';
import { orderedSteps } from '../../rules/steps';
import { worldArt } from '../../scenes/pictures';
import { useVocab } from '../../theme/themeStore';
import { usePlanned } from '../day/usePlanner';
import { useFeedback } from '../feedback';
import css from './ask.module.css';
import { useLine } from './lines';
import { TickRow, Ticks } from './parts';
import { doingOf } from './run';
import { changeTalk, closeTalk, openTalk, useTalkState } from './talk';
import { LATER, useAnswers, type Answers } from './useAnswers';
import type { Mentor } from './useMentor';
import type { Question } from './useQuestion';

interface CardProps { m: Mentor; q: Question; where: Where; className?: string }
interface Ctx { m: Mentor; q: Question; where: Where; a: Answers; task: Task | null }

export function AskCard({ m, q, where, className }: CardProps) {
  const a = useAnswers(m, where);
  const c: Ctx = { m, q, where, a, task: (q.id && m.d.tasks.find((t) => t.id === q.id)) || null };
  const Body = VIEWS[q.kind];
  // The task is gone or finished meanwhile, here or on the phone: so is the question about it.
  const gone = NEEDS.has(q.kind) && c.task?.status !== 'open';
  useEffect(() => void (gone && useTalkState.getState().view && closeTalk()), [gone]);
  if (gone) return null;
  return (
    <div className={cx(css.card, className)} data-ask={q.kind} onKeyDown={(e) => e.key === 'Escape' && useTalkState.getState().view && closeTalk()}>
      <Body key={q.key} c={c} />
    </div>
  );
}
const NEEDS = new Set<Question['kind']>(['round', 'hour', 'held', 'stuck', 'way', 'came', 'last', 'enough', 'steps']);

/** His face, what he says, a line under it, and what belongs to it. */
function Says({ c, title, sub, children }: { c: Ctx; title: string; sub?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section role={c.q.kind === 'steps' ? 'group' : 'alertdialog'} aria-labelledby={id} className={css.says}>
      <header className={css.head}>
        <img src={worldArt('mentor', c.m.world, '-talk')} alt="" draggable={false} />
        <div>
          <h2 id={id}>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}
const useSays = (c: Ctx, moment: LineMoment, vars: { task?: string; t?: string } = {}): string => useLine(c.m.world, moment, c.q.about ?? c.q.key, vars, c.q.line ?? null);

/** One row of short answers, the first choice in the accent. */
const Rows = ({ children }: { children: ReactNode }) => <div className={css.row}>{children}</div>;
const Small = ({ main, onClick, children }: { main?: boolean; onClick: () => void; children: ReactNode }) => (
  <Btn size="mid" className={cx(css.small, !main && css.calm)} onClick={onClick}>
    {children}
  </Btn>
);
const Choice = ({ onClick, children, small, end }: { onClick: () => void; children: ReactNode; small?: ReactNode; end?: ReactNode }) => (
  <button type="button" className={css.choice} onClick={onClick}>
    <span>
      {children}
      {small && <small>{small}</small>}
    </span>
    {end && <em>{end}</em>}
  </button>
);
const Foot = ({ children }: { children: ReactNode }) => <div className={css.foot}>{children}</div>;
const Never = ({ children = 'Never mind' }: { children?: string }) => <TextLink onClick={closeTalk}>{children}</TextLink>;
/** What is on, or what he was at. */
const onNow = (c: Ctx): string => (c.task ? `${c.m.d.focus?.task_id === c.task.id ? 'On now: ' : ''}${c.task.title}` : 'Nothing is on right now');

/* ---- The end of a clock ---- */
export const MORE = [5, 15, 30] as const;
function Round({ c }: { c: Ctx }) {
  const { m, q, a, where } = c;
  const task = c.task!;
  const f = m.d.focus;
  const min = f?.planned_min ?? m.clock;
  const doing = doingOf(f?.id) ?? (task.enough ? `Enough today: ${finishOf(task.enough)}` : null);
  const says = useSays(c, 'round', { t: dur(min) });
  return (
    <Says c={c} title={q.long ? longSays(m.world, dur(q.long)) : says} sub={doing ? `${dur(min)}. ${doing}` : `${dur(min)} on ${said(task.title)}`}>
      {q.long && (
        <Btn block size="mid" className={css.first} onClick={() => void a.rest()}>
          Ten minutes off
        </Btn>
      )}
      <Rows>
        {MORE.map((n) => (
          <Small key={n} main={n === MENTOR.more && !q.long} onClick={() => void a.round(task.id, n, doingOf(f?.id))}>
            +{n} min
          </Small>
        ))}
        <Small onClick={() => void a.finish(task)}>It’s done</Small>
      </Rows>
      <Foot>
        <TextLink onClick={() => openTalk('stuck', where, { id: task.id })}>I’m stuck</TextLink>
        <TextLink onClick={() => openTalk('other', where, { id: task.id })}>Something else</TextLink>
        <TextLink onClick={() => void a.later()}>Ask in {LATER} min</TextLink>
      </Foot>
    </Says>
  );
}
/** An hour in one go, and the clock still runs. */
function Hour({ c }: { c: Ctx }) {
  return (
    <Says c={c} title={longSays(c.m.world, dur(c.q.long ?? 60))} sub="Water, and a stretch?">
      <Rows>
        <Small main onClick={() => void c.a.rest()}>
          Ten minutes off
        </Small>
        <Small onClick={() => changeTalk({ kept: Number(c.q.key.split(' ')[1]) })}>Keep going</Small>
      </Rows>
    </Says>
  );
}

/* ---- What it held for him ---- */
function Back({ c }: { c: Ctx }) {
  const { m, a, where } = c;
  const task = c.task!;
  const t = m.task(task);
  const min = Math.min(m.clock, Math.max(MENTOR.quick, t.est));
  return (
    <Says c={c} title={useSays(c, 'back', { task: said(task.title) })} sub={task.hold_line ? `You were at: ${task.hold_line}` : `${cap1(because(t))}`}>
      <Rows>
        <Small main onClick={() => void a.round(task.id, MENTOR.quick, GETTING_IN)}>
          Two minutes
        </Small>
        {min > MENTOR.quick && <Small onClick={() => void a.round(task.id, min)}>{dur(min)}</Small>}
        <Small onClick={() => openTalk('came', where, { id: task.id })}>Later again</Small>
      </Rows>
    </Says>
  );
}

/* ---- One thing to do ---- */
function Quiet({ c, called }: { c: Ctx; called?: boolean }) {
  const { m, a } = c;
  const skip = useTalkState((s) => s.skip);
  const one = m.lead(skip, m.d.focus?.task_id ?? undefined).one;
  const says = useSays(c, 'quiet');
  const more = one && m.lead([...skip, one.id], m.d.focus?.task_id ?? undefined).one;
  return (
    <Says c={c} title={called ? (one ? 'How about this one?' : SAY.empty[m.world]) : says} sub={called ? undefined : one ? 'How about this one?' : 'There is nothing left for today.'}>
      {one && (
        <>
          <p className={css.one}>
            <b>{one.title}</b>
            <small>{`${dur(real(one, m.past))}. ${cap1(because(one))}`}</small>
          </p>
          <Rows>
            <Small main onClick={() => void (m.d.focus ? a.take(one.id) : a.begin(one))}>
              Take it up now
            </Small>
            {more && <Small onClick={() => changeTalk({ skip: [...skip, one.id] })}>Another one</Small>}
          </Rows>
        </>
      )}
      <Foot>{called ? <Never>Nothing, thanks</Never> : <TextLink onClick={() => void notToday()}>Not today</TextLink>}</Foot>
    </Says>
  );
}

/* ---- "What do you need?" ---- */
function Call({ c }: { c: Ctx }) {
  const { a, where } = c;
  const id = c.task?.status === 'open' ? c.task.id : null;
  const slipped = useFit(c);
  return (
    <Says c={c} title={useSays(c, 'call')} sub={onNow(c)}>
      <div className={css.list}>
        <Choice onClick={() => openTalk('pick', where, { id })}>Pick one thing for me</Choice>
        {id && <Choice onClick={() => openTalk('stuck', where, { id })}>I’m stuck</Choice>}
        {id && <Choice onClick={() => openTalk('came', where, { id })}>Something came up</Choice>}
        <Choice onClick={() => void a.rest()}>Ten minutes off</Choice>
        <Choice onClick={slipped}>My day slipped, fit it in again</Choice>
      </div>
      <Foot>
        <Never>Nothing, thanks</Never>
      </Foot>
    </Says>
  );
}
/** What has no time any more gets the free ones that are left today, the starred first. */
function useFit({ m }: Ctx): () => void {
  const plan = usePlanned(m.d);
  const { say, report } = useFeedback.getState();
  return () => {
    closeTalk();
    const [blocks, list] = [blocksOf(plan), toFit(plan.tasks)];
    const next = fitAll(blocks, list, Math.ceil(Math.max(plan.now, plan.begin) / PLAN.fine) * PLAN.fine, plan.to);
    const n = next.length - blocks.length;
    if (!list.length) return say('Everything has a time already.');
    if (!n) return say('There is no free time left today. It keeps for tomorrow.');
    const changes = changesOf(plan.tasks, putAt(plan.tasks, new Map(next.map((b) => [b.id, b.from]))), plan.day);
    void savePlan(changes, plan.day).then((undo) => report(NOTHING, { undo, text: n < list.length ? `${n} fitted in, ${list.length - n} still on the list` : `All ${n === 1 ? 'fitted' : `${n} fitted`} in again` }));
  };
}

/* ---- Stuck, and the ways out ---- */
function StuckAt({ c }: { c: Ctx }) {
  return (
    <Says c={c} title={useSays(c, 'stuck')} sub={onNow(c)}>
      <div className={css.list}>
        {STUCK.map((s) => (
          <Choice key={s.code} onClick={() => changeTalk({ view: 'way', way: s.code, since: Date.now() })}>
            {s.words}
          </Choice>
        ))}
      </div>
      <Foot>
        <Never />
      </Foot>
    </Says>
  );
}
const small = (p: string) => (/^[A-Z][a-z]/.test(p) ? p[0].toLowerCase() + p.slice(1) : p);
function Way({ c }: { c: Ctx }) {
  const { m, a, where } = c;
  const { way, first } = useTalkState();
  const task = c.task!;
  const why = way ?? 'big';
  const w = wayOut(m.world, why);
  const steps = orderedSteps(m.d.steps, task.id).filter((s) => !s.done).map((s) => s.title);
  return (
    <Says c={c} title={w.say} sub={w.sub || undefined}>
      {why === 'big' ? (
        <div className={cx(ui.chips, css.chips)}>
          {(steps.length > 1 ? steps.slice(0, 4) : SMALL_PARTS).map((p) => (
            <button key={p} type="button" className={ui.chip} onClick={() => void a.round(task.id, w.min, `Only: ${small(p)}`)}>
              {p}
            </button>
          ))}
        </div>
      ) : (
        <Btn block size="mid" className={css.first} onClick={() => void a.round(task.id, w.min, w.doing)}>
          {w.go}
        </Btn>
      )}
      <Foot>
        {first ? <TextLink onClick={() => void a.round(task.id, Math.min(m.clock, Math.max(MENTOR.quick, m.task(task).est)))}>Just start</TextLink> : <TextLink onClick={() => openTalk('stuck', where, { id: task.id })}>Something else</TextLink>}
        <Never />
      </Foot>
    </Says>
  );
}

/* ---- Something came up ---- */
function Came({ c }: { c: Ctx }) {
  const { m, a } = c;
  const { own, line } = useTalkState();
  const task = c.task!;
  const [no, setNo] = useState(false);
  const { d } = m;
  const typed = own.trim() ? read12(own, d.up.now, d.up.to) : null;
  const hold = (at: Date) => void a.hold(task, at, line);
  const mine = () => (typed === null ? setNo(true) : hold(new Date(dayStart(d.day, 0).getTime() + typed * 60_000)));
  return (
    <Says c={c} title={useSays(c, 'came')} sub={task.title}>
      <input className={cx(ui.input, css.input)} maxLength={60} value={line} placeholder="Where you are, in one line" aria-label="Where you are right now, in one line" autoComplete="off" onChange={(e) => changeTalk({ line: e.target.value })} />
      <div className={css.list}>
        {m.holdTimes.map((h) => (
          <Choice key={h.key} end={h.clock} onClick={() => hold(h.moment)}>
            {h.label}
          </Choice>
        ))}
        <form className={css.own} onSubmit={(e) => (e.preventDefault(), mine())}>
          <input className={cx(ui.input, css.input)} value={own} placeholder="My own time: 5:30" aria-label="My own time" aria-invalid={no} autoComplete="off" maxLength={12} onChange={(e) => (setNo(false), changeTalk({ own: e.target.value }))} />
          <Btn size="mid" type="submit" className={css.calm} disabled={!own.trim()}>
            {typed === null ? 'Hold it' : `Hold it, ${say12(typed)}`}
          </Btn>
        </form>
        {no && <p className={css.no}>A time like 5:30 or 5 pm, before you sleep.</p>}
      </div>
      <Foot>
        <Never />
      </Foot>
    </Says>
  );
}

/* ---- Another one instead ---- */
function Other({ c }: { c: Ctx }) {
  const { m, a } = c;
  const lead = m.lead([], c.task?.id);
  const all = [lead.one, ...lead.rest, ...lead.not].filter((t): t is MTask => !!t).filter((t, i, l) => l.findIndex((x) => x.id === t.id) === i).slice(0, 4);
  return (
    <Says c={c} title={all.length ? 'What would you rather do?' : SAY.empty[m.world]} sub={c.task && all.length ? `${cap1(said(c.task.title))} waits for you` : undefined}>
      <div className={css.list}>
        {all.map((t) => (
          <Choice key={t.id} small={cap1(because(t))} end={dur(real(t, m.past))} onClick={() => void a.take(t.id)}>
            {t.title}
          </Choice>
        ))}
      </div>
      <Foot>
        <Never>{c.task ? 'Stay with this one' : 'Nothing, thanks'}</Never>
      </Foot>
    </Says>
  );
}

/* ---- The last look, the finish line, its steps ---- */
function Last({ c }: { c: Ctx }) {
  const { m, a, where } = c;
  const task = c.task!;
  const ticks = useTalkState((s) => s.ticks);
  const steps = orderedSteps(m.d.steps, task.id);
  const who = m.task(task).who?.trim() || null;
  const own = steps.some((s) => !s.done);
  // Once its own steps are ticked they stay on the card.
  const [withSteps] = useState(own);
  const rows =
    withSteps || own
      ? steps.map((s) => ({ id: s.id, title: s.title, on: s.done, tick: () => void a.tickStep(s.id) }))
      : lastBits(who).map((title, i) => ({ id: title, title, on: ticks.includes(i), tick: () => changeTalk({ ticks: ticks.includes(i) ? ticks.filter((x) => x !== i) : [...ticks, i] }) }));
  const left = rows.filter((r) => !r.on).length;
  return (
    <Says c={c} title={who ? `What is left before ${who} can have it?` : 'What is left before it’s gone?'} sub={task.title}>
      <Ticks>
        {rows.map((r) => (
          <TickRow key={r.id} on={r.on} title={r.title} onClick={r.tick} />
        ))}
      </Ticks>
      <Btn block size="mid" className={css.first} disabled={left > 0} onClick={() => void a.all(task)}>
        {!left ? 'Gone' : left < rows.length ? `${left} to go` : 'Tick them as you go'}
      </Btn>
      <Foot>
        <TextLink onClick={() => openTalk('came', where, { id: task.id })}>Hold the last bit</TextLink>
        <Never />
      </Foot>
    </Says>
  );
}
function EnoughToday({ c }: { c: Ctx }) {
  const task = c.task!;
  return (
    <Says c={c} title={SAY.enough[c.m.world]} sub={task.title}>
      <div className={css.list}>
        {FINISH.map((f) => (
          <Choice key={f.code} onClick={() => void c.a.enough(c.m.task(task), f.code)}>
            {f.words}
          </Choice>
        ))}
      </div>
      <Foot>
        <Never />
      </Foot>
    </Says>
  );
}
function Steps({ c }: { c: Ctx }) {
  const v = useVocab();
  const task = c.task!;
  const steps = orderedSteps(c.m.d.steps, task.id);
  const done = steps.filter((s) => s.done).length;
  return (
    <Says c={c} title={task.title} sub={steps.length ? `${done} of ${steps.length} done` : 'No steps yet'}>
      <Ticks>
        {steps.map((s) => (
          <TickRow key={s.id} on={s.done} title={s.title} small={s.est_min ? `${s.est_min} min` : undefined} onClick={() => void c.a.tickStep(s.id)} />
        ))}
      </Ticks>
      <Foot>
        <TextLink onClick={() => (closeTalk(), c.where === 'panel' ? void openStepsEditor(task.id) : c.a.go(`/tasks/${task.id}`))}>{steps.length ? 'Change the steps' : v.breakItUp}</TextLink>
        <Never>Close</Never>
      </Foot>
    </Says>
  );
}

const Pick = ({ c }: { c: Ctx }) => <Quiet c={c} called />;
const VIEWS: Record<Question['kind'], (p: { c: Ctx }) => ReactNode> = { round: Round, hour: Hour, held: Back, quiet: Quiet, call: Call, pick: Pick, stuck: StuckAt, way: Way, came: Came, other: Other, last: Last, enough: EnoughToday, steps: Steps };

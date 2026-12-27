// The mentor's morning, [18] to [23], at /plan: how much of the day is free, everything out of his
// head, the things of two minutes, two questions, one suggestion, the finish line. Every step is an
// address of its own, so the phone's back button goes one step back. He can stop after any of them.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { create } from 'zustand';
import { Icon } from '../../components/Icon';
import { Btn, cx, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Ask, Option, Options } from '../../components/rows';
import ui from '../../components/ui.module.css';
import { CALL_PARTS, cap1, oneSays, quickSays, said, SAY, WAITS } from '../../content/mentor';
import type { BrainDumpNote } from '../../data/db';
import { useNotes, useTasksRead } from '../../data/hooks';
import { setWait } from '../../data/mentorRepo';
import { ruleOf } from '../../data/settings';
import { addTask, BoxFullError, sortNote, updateTask } from '../../data/tasksRepo';
import { because, dur, MENTOR, quicks, real, toAsk, type MTask, type Wait } from '../../rules/mentor';
import type { Quadrant } from '../../rules/config';
import { parseQuickAdd, quickAddBox } from '../../rules/quickAdd';
import { isCallTask } from '../../rules/scene';
import { orderedSteps } from '../../rules/steps';
import { useVocab } from '../../theme/themeStore';
import { fill } from '../../theme/vocabulary';
import { useFeedback } from '../feedback';
import { lastList } from '../tasks/lastList';
import { noted } from '../tasks/SortScreen';
import { CameUp, FinishLine, Held } from './cards';
import css from './mentor.module.css';
import { markPlanned } from './offer';
import { About, Dots, Line, nextGuess } from './parts';
import { useRun } from './run';
import { useTell } from './tell';
import { useMentor, type Mentor } from './useMentor';

const STEPS = ['look', 'put', 'quick', 'ask', 'one', 'enough'] as const;
type Step = (typeof STEPS)[number];

interface Morning {
  /** The morning is going on: after a two-minute thing it goes on with the next one. */
  on: boolean;
  /** The ones he is asked about, chosen once. */
  asked: string[];
  skip: string[];
  say: string | null;
  /** His guesses for the notes, and the notes that stay notes. */
  guess: Record<string, number>;
  out: string[];
}
const FRESH: Morning = { on: false, asked: [], skip: [], say: null, guess: {}, out: [] };
export const useMorning = create<Morning & { set: (x: Partial<Morning>) => void }>()((set) => ({ ...FRESH, set }));

export function PlanScreen() {
  const { step = 'look' } = useParams();
  const m = useMentor();
  useTell('plan');
  const at = (STEPS as readonly string[]).includes(step) ? (step as Step) : 'look';
  if (at === 'put') return <PutItDown m={m} />;
  if (at === 'quick') return <Quick m={m} />;
  if (at === 'ask') return <IfItWaits m={m} />;
  if (at === 'one') return <One m={m} />;
  if (at === 'enough') return <Enough m={m} />;
  return <Look m={m} />;
}

/** The dots only while the morning goes on. */
function useDots(at: Step) {
  const on = useMorning((s) => s.on);
  return on ? <Dots at={STEPS.indexOf(at) + 1} of={STEPS.length} /> : undefined;
}

/* ---- [18] How much of the day is free ---- */
function Look({ m }: { m: Mentor }) {
  const navigate = useNavigate();
  const set = useMorning((s) => s.set);
  // A new morning starts from the beginning.
  useEffect(() => set({ ...FRESH, on: true }), [set]);
  const later = m.now > m.day.start + 120;
  const free = m.free >= MENTOR.minGap;
  const plan = free ? `${dur(m.free)} free today. We plan ${dur(m.cap)} of it, no more.` : 'The day is full as it is. One small thing is plenty.';
  // What he wanted to try this week, in his own words.
  const { own } = m.d.helps;
  return (
    <CardPage
      picture="mentor"
      top={<Dots at={1} of={STEPS.length} />}
      back={() => {
        markPlanned(m.d.day);
        navigate('/');
      }}
      say={(later ? SAY.helloLater : SAY.hello)[m.world]}
      sub={own.length ? `${plan} And you wanted to try this: ${own.map(cap1).join(', ')}.` : plan}
    >
      <Strip m={m} />
      <Btn block size="lg" className={css.button} onClick={() => navigate('/plan/put')}>
        Put it all down
      </Btn>
    </CardPage>
  );
}
/** Free time, and what is on, from when work starts to when it ends. */
function Strip({ m }: { m: Mentor }) {
  const { start, end, events } = m.day;
  const x = (at: number) => `${(Math.min(1, Math.max(0, (at - start) / (end - start))) * 100).toFixed(2)}%`;
  const w = (a: number, b: number) => `${((Math.min(end, b) - Math.max(start, a)) / (end - start)) * 100}%`;
  const hour = (at: number) => `${Math.round(at / 60) % 24}`;
  const marks = Array.from({ length: 5 }, (_, i) => hour(start + ((end - start) * i) / 4));
  return (
    <>
      <div className={css.strip} role="img" aria-label={`Free time between ${hour(start)} and ${hour(end)} o’clock`}>
        {m.gaps.map(([a, b]) => (
          <i key={a} className={css.free} style={{ left: x(a), width: w(a, b) }} />
        ))}
        {events
          .filter((e) => e.to > start && (e.leave ?? e.from) < end)
          .map((e) => (
            <i key={`${e.title}${e.from}`} className={css.taken} style={{ left: x(e.leave ?? e.from), width: w(e.leave ?? e.from, e.to) }} />
          ))}
      </div>
      <div className={css.hours} aria-hidden>
        {marks.map((h, i) => (
          <span key={i}>{h}</span>
        ))}
      </div>
    </>
  );
}

/* ---- [19] Everything out of his head ---- */
const guessOf = (n: BrainDumpNote, guess: Morning['guess']) => guess[n.id] ?? parseQuickAdd(n.text, new Date()).minutes ?? MENTOR.unknown;
const Time = ({ min, label, onTap }: { min: number; label: string; onTap?: () => void }) => (
  <button type="button" className={cx(css.time, min <= MENTOR.quick && css.quick)} onClick={onTap} disabled={!onTap} aria-label={`${label}: ${dur(min)}. Tap to change`}>
    <span>{dur(min)}</span>
  </button>
);
/** How the row of a morning goes on after "That is everything". */
function useOnward(m: Mentor) {
  const navigate = useNavigate();
  const set = useMorning((s) => s.set);
  return (o: { say?: string | null; asked?: string[]; without?: string } = {}) => {
    const tasks = m.tasks.filter((t) => t.id !== o.without);
    const asked = o.asked ?? useMorning.getState().asked;
    set({ say: o.say ?? null, asked });
    const step: Step = quicks(tasks).length ? 'quick' : tasks.some((t) => asked.includes(t.id) && !t.wait && !t.held) ? 'ask' : 'one';
    navigate(`/plan/${step}`, { replace: true });
  };
}
/** Nothing left to ask here: on to the next step, once the tasks have been read. */
function useSkip(empty: boolean, go: () => void) {
  const read = useTasksRead();
  useEffect(() => {
    if (!empty || !read) return;
    const id = setTimeout(go, 150);
    return () => clearTimeout(id);
  });
}
function PutItDown({ m }: { m: Mentor }) {
  const navigate = useNavigate();
  const { guess, out, set } = useMorning();
  const notes = [...useNotes()].sort((a, b) => a.created_at.localeCompare(b.created_at)).filter((n) => !out.includes(n.id));
  const v = useVocab();
  const say = useFeedback((s) => s.say);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const rule = ruleOf(m.d.settings);
  const tasks = m.tasks.filter((t) => !t.held);
  const byWords = (t: MTask) => {
    // Its open steps say how long it takes: the guess is on them.
    const open = orderedSteps(m.d.steps, t.id).filter((s) => !s.done);
    return open.length > 0 && open.every((s) => s.est_min);
  };
  /** Into the box it would get from the +; when that one is full, with the things that matter. */
  const put = async (title: string, day: string | null, minutes: number, run: (box: Quadrant) => Promise<unknown>): Promise<boolean> => {
    const first = quickAddBox({ title, day, time: null, minutes }, m.d.day);
    for (const box of [...new Set<Quadrant>([first, 2])])
      try {
        await run(box);
        return true;
      } catch (e) {
        if (!(e instanceof BoxFullError)) throw e;
      }
    say(`${fill(v.boxFull, { box: v.boxes[first - 1] })}. “${title}” can wait in a quick note.`);
    return false;
  };
  const add = async () => {
    const q = parseQuickAdd(text, m.d.now, rule);
    const title = (q.title || text).trim();
    if (!title) return;
    const minutes = q.minutes ?? MENTOR.unknown;
    const day = q.day && !q.by ? q.day : m.d.day;
    if (await put(title, day, minutes, (quadrant) => addTask({ title: cap1(title), list: lastList(), quadrant, estimate_min: minutes, due_date: q.by ? q.day : null, steps: [], plan_day: day, plan_time: q.by ? null : q.time }))) setText('');
  };
  const everything = async () => {
    setBusy(true);
    const added: string[] = [];
    if (text.trim()) await add();
    // What he jotted down becomes a task now, with his guess; the mentor finds a day for it.
    for (const n of notes) {
      const min = guessOf(n, guess);
      const done = await put(n.text, m.d.day, min, (box) => sortNote(n.id, box === 3 ? 'quick' : box === 1 ? 'matters' : 'week', lastList(), { day: m.d.day, time: null }, min));
      if (done) added.push(n.text);
      else set({ out: [...useMorning.getState().out, n.id] });
    }
    setSorted(added);
  };
  // The new tasks have to be on the list before the questions are chosen.
  const [sorted, setSorted] = useState<string[] | null>(null);
  const onward = useOnward(m);
  useEffect(() => {
    if (sorted?.every((title) => m.d.tasks.some((t) => t.title === title && t.status === 'open'))) onward({ asked: toAsk(m.tasks).map((t) => t.id) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorted, m.tasks]);
  return (
    <CardPage
      picture="mentor"
      blur
      back={() => navigate('/plan', { replace: true })}
      top={useDots('put')}
      talk={{ mood: 'talk', say: SAY.put[m.world] }}
      foot={
        <Btn block size="lg" disabled={busy} onClick={() => void everything()}>
          That is everything
        </Btn>
      }
    >
      <ul className={css.rows}>
        {tasks.map((t) => (
          <li key={t.id} className={css.row}>
            <span>{t.title}</span>
            <Time min={t.est} label={t.title} onTap={byWords(t) ? undefined : () => void updateTask(t.id, { estimate_min: nextGuess(t.est) })} />
          </li>
        ))}
        {notes.map((n) => (
          <li key={n.id} className={css.row}>
            <span>
              {n.text}
              <small>
                {cap1(noted(n.created_at, m.d.day))}.{' '}
                <button type="button" onClick={() => set({ out: [...out, n.id] })} aria-label={`${n.text}: leave it for later`}>
                  Leave it
                </button>
              </small>
            </span>
            <Time min={guessOf(n, guess)} label={n.text} onTap={() => set({ guess: { ...guess, [n.id]: nextGuess(guessOf(n, guess)) } })} />
          </li>
        ))}
      </ul>
      <form
        className={css.add}
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <input className={ui.input} value={text} onChange={(e) => setText(e.target.value)} placeholder="Anything else?" aria-label="Anything else?" autoComplete="off" enterKeyHint="done" />
        <button type="submit" className={css.plus} aria-label="Add">
          <Icon name="plus" size={22} />
        </button>
      </form>
    </CardPage>
  );
}

/* ---- [20] Two minutes: right away ---- */
const waiting = (t: MTask): string =>
  [t.wait === 'stuck' && t.who ? `${cap1(t.who)} is waiting` : '', t.carried ? `it has moved ${t.carried === 1 ? 'once' : `${t.carried} times`}` : ''].filter(Boolean).map((x, i) => (i ? x : cap1(x))).join(', and ') || cap1(because(t));

function Quick({ m }: { m: Mentor }) {
  const run = useRun(m);
  const dots = useDots('quick');
  const say = useMorning((s) => s.say);
  const [calls, setCalls] = useState<string[]>([]);
  const [later, setLater] = useState<'ask' | string | null>(null);
  const onward = useOnward(m);
  const navigate = useNavigate();
  const all = quicks(m.tasks);
  const t = all[0];
  const row = m.d.tasks.find((x) => x.id === (later && later !== 'ask' ? later : t?.id));
  // The last one is held or done: on to the next question.
  useSkip(!t && !later, onward);
  if (later === 'ask' && row) return <CameUp m={m} task={row} quiet onHeld={() => setLater(row.id)} back={() => setLater(null)} />;
  if (later && row) return <Held m={m} task={row} morning go="Go on with the morning" onGo={() => (setLater(null), onward({ without: row.id }))} />;
  if (!t || !row) return null;
  const steps = orderedSteps(m.d.steps, t.id).filter((s) => !s.done).map((s) => s.title);
  const parts = isCallTask(t.title) ? (steps.length ? steps.slice(0, 5) : CALL_PARTS) : [];
  return (
    <CardPage picture="mentor" back={() => navigate('/plan/put', { replace: true })} top={dots} say={say ?? quickSays(m.world, all.length)}>
      <About title={t.title}>{waiting(t)}</About>
      {parts.length > 0 && (
        <>
          <Line strong>What do you need to ask?</Line>
          <div className={cx(ui.chips, css.chips)}>
            {parts.map((p) => (
              <button key={p} type="button" aria-pressed={calls.includes(p)} className={cx(ui.chip, calls.includes(p) && ui.chipOn)} onClick={() => setCalls(calls.includes(p) ? calls.filter((x) => x !== p) : [...calls, p])}>
                {p}
              </button>
            ))}
          </div>
        </>
      )}
      <Btn block size="lg" className={css.button} onClick={() => void run.start(t.id, MENTOR.quick, { doing: parts.length ? calls.join(', ') || 'Just dial' : null })}>
        Start, 2 min
      </Btn>
      <TextLink className={css.link} onClick={() => setLater('ask')}>Not now</TextLink>
    </CardPage>
  );
}

/* ---- [21] What happens if this waits till tomorrow? ---- */
function IfItWaits({ m }: { m: Mentor }) {
  const dots = useDots('ask');
  const asked = useMorning((s) => s.asked);
  const navigate = useNavigate();
  const onward = useOnward(m);
  const [who, setWho] = useState<string | null>(null);
  // Answered here, so it is gone before the answer is saved.
  const [answered, setAnswered] = useState<string[]>([]);
  const t = m.tasks.find((x) => asked.includes(x.id) && !answered.includes(x.id) && !x.wait && !x.held);
  useSkip(!t, onward);
  if (!t) return null;
  const answer = async (wait: Wait, name: string | null = null) => {
    setAnswered([...answered, t.id]);
    setWho(null);
    await setWait(t.id, wait, name);
  };
  if (who !== null)
    return (
      <CardPage key="who" picture="mentor" back={() => setWho(null)} top={dots} say="Who is waiting?">
        <About title={t.title} />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void answer('stuck', who);
          }}
        >
          <Ask htmlFor="who-waits">A name, if you like</Ask>
          <input id="who-waits" className={ui.input} autoFocus maxLength={30} value={who} onChange={(e) => setWho(e.target.value)} autoComplete="off" enterKeyHint="done" />
          <Btn block size="lg" type="submit" className={css.button}>
            Go on
          </Btn>
        </form>
      </CardPage>
    );
  return (
    <CardPage key={t.id} picture="mentor" back={() => navigate('/plan/put', { replace: true })} top={dots} say="What happens if this waits till tomorrow?">
      <About title={t.title} />
      <Options>
        {WAITS.map((w) => (
          <Option key={w.code} icon={w.icon} onClick={() => (w.code === 'stuck' ? setWho('') : void answer(w.code))}>
            {w.words}
          </Option>
        ))}
      </Options>
    </CardPage>
  );
}

/* ---- [22] One suggestion, with its reason ---- */
function One({ m }: { m: Mentor }) {
  const { on, skip, say, set } = useMorning();
  const dots = useDots('one');
  const navigate = useNavigate();
  const run = useRun(m);
  const l = useMemo(() => m.lead(skip), [m, skip]);
  const t = l.one;
  const back = () => navigate(on ? '/plan/put' : '/', { replace: true });
  if (!t && m.enoughBig)
    return (
      <CardPage picture="chai" back={back} say="Two big things are done. That is the day." sub="The next big one waits for tomorrow. You wanted it like that.">
        <Btn block size="lg" className={css.button} to="/">Back to Today</Btn>
      </CardPage>
    );
  if (!t)
    return (
      <CardPage picture="chai" back={back} say={m.now >= m.day.end - 120 ? 'That is everything. What would you like to do with the evening?' : 'Nothing asks for today.'} sub={m.now >= m.day.end - 120 ? undefined : 'A free day is allowed.'}>
        <Btn block size="lg" className={css.button} to={m.now >= m.day.end - 120 ? '/goodnight' : '/'}>
          {m.now >= m.day.end - 120 ? 'Close the day' : 'Back to Today'}
        </Btn>
      </CardPage>
    );
  const long = real(t, m.past);
  const known = (m.past[t.kind]?.n ?? 0) >= 3;
  const time = long > t.est ? `You said ${dur(t.est)}. ${known || t.more! > 1 ? `The last ones took longer, so count on ${dur(long)}.` : `Count on ${dur(long)}, to be safe.`}` : `${dur(long)}.`;
  const names = (ts: readonly MTask[]) => ts.slice(0, 3).map((x) => said(x.title)).join(', ') + (ts.length > 3 ? ` and ${ts.length - 3} more` : '');
  const other = () => {
    const next = [...skip, t.id];
    const more = m.lead(next).one;
    if (!more || next.includes(more.id)) set({ skip: [], say: 'That was all of them. Which would be easiest to begin?' });
    else set({ skip: next, say: null });
  };
  return (
    <CardPage key={t.id} picture="mentor" back={back} top={dots} say={say ?? oneSays(m.world, said(t.title))}>
      <About title={t.title}>
        {m.enoughBig && 'Two big things are done, so a small one. '}
        {cap1(because(t))}. {time}
      </About>
      <Btn
        block
        size="lg"
        className={css.button}
        onClick={async () => {
          if (on) await run.settleDay(l);
          markPlanned(m.d.day);
          await run.begin(t);
        }}
      >
        Yes, this one
      </Btn>
      <TextLink className={css.link} onClick={other}>Another one</TextLink>
      {(l.rest.length > 0 || (on && l.not.length > 0)) && !m.d.helps.oneOnly && (
        <p className={css.then}>
          {l.rest.length > 0 && (
            <>
              <b>Then</b> {names(l.rest)}
            </>
          )}
          {l.rest.length > 0 && l.not.length > 0 && <br />}
          {l.not.length > 0 && (
            <>
              <b>Not today</b> {names(l.not)}
            </>
          )}
        </p>
      )}
    </CardPage>
  );
}

/* ---- [23] The finish line ---- */
function Enough({ m }: { m: Mentor }) {
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const run = useRun(m);
  const dots = useDots('enough');
  const on = useMorning((s) => s.on);
  // Started from a list it may be one of another day.
  const row = m.d.tasks.find((x) => x.id === sp.get('task'));
  if (!row) return null;
  const t = m.tasks.find((x) => x.id === row.id) ?? m.task(row);
  return <FinishLine m={m} task={t} top={dots} back={() => (on ? navigate('/plan/one', { replace: true }) : navigate(-1))} onPick={(e) => void run.beginWith(t, e)} />;
}

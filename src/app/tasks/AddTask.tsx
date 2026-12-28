// Add a task (docs/FEATURE-ROUND-4.md § 4): what, how long, and one tap: now, later today, this week or
// someday. Everything else sits under More. Only while he tries "a time for everything" the place in the
// day is asked for (Fit).
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Btn, cx, TextLink } from '../../components/kit';
import { CardPage } from '../../components/Page';
import { Ask, Chips, Option, Options, Row, Switch } from '../../components/rows';
import { StepsEditor, type EditableStep } from '../../components/StepsEditor';
import { TimeField } from '../../components/TimeField';
import ui from '../../components/ui.module.css';
import type { Task } from '../../data/db';
import { useHelps, useNotes, useSettings } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { clockOf, ruleOf } from '../../data/settings';
import { addTask, deleteTask, takeUp, unsortNote, type NewTask } from '../../data/tasksRepo';
import { addRow, type AddTo } from '../../rules/addLine';
import { fitLine, fitRows, nudge, type DayStop } from '../../rules/fit';
import { partnerName } from '../../rules/partner';
import { parsePlan } from '../../rules/planKinds';
import { parseQuickAdd } from '../../rules/quickAdd';
import { lengthLabel, minutesLeft, type RouteStop } from '../../rules/route';
import { type TaskList } from '../../rules/tasks';
import { isCallTask } from '../../rules/scene';
import { TRY, wantedOf } from '../../rules/tries';
import { dayFor } from '../../rules/typedTime';
import { askFirst } from '../askFirst';
import { DueField } from '../DueField';
import { useFeedback } from '../feedback';
import { beforeLabel, dueLabel } from '../taskLabels';
import { useDay } from '../useDay';
import { useWhen } from '../useWhen';
import { usePlanned } from '../day/usePlanner';
import { addedTo } from '../useAddLine';
import { useWide } from '../../theme/useWide';
import { PLAN } from '../../rules/dayPlan';
import { doneAround, endsOf } from '../../rules/planner';
import { daysBetween } from '../../rules/day';
import { weekdayOf } from '../../rules/notes';
import { dayMonth } from '../../rules/slipWeeks';
import { WhenPicker, type When } from '../WhenPicker';
import { lastList, rememberList } from './lastList';
import { ListPicker } from './OneTask';
import css from './tasks.module.css';
import { time12 } from '../../rules/clock12';

type Span = 'today' | 'week' | 'someday';
const SPANS: readonly (readonly [Span, string])[] = [['today', 'Later today'], ['week', 'This week'], ['someday', 'Someday']];

export interface AddStart {
  title?: string;
  noteId?: string | null;
  list?: TaskList;
  when?: When;
  minutes?: number | null;
  event?: NewTask['event'];
}
let draftSeq = 0;

export function AddTask({ start = {}, onClose }: { start?: AddStart; onClose: (added: boolean) => void }) {
  const d = useDay();
  const today = d.day;
  const planned = usePlanned(d);
  const wide = useWide();
  const settings = useSettings();
  const rule = ruleOf(settings);
  const report = useFeedback((s) => s.report);
  const navigate = useNavigate();
  const note = useNotes().find((n) => n.id === start.noteId);
  const [step, setStep] = useState<'what' | 'fit' | 'other'>('what');
  const [text, setText] = useState(start.title ?? '');
  const [minutes, setMinutes] = useState<number | null>(start.minutes ?? null);
  const [list, setList] = useState<TaskList>(start.list ?? lastList());
  const [starred, setStarred] = useState(false);
  const [again, setAgain] = useState(false);
  /** The day and time under More; undefined: he didn't say. */
  const [exact, setExact] = useState<When>(start.when ?? { day: undefined, time: null });
  const [due, setDue] = useState<string | null>(null);
  const [steps, setSteps] = useState<EditableStep[]>([]);
  const [more, setMore] = useState(false);
  /** What was read in the line and tapped away again. */
  const [drop, setDrop] = useState<ReadonlySet<string>>(new Set());
  /** With an idea he tries (rules/tries.ts): the first step, and who could help. */
  const [first, setFirst] = useState('');
  const [who, setWho] = useState('');
  const [nudged, setNudged] = useState(false);
  const helps = useHelps();
  const field = useRef<HTMLInputElement>(null);
  const firstField = useRef<HTMLInputElement>(null);
  const whoField = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), []);
  useEffect(() => {
    if (note) setText((t) => t || note.text);
  }, [note]);

  // "gym at 7 tomorrow": the day, the time and the length are taken out of the line.
  const asIs = !!start.event || !!start.noteId;
  const read = useMemo(() => parseQuickAdd(asIs ? '' : text, new Date(), rule), [asIs, text, rule]);
  const got = { day: drop.has('day') ? null : read.day, time: drop.has('time') ? null : read.time, minutes: drop.has('minutes') ? null : read.minutes };
  const title = (asIs || !read.title ? text : read.title).trim();
  const by = !!read.by && !!got.day;
  const length = minutes ?? got.minutes;
  const plan = useMemo(() => (asIs ? null : parsePlan(text, new Date(), partnerName(settings.partnerName), rule)), [asIs, text, settings.partnerName, rule]);
  const when: When | null = exact.day !== undefined ? exact : !by && (got.day || got.time) ? { day: got.day ?? today, time: got.time } : null;
  const wanted = wantedOf(helps, { minutes: length, steps: steps.length, day: when?.day ?? null, time: when?.time ?? null }, today);
  const parts = [
    got.day && { k: 'day', label: by && got.day > today ? beforeLabel(got.day, today) : dueLabel(got.day, today) },
    got.time && { k: 'time', label: time12(got.time) },
    got.minutes && !minutes && { k: 'minutes', label: `${got.minutes} min` },
  ].filter((x) => !!x);

  const save = async (to: AddTo, w: When | null = when) => {
    const row = addRow({ day: w ? (w.day ?? today) : by ? got.day : null, time: w ? w.time : null, by: !w && by }, to, today, starred);
    if (due) row.due_date = due;
    const t = await addTask({ title, list, estimate_min: length, remind_again: again, steps: first.trim() && !steps.length ? [{ title: first.trim(), est_min: null }] : steps, fromNoteId: start.noteId ?? undefined, event: start.event, ...row });
    if (wanted.who && who.trim()) await askFirst({ title, list, day: row.plan_day }, who);
    rememberList(list);
    const back = to === 'now' ? await takeUp(t, clockOf(settings)) : null;
    const { noteId } = start;
    report(NOTHING, { text: to === 'now' ? 'It is on now' : addedTo(row, today), undo: async () => (await back?.(), await deleteTask(t.id), noteId && (await unsortNote(noteId))) });
    onClose(true);
  };
  const go = (to: AddTo) => {
    if (!title) return field.current?.focus();
    // Asked once; only what is longer than an hour can't have a day without its first step.
    const needs = wantedOf(helps, { minutes: length, steps: steps.length, day: when?.day ?? (to === 'today' ? today : null), time: when?.time ?? null }, today);
    const step = needs.step && !first.trim();
    if (step && (needs.step === 'must' ? to !== 'someday' || !!when : !nudged)) return setNudged(true), firstField.current?.focus();
    if (needs.who && !who.trim() && !nudged) return setNudged(true), whoField.current?.focus();
    if (needs.time) return setStep('fit');
    void save(to);
  };
  const takes = length ?? (steps.reduce((n, s) => n + (s.est_min ?? 0), 0) || PLAN.usual);
  const ends = title && !d.dateDay && !d.away && (!when || when.day === today) ? `${doneAround(endsOf(planned, { more: takes }).at)} with this one.` : null;

  if (step === 'fit')
    return (
      <Fit title={title} minutes={length} onPut={(w) => void save('line', w)} onOther={() => setStep('other')} back={() => setStep('what')} />
    );
  if (step === 'other')
    return (
      <NotToday title={title} today={today} back={() => setStep('fit')} onPick={(w, s) => void save(w.day ? 'line' : s, w.day ? w : null)} />
    );
  return (
    <CardPage picture="work" back={() => onClose(false)} label="Add a task">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          // The keyboard's own "done" only puts it away on the phone: what happens next is one tap.
          if (when) go('line');
          else if (wide) go('today');
          else field.current?.blur();
        }}
      >
        <Ask htmlFor="task-title">What needs doing?</Ask>
        <input id="task-title" ref={field} className={css.big} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type it" autoComplete="off" enterKeyHint="done" maxLength={200} />
        {parts.length > 0 && (
          <div className={css.read}>
            {parts.map((p) => (
              <button key={p.k} type="button" onClick={() => setDrop(new Set([...drop, p.k]))} aria-label={`${p.label}. Tap to take it out`}>
                {p.label}
                <Icon name="close" size={14} />
              </button>
            ))}
          </div>
        )}
        <Ask>How long, roughly?</Ask>
        <Lengths value={length} onChange={setMinutes} also={start.minutes} long={helps.cutOver !== null || helps.askWho !== null} />
        {wanted.step && (
          <>
            <Ask htmlFor="first-step">The first thing I do is…</Ask>
            <input id="first-step" ref={firstField} className={ui.input} value={first} onChange={(e) => setFirst(e.target.value)} placeholder={wanted.step === 'must' ? 'Something you can do in ten minutes' : 'One small thing'} autoComplete="off" enterKeyHint="next" maxLength={120} />
          </>
        )}
        {wanted.who && (
          <>
            <Ask htmlFor="ask-who">Who could you ask first?</Ask>
            <input id="ask-who" ref={whoField} className={ui.input} value={who} onChange={(e) => setWho(e.target.value)} placeholder="A name, or nobody" autoComplete="off" enterKeyHint="next" maxLength={40} />
          </>
        )}
        {more && (
          <div className={css.more}>
            <Ask>On a certain day?</Ask>
            <WhenPicker value={exact} onChange={setExact} minutes={length} />
            <DueField value={due} onChange={setDue} />
            <Ask>Work or personal?</Ask>
            <ListPicker value={list} onChange={setList} />
            <Row title="Star it" small="It matters, and stays today">
              <Switch on={starred} label="Star it" onChange={setStarred} />
            </Row>
            <Row title="Keep reminding me" small="Three times, ten minutes apart, until you answer">
              <Switch on={again} label="Keep reminding me" onChange={setAgain} />
            </Row>
            <Ask>In small steps?</Ask>
            <StepsEditor
              steps={steps}
              onAdd={(t) => setSteps([...steps, { id: `draft-${++draftSeq}`, title: t, est_min: null }])}
              onEdit={(id, p) => setSteps(p.title !== undefined && !p.title.trim() ? steps.filter((x) => x.id !== id) : steps.map((x) => (x.id === id ? { ...x, ...p, title: (p.title ?? x.title).trim() } : x)))}
              onRemove={(id) => setSteps(steps.filter((x) => x.id !== id))}
              onReorder={(ids) => setSteps(ids.map((id) => steps.find((x) => x.id === id)!).filter(Boolean))}
            />
          </div>
        )}
        {when ? (
          <Btn type="submit" block size="lg" className={css.save} disabled={!title}>
            {when.day === today && when.time ? `Add at ${time12(when.time)}` : addOn(when, today)}
          </Btn>
        ) : (
          <>
            <Btn block size="lg" icon="play" className={css.save} disabled={!title} onClick={() => go('now')}>
              Take it up now
            </Btn>
            <div className={css.spans}>
              {SPANS.map(([to, label]) => (
                <Btn key={to} line size="mid" disabled={!title} onClick={() => go(to)}>
                  {label}
                </Btn>
              ))}
            </div>
          </>
        )}
        {ends && <p className={css.ends}>{ends}</p>}
        <div className={css.links}>
          <TextLink onClick={() => setMore(!more)}>{more ? 'Less' : 'More'}</TextLink>
          {(plan || more) && !start.event && !start.noteId && <TextLink onClick={() => navigate(`/us/plans/new?text=${encodeURIComponent(text)}`, { replace: true })}>{plan ? 'Make it a plan' : 'A plan or a trip'}</TextLink>}
        </div>
      </form>
    </CardPage>
  );
}

const LENGTHS = [2, 10, 30, 60];
/** 2 min, 10 min, 30 min, 1 hour, and the length of an event as it is. */
export function Lengths({ value, onChange, also, long }: { value: number | null; onChange: (m: number | null) => void; also?: number | null; /** Two hours as well: he tries something with long ones. */ long?: boolean }) {
  const all = [...new Set([...LENGTHS, ...(long ? [TRY.long * 2] : []), ...[also, value].filter((m): m is number => !!m)])].sort((a, b) => a - b);
  return <Chips label="How long, roughly?" value={value ?? undefined} options={all.map((m) => ({ value: m, label: m === 60 ? '1 hour' : m === 120 && long ? '2 hours' : lengthLabel(m) }))} onChange={(m) => onChange(m === value ? null : m)} />;
}

const stopOf = (s: RouteStop<Task>, minutes: number | null): DayStop => ({ id: s.id, time: s.time!, title: s.title, minutes });
const PX_PER_STEP = 9;

function Fit({ title, minutes, onPut, onOther, back }: { title: string; minutes: number | null; onPut: (w: { day: string; time: string }) => void; onOther: () => void; back: () => void }) {
  const d = useDay();
  const w = useWhen();
  const [moved, setMoved] = useState<{ day: string; time: string } | null>(null);
  const [holding, setHolding] = useState(false);
  const from = useRef<{ y: number; time: string } | null>(null);
  const { now, later } = d.route;
  const gap = w.gap(d.day, minutes);
  const at = moved ?? (gap ? { day: d.day, time: gap } : null);
  if (!at)
    return (
      <CardPage picture="plan" back={back} say="When then?" sub={`There is no ${lengthLabel(minutes ?? 30)} in one piece left today.`}>
        <Btn block size="lg" className={css.save} onClick={onOther}>
          Pick another day
        </Btn>
        <div className={css.links}>
          <TextLink onClick={() => setMoved({ day: d.day, time: nudge('00:00', 0, d.clockMin) })}>I’ll find a place myself</TextLink>
        </div>
      </CardPage>
    );
  const { day, time } = at;
  const isToday = day === d.day;
  const stops = isToday ? [...(now?.plan_day === d.day && now.plan_time ? [stopOf({ id: now.id, kind: 'task', title: now.title, time: now.plan_time, task: now }, minutesLeft(now, d.steps))] : []), ...later.filter((s) => !s.late).map((s) => stopOf(s, s.task ? minutesLeft(s.task, d.steps) : null))] : w.stops(day);
  const first = isToday ? d.clockMin : 0;
  const move = (t: string, by: number) => setMoved({ day, time: nudge(t, by, first) });
  const mine: DayStop = { id: 'new', time, title, minutes };
  const drag = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      from.current = { y: e.clientY, time };
      setHolding(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => from.current && move(from.current.time, Math.round((e.clientY - from.current.y) / PX_PER_STEP) * 5),
    onPointerUp: () => ((from.current = null), setHolding(false)),
    onPointerCancel: () => ((from.current = null), setHolding(false)),
    onKeyDown: (e: KeyboardEvent) => {
      const by = { ArrowUp: -5, ArrowDown: 5, PageUp: -60, PageDown: 60 }[e.key];
      if (!by) return;
      e.preventDefault();
      move(time, by);
    },
  };
  return (
    <CardPage picture={isCallTask(title) ? 'call' : 'plan'} back={back} say={!isToday ? `Tomorrow at ${time12(time)}` : moved ? time12(time) : `It fits at ${time12(time)}`} sub={`${isToday ? '' : 'That time has passed today. '}${fitLine(stops, mine)} Drag it, or type a time.`} label={`${title}: when today?`}>
      <ul className={css.day}>
        {fitRows(stops, mine).map((s) =>
          s.id === mine.id ? (
            <li key={s.id}>
              <div {...drag} className={cx(css.hour, css.mine, holding && css.holding)} role="slider" tabIndex={0} aria-label={`${title}, drag to move it`} aria-valuetext={time12(time)} aria-valuenow={Number(time.replace(':', ''))} aria-valuemin={0} aria-valuemax={2355}>
                <span>{time12(s.time)}</span>
                <b className={ui.cut}>{s.title}</b>
                <small>{lengthLabel(s.minutes)}</small>
              </div>
            </li>
          ) : (
            <li key={s.id} className={css.hour}>
              <span>{time12(s.time)}</span>
              <b className={ui.cut}>{s.title}</b>
              <small>{lengthLabel(s.minutes)}</small>
            </li>
          ),
        )}
      </ul>
      <div className={css.typed}>
        <button type="button" className={ui.chip} aria-label="Five minutes earlier" onClick={() => move(time, -5)}>
          −5
        </button>
        <TimeField up={d.up} value={time} onTime={(t) => setMoved({ day: dayFor(t, d.day, d.clockMin), time: t })} />
        <button type="button" className={ui.chip} aria-label="Five minutes later" onClick={() => move(time, 5)}>
          +5
        </button>
      </div>
      <Btn block size="lg" className={css.save} onClick={() => onPut(at)}>
        {isToday ? `Add at ${time12(time)}` : `Add tomorrow at ${time12(time)}`}
      </Btn>
      <div className={css.links}>
        <TextLink onClick={onOther}>Pick another day</TextLink>
      </div>
    </CardPage>
  );
}

/** "Add on Thursday at 11:00 am", "Add tomorrow", "Add on 12 January". */
function addOn({ day, time }: When, today: string): string {
  if (!day) return 'Add it';
  const n = daysBetween(today, day);
  return `Add ${n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `on ${n < 7 ? weekdayOf(day) : dayMonth(day)}`}${time ? ` at ${time12(time)}` : ''}`;
}

function NotToday({ title, today, back, onPick }: { title: string; today: string; back: () => void; onPick: (w: When, s: Span) => void }) {
  const w = useWhen();
  const [day, setDay] = useState<When | null>(null);
  const none = { day: null, time: null };
  const { needsTime } = useHelps();
  if (day)
    return (
      <CardPage picture="plan" back={() => setDay(null)} say="Which day?" sub={title}>
        <div className={css.more}>
          <WhenPicker value={day} onChange={setDay} minutes={null} unsure={false} />
        </div>
        <Btn block size="lg" className={css.save} disabled={!day.day || (needsTime && day.day === today && !day.time)} onClick={() => onPick(day, 'week')}>
          {addOn(day, today)}
        </Btn>
      </CardPage>
    );
  return (
    <CardPage picture="plan" back={back} say="When then?" sub={title}>
      <Options>
        <Option icon="sun" onClick={() => onPick({ day: w.tomorrow, time: null }, 'week')}>
          Tomorrow
        </Option>
        <Option icon="cal" onClick={() => onPick(none, 'week')}>
          This week
        </Option>
        <Option icon="cloud" onClick={() => onPick(none, 'someday')}>
          Someday
        </Option>
        <Option icon="clock" onClick={() => setDay({ day: undefined, time: null })}>
          Another day
        </Option>
      </Options>
      {!needsTime && (
        <div className={css.links}>
          <TextLink onClick={() => onPick({ day: today, time: null }, 'today')}>Today, any time</TextLink>
        </div>
      )}
    </CardPage>
  );
}

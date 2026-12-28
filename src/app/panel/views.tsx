// What the pop-up looks like: tiny, small, open, the line to add something, its menu, and what was
// just done (pages 04 and 05 of round 4).
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Fit } from '../../components/Fit';
import { Icon, type IconName } from '../../components/Icon';
import { Btn, cx, IconBtn, TextLink } from '../../components/kit';
import { Chips, Switch } from '../../components/rows';
import type { useJustNow } from '../../components/Toast';
import ui from '../../components/ui.module.css';
import type { FocusSession, Task } from '../../data/db';
import { NOTHING } from '../../data/outcome';
import { extendFocus } from '../../data/tasksRepo';
import { useNow } from '../../data/hooks';
import { hidePanel, openInMain, startPanelDrag } from '../../platform/desktop';
import { setPopup, usePopup, usePopupCan } from '../../platform/popupPrefs';
import type { AddTo } from '../../rules/addLine';
import { cleanCapture } from '../../rules/capture';
import { at12, say12 } from '../../rules/clock12';
import { addDays, dayStart } from '../../rules/day';
import { ACT_LABEL, type DeckCard } from '../../rules/deck';
import { endedMsLeft } from '../../rules/panel';
import { HIDE_MIN, hidings, type PopupSize } from '../../rules/popup';
import type { Picture } from '../../rules/scene';
import { roundArt } from '../../scenes/pictures';
import { ScenePlayer } from '../../scenes/ScenePlayer';
import { useLight } from '../../theme/light';
import { useThemeStore } from '../../theme/themeStore';
import { WayBack } from '../day/NowCard';
import { usePlanned } from '../day/usePlanner';
import { useFeedback } from '../feedback';
import { openTalk } from '../mentor/talk';
import type { Mentor } from '../mentor/useMentor';
import { useAddLine } from '../useAddLine';
import type { PanelActions } from './usePanelActions';
import s from './panel.module.css';

/** What is on, as all three sizes show it. */
export interface On {
  card: DeckCard;
  task: Task | null;
  running: FocusSession | null;
  sub: string;
  title: string;
  /** What the mentor says as a clock starts, for a moment. */
  line: string | null;
  picture: Picture;
  steps: number;
  step: { n: number; title: string } | null;
  /** A break, or the day is closed: no button. */
  quiet: boolean;
  /** A question is about to come. */
  glow: boolean;
  /** Something waits for him. */
  waits: boolean;
  /** "Call the mentor". */
  call: () => void;
  drag: typeof startPanelDrag;
}

/** The round picture of what he is doing, with how far along as a ring round it. */
function Round({ on, children }: { on: On; children?: ReactNode }) {
  const theme = useThemeStore((x) => x.theme);
  const light = useLight();
  const { f } = on.card;
  return (
    <span className={cx(s.round, on.glow && s.glow)}>
      <img src={roundArt(on.picture, theme, light)} alt="" draggable={false} />
      <svg viewBox="0 0 66 66" aria-hidden>
        <circle cx="33" cy="33" r="31" fill="none" stroke="var(--ln)" strokeWidth="3" />
        {f !== null && !on.quiet && <circle cx="33" cy="33" r="31" fill="none" stroke="var(--acc)" strokeWidth="3.6" strokeLinecap="round" pathLength={1} strokeDasharray={`${f} 1`} />}
      </svg>
      {children}
    </span>
  );
}

/** "18 min", "Time", "+3 min": what the pill of the tiny one says. */
export function pill(f: Pick<FocusSession, 'started_at' | 'planned_min'> | null, now: number): string | null {
  if (!f) return null;
  const left = endedMsLeft(f.started_at, f.planned_min, now);
  if (left > 0) return `${Math.ceil(left / 60_000)} min`;
  const over = Math.floor((now - Date.parse(f.started_at)) / 60_000) - f.planned_min;
  return over < 1 ? 'Time' : over < 60 ? `+${over} min` : '+1 h';
}
export function Tiny({ on, onOpen }: { on: On; onOpen: () => void }) {
  const says = pill(on.running, useNow(1000).getTime());
  return (
    <button type="button" className={s.tiny} data-drag onPointerDown={on.drag} onClick={onOpen} aria-label={`${on.title}. ${on.sub}. Make it bigger${on.waits ? '. Something waits for you' : ''}`}>
      <Round on={on}>{on.waits && <i className={s.dot} />}</Round>
      {says && <span className={s.pill}>{says}</span>}
    </button>
  );
}

const iconOf = (c: DeckCard): IconName => (c.act === 'done' || c.act === 'yes' ? 'tick' : c.act === 'start' || c.act === 'live' || c.act === 'goon' ? 'play' : c.act === 'add' || c.act === 'pages' ? 'plus' : c.act === 'stop' ? 'pause' : 'chev');
/** The word on its button: "Step done" as long as it has steps. */
const wordOf = (on: On): string => (on.card.act === 'done' && on.step ? 'Step done' : on.card.act ? ACT_LABEL[on.card.act] : '');

export function Strip({ on, act, menu, onOpen, onMenu }: { on: On; act: PanelActions; menu: boolean; onOpen: () => void; onMenu: () => void }) {
  const { card, task, running } = on;
  const done = { ...card, act: 'done' as const };
  return (
    <section className={cx(s.paper, s.strip)} aria-label="Now" onPointerDown={on.drag}>
      <button type="button" className={s.face} data-drag onClick={on.call} aria-label="Call the mentor">
        <Round on={on} />
      </button>
      <button type="button" className={s.what} data-drag onClick={onOpen} aria-label={`${on.title}. ${on.sub}. Open the pop-up`}>
        {on.line ? (
          <span className={s.says} role="status">
            {on.line}
          </span>
        ) : (
          <>
            <span className={s.sub}>
              <Fit>{on.sub}</Fit>
            </span>
            <span className={s.title}>{on.title}</span>
          </>
        )}
      </button>
      {!on.quiet &&
        (task ? (
          <>
            <IconBtn icon={running ? 'pause' : 'play'} size={21} label={`${running ? 'Pause' : card.act === 'goon' ? 'Go on' : 'Start'}: ${task.title}`} className={s.side} onClick={() => void (running ? act.pause(running.id) : card.act === 'goon' ? act.takeUp(task.id) : act.start(task))} />
            <button type="button" className={cx(ui.btn, ui.primary, s.act)} onClick={() => void act.run(done)} aria-label={`${on.step ? 'Step done' : 'Done'}: ${task.title}`}>
              <Icon name="tick" size={22} />
            </button>
          </>
        ) : (
          card.act && (
            <button type="button" className={cx(ui.btn, ui.primary, s.act)} onClick={() => void act.run(card)} aria-label={`${wordOf(on)}: ${card.title}`}>
              <Icon name={iconOf(card)} size={22} />
            </button>
          )
        ))}
      <IconBtn icon="more" label={menu ? 'Close size and hiding' : 'Size and hiding'} className={s.side} onClick={onMenu} />
    </section>
  );
}

/* ---- Open ---- */
/** How far the picture is moved up, so that his face is in the window (360 px wide). */
const UP: Partial<Record<Picture, number>> = { apart: 160, bus: 165, bus_2: 165, car: 225, car_2: 215, rest: 185, sleep: 225, pushups: 225, dinner: 140, game: 125, work: 120, read: 125, movie: 130, movie_1: 130, train: 125, train_2: 125, bike: 120, bike_2: 120 };
export function Open({ on, m, act, onSmall, onMenu }: { on: On; m: Mentor; act: PanelActions; onSmall: () => void; onMenu: () => void }) {
  const { card, task, running } = on;
  return (
    <section className={cx(s.paper, s.open)}>
      <header className={s.view} style={{ '--y': `-${UP[on.picture] ?? 97}px` } as CSSProperties} onPointerDown={on.drag}>
        <ScenePlayer name={on.picture} className={s.picture} />
        <button type="button" className={cx(s.ro, on.glow && s.glow)} data-drag onClick={on.call} aria-label="Call the mentor" />
        <span className={s.window}>
          <IconBtn icon="more" size={22} label="Size and hiding" onClick={onMenu} />
          <IconBtn icon="minus" size={20} label="Make it small" onClick={onSmall} />
        </span>
      </header>
      <div className={s.in}>
        <div className={s.now}>
          <button type="button" className={s.what} onClick={() => (task ? openTalk('steps', 'panel', { id: task.id }) : void openInMain('/'))} aria-label={task ? `${on.title}, its steps` : on.title}>
            <span className={s.sub}>{on.sub}</span>
            <span className={s.title}>{on.title}</span>
            {on.step && <span className={cx(s.sub, ui.cut)}>{`Step ${on.step.n} of ${on.steps}: ${on.step.title}`}</span>}
          </button>
          {running && <IconBtn icon="pause" size={22} label="Pause" className={s.side} onClick={() => void act.pause(running.id)} />}
        </div>
        <div className={s.buttons}>
          {!on.quiet && card.act && <Btn size="mid" onClick={() => void act.run(card)}>{wordOf(on)}</Btn>}
          {running ? (
            <Btn size="mid" className={s.calm} onClick={() => void extendFocus(running.id, 15)}>
              +15 min
            </Btn>
          ) : (
            task && (card.act === 'start' || card.act === 'goon') && (
              <Btn size="mid" className={s.calm} onClick={() => void act.run({ ...card, act: 'done' })}>
                Done
              </Btn>
            )
          )}
          <Btn size="mid" className={s.calm} onClick={on.call}>
            Help me
          </Btn>
        </div>
        <WayBack d={m.d} className={s.back} />
        <AddLine />
        <Then m={m} act={act} />
        <TextLink onClick={() => void openInMain('/')}>Move things in the app</TextLink>
      </div>
    </section>
  );
}
/** The line to add a task: Enter puts it on the list, Ctrl Enter takes it up now. */
function AddLine() {
  const add = useAddLine('hours');
  const report = useFeedback((x) => x.report);
  const [text, setText] = useState('');
  const save = async (e: FormEvent, to: AddTo) => {
    e.preventDefault();
    const t = cleanCapture(text);
    if (!t) return;
    setText('');
    const got = await add.add(t, to);
    if (got) report(NOTHING, { undo: got.undo, text: got.say });
  };
  return (
    <form onSubmit={(e) => void save(e, 'line')}>
      <input className={cx(ui.input, s.input)} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.ctrlKey && void save(e, 'now')} placeholder="Add a task: call Asha 15" title="Enter puts it on the list, Ctrl Enter takes it up now" aria-label="Add a task" autoComplete="off" maxLength={200} />
    </form>
  );
}
const NEXT = 4;
/** The next four of his day; ▷ takes one up at once. */
function Then({ m, act }: { m: Mentor; act: PanelActions }) {
  const plan = usePlanned(m.d);
  const rows = [
    ...plan.tasks.filter((t) => t.at !== null && !t.lunch).map((t) => ({ id: t.id, title: t.title, at: t.at!, go: true })),
    ...plan.fixed.filter((f) => f.look === 'event' && !f.task && f.from >= plan.now).map((f) => ({ id: f.id, title: f.title, at: f.from, go: false })),
  ].sort((a, b) => a.at - b.at);
  const loose = plan.tasks.filter((t) => t.group === 'today' && t.at === null && !t.lunch).map((t) => ({ id: t.id, title: t.title, at: null, go: true }));
  const all = [...rows, ...loose].filter((r) => r.id !== m.d.focus?.task_id && r.id !== m.d.waiting?.taskId).slice(0, NEXT);
  return (
    <ul className={s.then} aria-label="What comes next">
      {all.map((r) => (
        <li key={r.id}>
          <span>{r.at === null ? 'Any time' : say12(r.at)}</span>
          <b className={ui.cut}>{r.title}</b>
          {r.go && <IconBtn icon="play" size={19} label={`Take it up now: ${r.title}`} className={s.side} onClick={() => void act.take(r.id)} />}
        </li>
      ))}
    </ul>
  );
}

/* ---- "What needs doing?" ---- */
const KEEP = [
  ['today', 'Later today'],
  ['week', 'This week'],
  ['someday', 'Someday'],
] as const;
export function AddView({ picture, onBack, onSmall }: { picture: Picture; onBack: () => void; onSmall: () => void }) {
  const add = useAddLine('hours');
  const [text, setText] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const t = cleanCapture(text);
  const run = async (to: AddTo) => {
    if (!t) return;
    setText('');
    setSaved((await add.add(t, to))?.say ?? null);
    if (to === 'now') onBack();
  };
  return (
    <section className={cx(s.paper, s.add)} onKeyDown={(e) => e.key === 'Escape' && onBack()}>
      <ScenePlayer name={picture} blur className={s.picture} />
      <header className={s.top} onPointerDown={startPanelDrag}>
        <IconBtn icon="back" label="Back" className={cx(ui.glass, s.round44)} onClick={onBack} />
        <span className={cx(s.window, s.inTop)}>
          <IconBtn icon="minus" size={20} label="Make it small" onClick={onSmall} />
          <IconBtn icon="close" size={20} label={`Hide for ${HIDE_MIN} minutes`} onClick={() => hide(Date.now() + HIDE_MIN * 60_000)} />
        </span>
      </header>
      <div className={cx(ui.glass, ui.solid, s.sheet)}>
        <h2>What needs doing?</h2>
        <form onSubmit={(e) => (e.preventDefault(), void run('line'))}>
          <input ref={input} className={ui.input} value={text} onChange={(e) => (setText(e.target.value), setSaved(null))} onKeyDown={(e) => e.key === 'Enter' && e.ctrlKey && (e.preventDefault(), void run('now'))} placeholder="Call the bank, 15 min" aria-label="What needs doing?" enterKeyHint="done" autoComplete="off" maxLength={200} />
          <Btn block icon="play" disabled={!t} onClick={() => void run('now')}>
            Take it up now
          </Btn>
          <p className={s.says}>{t ? add.says(add.read(text)) : 'Or keep it for'}</p>
          <div className={s.keeps}>
            {KEEP.map(([to, label]) => (
              <Btn key={to} line size="mid" disabled={!t} onClick={() => void run(to)}>
                {label}
              </Btn>
            ))}
          </div>
        </form>
        <p className={s.hint} role="status">
          {saved ?? 'Enter is later today, Ctrl Enter is now'}
        </p>
      </div>
    </section>
  );
}

/* ---- Size and hiding ---- */
const hide = (till: number) => (setPopup({ till }), void hidePanel(till));
const SIZES: readonly { value: PopupSize; label: string }[] = [
  { value: 'tiny', label: 'Tiny' },
  { value: 'small', label: 'Small' },
  { value: 'open', label: 'Open' },
];
export function Menu({ m, onSize, onClose }: { m: Mentor; onSize: (to: PopupSize) => void; onClose: () => void }) {
  const prefs = usePopup();
  const can = usePopupCan();
  const plan = usePlanned(m.d);
  const now = m.d.now.getTime();
  const zero = dayStart(m.d.day, 0).getTime();
  const next = plan.fixed.filter((f) => f.look === 'event' && !f.task && f.from > plan.now).sort((a, b) => a.from - b.from)[0];
  const morning = dayStart(addDays(m.d.evening, 1), 0).getTime() + (Number(m.d.hours.wake.slice(0, 2)) * 60 + Number(m.d.hours.wake.slice(3))) * 60_000;
  const long = hidings(now, next ? { title: next.title, at: zero + next.from * 60_000, clock: say12(next.from) } : null, morning);
  return (
    <section className={cx(s.paper, s.menu)} aria-label="Size and hiding" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <h2>Size and hiding</h2>
      <Chips label="Size" value={prefs.size} options={SIZES} onChange={onSize} />
      <div className={s.switches}>
        <div>
          <span>See-through when I don’t use it</span>
          <Switch on={prefs.fade} label="See-through when I don’t use it" onChange={(fade) => setPopup({ fade })} />
        </div>
        {can.private && (
          <div>
            <span>
              Not seen when I share my screen
              <small>Not in your own screenshots either</small>
            </span>
            <Switch on={prefs.private} label="Not seen when I share my screen" onChange={(is) => setPopup({ private: is })} />
          </div>
        )}
      </div>
      <h3>Hide it</h3>
      <div className={s.hide}>
        {long.map((h) => (
          <Btn key={h.label} size="mid" className={s.calm} aria-label={`Hide it: ${h.label}, back at ${at12(new Date(h.till))}`} onClick={() => hide(h.till)}>
            <span className={ui.cut}>{h.label}</span>
          </Btn>
        ))}
      </div>
      <div className={s.foot}>
        <TextLink onClick={onClose}>Close</TextLink>
        <TextLink onClick={() => void openInMain()}>Open the app</TextLink>
      </div>
    </section>
  );
}

/** What was just done, with its Undo, for a moment. */
export function Just({ just }: { just: NonNullable<ReturnType<typeof useJustNow>> }) {
  return (
    <section className={cx(s.paper, s.just)} role="status" key={just.id}>
      <span>
        <b>{just.title}</b>
        {just.sub.length > 0 && <small>{just.sub.join(' ')}</small>}
      </span>
      {just.undo && (
        <button type="button" onClick={just.undo}>
          Undo
        </button>
      )}
    </section>
  );
}

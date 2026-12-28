// "Your day" on the laptop (docs/FEATURE-DAY-PLAN.md): what has no time yet at the left, the day at the
// right, and everything can be dragged from one to the other. Where it lands is decided in rules/dayPlan.ts.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as Down, type ReactNode } from 'react';
import { Icon } from '../../components/Icon';
import { Btn, cx, Heading, TextLink } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { drop, fitAll, longer, PLAN, shorter, snapTo, type DayBlock } from '../../rules/dayPlan';
import { canWait, finishAt, stacks } from '../../rules/finish';
import { hour12, read12, say12, span12 } from '../../rules/clock12';
import css from './dayPlan.module.css';

export interface PlanTask {
  id: string;
  title: string;
  len: number;
  /** Starred, due or waited for: never offered for tomorrow. */
  keep?: boolean;
  group: 'today' | 'week' | 'someday';
  /** Minutes from the day's midnight; null: on the list. */
  at: number | null;
  /** Lunch: a block of its own each day. Nothing pushes it, only he moves it. */
  lunch?: boolean;
  /** Its time has passed and it is still open: it waits on the list again. */
  was?: number;
}
export interface PlanFixed { id: string; title: string; from: number; len: number; look: 'event' | 'done' | 'now' }
interface Props {
  tasks: readonly PlanTask[];
  fixed: readonly PlanFixed[];
  now: number;
  /** When he sleeps. */
  to: number;
  onChange: (next: PlanTask[], say: string) => void;
  /** "Call the bank 3pm 15 min", Enter: it is there, and the line is empty for the next. */
  onAdd: (text: string) => void;
  /** Take it up now. */
  onStart: (id: string) => void;
  /** When he wants to be done, and what happens to what can wait. */
  stop: number;
  onWait: (ids: readonly string[]) => void;
  /** Under Ro: what is on, and the everyday things. */
  children?: ReactNode;
}

const GROUPS = [['today', 'No time yet'], ['week', 'This week'], ['someday', 'Someday']] as const;
export const lengthOf = (min: number): string => (min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)} hr ${min % 60}` : `${min / 60} hr`);
/** How far the pointer goes before it is a drag and not a tap. */
const SLIP = 5;

interface Drag { id: string; title: string; len: number; /** Where in the block he took hold, in px. */ grab: number; x: number; y: number; w: number; from: 'list' | 'day' }

export function DayPlan({ tasks, fixed, now, to, onChange, onAdd, onStart, stop, onWait, children }: Props) {
  const scroll = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(800);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [size, setSize] = useState<{ id: string; len: number } | null>(null);
  const [open, setOpen] = useState<readonly string[]>(['today', 'week']);
  const [done, setDone] = useState(false);
  const [text, setText] = useState('');
  useLayoutEffect(() => {
    const el = scroll.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setRoom(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The day begins now: what has passed is one line above it, until he opens it.
  const past = fixed.filter((f) => f.look === 'done');
  const first = Math.floor((done && past.length ? Math.min(...past.map((f) => f.from)) : now) / 60) * 60;
  const px = Math.max(1.32, (room - 26) / (to - first));
  const y = (min: number) => 13 + (min - first) * px;

  const blocks: DayBlock[] = [
    ...fixed.filter((f) => f.look !== 'done').map((f) => ({ id: f.id, from: f.from, len: f.len, fixed: true })),
    ...tasks.filter((t) => t.at !== null).map((t) => ({ id: t.id, from: t.at!, len: t.len, fixed: !!t.lunch })),
  ];
  const earliest = Math.ceil(now / PLAN.fine) * PLAN.fine;
  const inDay = (p: { x: number; y: number }) => {
    const r = scroll.current?.getBoundingClientRect();
    return !!r && p.x > r.left - 30 && p.x < r.right + 30 && p.y > r.top - 30 && p.y < r.bottom + 30;
  };
  const wantAt = (p: { y: number; grab: number }, fine: boolean) => {
    const el = scroll.current!;
    return snapTo((p.y - p.grab - el.getBoundingClientRect().top + el.scrollTop - 13) / px + first, fine ? PLAN.fine : PLAN.snap);
  };

  const [fine, setFine] = useState(false);
  const land = drag && inDay(drag) ? drop(blocks, drag, wantAt(drag, fine), earliest, to) : null;
  const shown = land?.blocks ?? blocks;

  const commit = useCallback((next: { blocks: readonly DayBlock[] }, id: string | null, say: string, len?: number) => {
    const at = new Map(next.blocks.map((b) => [b.id, b.from]));
    onChange(tasks.map((t) => ({ ...t, at: at.get(t.id) ?? null, was: at.has(t.id) ? undefined : t.was, len: t.id === id && len ? len : t.len })), say);
  }, [onChange, tasks]);
  const give = (t: PlanTask, want: number, len = t.len) => {
    const p = drop(blocks, { id: t.id, len }, want, earliest, to);
    if (p) commit(p, t.id, `${t.title} at ${say12(p.at)}${p.moved.length ? `. ${p.moved.length === 1 ? 'One other' : `${p.moved.length} others`} made room` : ''}`, len);
    return !!p;
  };
  const take = (t: PlanTask) => onChange(tasks.map((x) => (x.id === t.id ? { ...x, at: null } : x)), `${t.title} is back on the list`);
  const setLen = (t: PlanTask, len: number) => (t.at === null ? onChange(tasks.map((x) => (x.id === t.id ? { ...x, len } : x)), '') : void give(t, t.at, len));

  // ── Dragging ──────────────────────────────────────────────────────────────────────────────
  const live = useRef({ land, give, take, drag, tasks });
  live.current = { land, give, take, drag, tasks };
  const start = (e: Down<HTMLElement>, t: PlanTask, from: Drag['from']) => {
    if (e.button || (e.target as HTMLElement).closest('button:not([data-drag]), input')) return;
    const r = e.currentTarget.getBoundingClientRect();
    const at = { x: e.clientX, y: e.clientY };
    // From the list he holds the block a little below its top, as if he had it by its name.
    const grab = from === 'day' ? e.clientY - r.top : Math.min(16, (t.len * px) / 2);
    let on = false;
    const move = (m: globalThis.PointerEvent) => {
      if (!on && Math.hypot(m.clientX - at.x, m.clientY - at.y) < SLIP) return;
      on = true;
      m.preventDefault();
      setFine(m.shiftKey);
      setDrag({ id: t.id, title: t.title, len: t.len, grab, x: m.clientX, y: m.clientY, w: r.width, from });
    };
    const stop = (put: boolean) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', away);
      window.removeEventListener('keydown', esc);
      const { land: l, drag: d } = live.current;
      setDrag(null);
      if (!on || !put || !d) return;
      if (l) live.current.give(t, l.at);
      else if (from === 'day') live.current.take(t);
    };
    const up = () => stop(true);
    const away = () => stop(false);
    const esc = (k: globalThis.KeyboardEvent) => k.key === 'Escape' && (k.stopPropagation(), stop(false));
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', away);
    window.addEventListener('keydown', esc, true);
  };
  const stretch = (e: Down<HTMLElement>, t: PlanTask) => {
    e.stopPropagation();
    e.preventDefault();
    const y0 = e.clientY;
    let len = t.len;
    const move = (m: globalThis.PointerEvent) => {
      len = Math.max(PLAN.least, Math.min(PLAN.most, snapTo(t.len + (m.clientY - y0) / px, PLAN.fine)));
      setSize({ id: t.id, len });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setSize(null);
      if (len !== t.len) live.current.give(t, t.at!, len);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  // Near the edge the day moves along.
  useEffect(() => {
    if (!drag) return;
    const id = setInterval(() => {
      const el = scroll.current;
      const d = live.current.drag;
      if (!el || !d || !inDay(d)) return;
      const r = el.getBoundingClientRect();
      const by = d.y < r.top + 40 ? -9 : d.y > r.bottom - 40 ? 9 : 0;
      if (by) { el.scrollTop += by; setDrag({ ...d }); }
    }, 16);
    return () => clearInterval(id);
  });
  const keys = (e: KeyboardEvent, t: PlanTask) => {
    const by = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (by) { e.preventDefault(); give(t, t.at! + by * (e.shiftKey ? PLAN.fine : PLAN.snap)); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); take(t); }
  };

  const loose = tasks.filter((t) => t.at === null);
  const today = loose.filter((t) => t.group === 'today' && !t.lunch);
  const hours = Array.from({ length: Math.floor((to - first) / 60) + 1 }, (_, i) => first + i * 60);
  const moved = new Set(land?.moved);
  const runs = fixed.find((f) => f.look === 'now');
  const todo = tasks.filter((t) => !t.lunch && (t.at !== null || t.group === 'today')).map((t) => ({ id: t.id, len: t.len, at: t.at, keep: t.keep }));
  const busy = blocks.filter((b) => b.fixed);
  const from = runs ? runs.from + runs.len : earliest;
  const ends = finishAt(todo, busy, from, runs ? from : null);
  const wait = canWait(todo, busy, from, runs ? from : null, stop);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const over = drag?.from === 'day' && !land;

  return (
    <div className={cx(css.page, drag && css.dragging)}>
      <section className={cx(ui.glass, ui.solid, css.card, css.list, over && css.catch)} aria-label="What to place">
        <form className={css.add} onSubmit={(e) => { e.preventDefault(); if (text.trim()) onAdd(text.trim()); setText(''); }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a task" aria-label="Add a task" maxLength={200} />
        </form>
        <div className={css.rows}>
          {GROUPS.map(([g, name]) => {
            const of = loose.filter((t) => t.group === g);
            const is = open.includes(g);
            return (
              <div key={g} className={css.group}>
                <button type="button" className={css.fold} aria-expanded={is} onClick={() => setOpen(is ? open.filter((x) => x !== g) : [...open, g])}>
                  <Heading>{name}</Heading>
                  <span>{of.length}</span>
                </button>
                {is && of.map((t) => <ListRow key={t.id} t={t} gone={drag?.id === t.id} onDown={(e) => start(e, t, 'list')} onLen={(l) => setLen(t, l)} now={now} to={to} onTime={(m) => give(t, m)} onName={(title) => onChange(tasks.map((x) => (x.id === t.id ? { ...x, title } : x)), '')} onStart={() => onStart(t.id)} />)}
                {is && !of.length && <p className={css.none}>{g === 'today' ? 'Everything has a time.' : 'Nothing here.'}</p>}
              </div>
            );
          })}
        </div>
        <div className={css.foot}>
          <Btn block size="mid" disabled={!today.length} onClick={() => commit({ blocks: fitAll(blocks, today, now, to) }, null, 'Fitted in. Move what you like')}>
            Fit the rest in
          </Btn>
        </div>
      </section>

      <div className={css.middle}>{children}</div>
      <section className={cx(ui.glass, ui.solid, css.card, css.day)} aria-label="Your day">
        <div className={css.head}>
          <span>
            <Heading>{ends === null ? 'Nothing left today' : `Done around ${say12(ends)}`}</Heading>
            <small className={css.free}>You wanted {say12(stop)}{ends !== null && ends <= stop ? '. It fits' : ''}</small>
          </span>
          {wait.length > 0 && <TextLink onClick={() => onWait(wait)}>Move {wait.length} to tomorrow</TextLink>}
        </div>
        {past.length > 0 && <TextLink quiet className={css.past} onClick={() => setDone(!done)}>{done ? 'Hide what is done' : `${past.length} done before`}</TextLink>}
        <div ref={scroll} className={css.scroll}>
          <div className={css.hours} style={{ height: (to - first) * px + 26 }}>
            {hours.map((h) => (
              <div key={h} className={css.hour} style={{ top: y(h) }} aria-hidden>
                <span>{hour12(h)}</span>
              </div>
            ))}
            {fixed.filter((f) => done || f.look !== 'done').map((f) => (
              <div key={f.id} className={cx(css.block, f.look === 'now' ? css.running : css[f.look], f.len * px < 40 && css.small)} style={{ top: y(f.from), height: Math.max(22, f.len * px - 3) }}>
                {f.look !== 'now' && <Icon name={f.look === 'done' ? 'tick' : 'cal'} size={17} />}
                <b>{f.title}</b>
                <span>{span12(f.from, f.from + f.len)}</span>
                {f.look === 'event' && <button type="button" className={css.been} aria-label={`Been there: ${f.title}`} />}
              </div>
            ))}
            {stacks(shown.filter((b) => byId.has(b.id)), (b) => b.len <= 10 && !byId.get(b.id)!.lunch && b.id !== drag?.id && !moved.has(b.id)).map(({ items, from: top, len: long }) => {
              if (items.length > 1)
                return (
                  <div key={items[0].id} className={cx(css.block, css.task, css.small)} style={{ top: y(top), height: Math.max(22, long * px - 3) }}>
                    <b>{items.length} quick ones: {items.map((x) => byId.get(x.id)!.title).join(', ')}</b>
                    <span>{span12(top, top + long)}</span>
                  </div>
                );
              const b = items[0];
              const t = byId.get(b.id)!;
              const len = size?.id === b.id ? size.len : b.len;
              const ghost = drag?.id === b.id;
              return (
                <div key={b.id} data-block role="button" tabIndex={0} aria-label={`${t.title}, ${say12(b.from)}, ${lengthOf(len)}. Arrow keys move it, Delete takes it off the day`}
                  className={cx(css.block, css.task, t.lunch && css.lunch, ghost && css.ghost, moved.has(b.id) && css.shift, len * px < 40 && css.small)}
                  style={{ top: y(b.from), height: Math.max(20, len * px - 3) }} onPointerDown={(e) => start(e, t, 'day')} onKeyDown={(e) => keys(e, t)}>
                  <b>{t.title}</b>
                  <span>{span12(b.from, b.from + len)}</span>
                  {!ghost && !drag && (
                    <button type="button" className={css.off} aria-label={`Take ${t.title} off the day`} onClick={() => take(t)}><Icon name="close" size={15} /></button>
                  )}
                  <i className={css.edge} onPointerDown={(e) => stretch(e, t)} />
                </div>
              );
            })}
            <i className={cx(css.now, fixed.some((f) => f.look === 'now') && css.short)} style={{ top: y(now) }} />
          </div>
        </div>
      </section>

      {drag && (
        <div className={css.held} style={{ left: drag.x - (drag.from === 'list' ? 24 : Math.min(120, drag.w / 2)), top: drag.y - Math.min(20, drag.grab), width: Math.min(300, drag.w) }} aria-hidden>
          <b>{drag.title}</b>
          <span>{land ? span12(land.at, land.at + drag.len) : drag.from === 'day' ? 'Back on the list' : lengthOf(drag.len)}</span>
        </div>
      )}
    </div>
  );
}

interface RowProps { t: PlanTask; gone: boolean; now: number; to: number; onDown: (e: Down<HTMLElement>) => void; onLen: (len: number) => void; onTime: (min: number) => boolean; onName: (title: string) => void; onStart: () => void }
function ListRow({ t, gone, now, to, onDown, onLen, onTime, onName, onStart }: RowProps) {
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const put = () => {
    if (!text.trim()) return setBad(false);
    const at = read12(text, now, to);
    if (at === null) return setBad(true);
    onTime(at);
    setText('');
  };
  const called = () => {
    if (name?.trim() && name.trim() !== t.title) onName(name.trim());
    setName(null);
  };
  return (
    <div className={cx(css.row, gone && css.gone)} onPointerDown={onDown}>
      <button type="button" className={css.tick} aria-label={`Done: ${t.title}`} />
      {name === null ? (
        <button type="button" data-drag className={css.title} title="Click to change the name" onClick={() => setName(t.title)}>
          {t.title}
          {t.was !== undefined && <small>was at {say12(t.was)}</small>}
        </button>
      ) : (
        <input autoFocus className={css.name} value={name} aria-label="Its name" onChange={(e) => setName(e.target.value)} onBlur={called} onKeyDown={(e) => (e.key === 'Enter' ? called() : e.key === 'Escape' && setName(null))} />
      )}
      {!t.lunch && <button type="button" className={css.play} aria-label={`Take up ${t.title} now`} title="Take it up now" onClick={onStart}><Icon name="play" size={18} /></button>}
      <span className={css.len}>
        <button type="button" aria-label={`Shorter: ${t.title}`} onClick={() => onLen(shorter(t.len))}>−</button>
        <em>{lengthOf(t.len)}</em>
        <button type="button" aria-label={`Longer: ${t.title}`} onClick={() => onLen(longer(t.len))}>+</button>
      </span>
      <input className={cx(css.time, bad && css.bad)} value={text} placeholder="Set time" aria-label={`Time for ${t.title}`} title="Type 330 or 3:30 pm" onChange={(e) => (setText(e.target.value), setBad(false))} onBlur={put} onKeyDown={(e) => e.key === 'Enter' && put()} />
    </div>
  );
}

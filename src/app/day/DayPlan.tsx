// "Your day" (docs/FEATURE-ROUND-4.md § 1, § 9): what has no time yet, and the day; everything can be
// dragged from one to the other. Where it lands is decided in rules/dayPlan.ts.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent as Down, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/Icon';
import { Btn, cx, Heading, TextLink } from '../../components/kit';
import { Resting } from '../../components/Resting';
import ui from '../../components/ui.module.css';
import { drop, fitAll, PLAN, snapTo } from '../../rules/dayPlan';
import { stacks } from '../../rules/finish';
import { hour12, say12, span12 } from '../../rules/clock12';
import { spell } from '../../rules/deck';
import { blocksOf, doneAround, endsOf, heights, lanes, pastWords, placed, soonestOf, toFit, at as putAt, youWanted, type DayPlanned, type PlanFixed, type PlanTask, WAY } from '../../rules/planner';
import { ListRow } from './ListRow';
import css from './dayPlan.module.css';

export interface PlanActs {
  onChange: (next: PlanTask[], say: string) => void;
  onAdd: (text: string, now: boolean) => void;
  onDone: (id: string) => void;
  /** Take it up now. */
  onStart: (id: string) => void;
  onOpen: (id: string) => void;
  onEvent: (id: string) => void;
  /** The tick of a meeting. */
  onMeeting: (id: string) => void;
  /** "Move 2 to tomorrow" was pressed. */
  onWait: () => void;
}
interface Props extends PlanActs {
  plan: DayPlanned;
  wide: boolean;
  /** No vibration and nothing that slides. */
  still?: boolean;
  /** On a trip or a date day: said instead of when he is done. */
  calm?: string;
  /** Under Ro (laptop): what is on, and the everyday things. */
  children?: ReactNode;
  /** At the end of the list. */
  end?: ReactNode;
}

const GROUPS = [['today', 'No time yet'], ['week', 'This week'], ['someday', 'Someday']] as const;
/** How far the pointer goes before it is a drag and not a tap; a finger may shake more. */
const SLIP = 5;
const SHAKE = 9;
/** A finger holds a row of the list this long, then it comes along. */
const HOLD_MS = 240;
/** At the edge this long, and the day moves along. */
const EDGE_MS = 280;
const SLIDE_MS = 200;
/** Up to this long they are drawn as one block when they follow each other. */
const QUICK = 10;
const TOP = 13;

/** "1:00 to 1:30 pm"; next to another one only when it begins, and in a low one nothing (dayPlan.module.css). */
const Times = ({ from, to }: { from: number; to: number }) => (
  <span>
    <em>{span12(from, to)}</em>
    <em>{say12(from)}</em>
  </span>
);

interface Drag { id: string; title: string; len: number; /** Where in the block he took hold, in px. */ grab: number; x: number; y: number; w: number; from: 'list' | 'day' }

export function DayPlan({ plan, wide, still, calm, children, end, ...on }: Props) {
  const { tasks, fixed, now, to } = plan;
  const scroll = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(800);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [size, setSize] = useState<{ id: string; len: number } | null>(null);
  const [open, setOpen] = useState<readonly string[]>(['today', 'week']);
  const [row, setRow] = useState<string | null>(null);
  const [spread, setSpread] = useState<readonly string[]>([]);
  const [done, setDone] = useState(false);
  const [text, setText] = useState('');
  useLayoutEffect(() => {
    const el = scroll.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setRoom(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const buzz = (ms: number) => !still && void navigator.vibrate?.(ms);

  // The day begins now: what has passed is one line above it, until he opens it.
  const past = fixed.filter((f) => f.look === 'done');
  const first = Math.floor((done && past.length ? Math.min(now, ...past.map((f) => f.from)) : now) / 60) * 60;
  const px = Math.max(1.32, (room - 26) / (to - first));
  const y = (min: number) => TOP + (min - first) * px;

  const blocks = useMemo(() => blocksOf(plan), [plan]);
  const earliest = Math.ceil(Math.max(now, plan.begin) / PLAN.fine) * PLAN.fine;
  const soonest = soonestOf(plan);
  const inDay = (p: { x: number; y: number }) => {
    const r = scroll.current?.getBoundingClientRect();
    return !!r && p.x > r.left - 30 && p.x < r.right + 30 && p.y > r.top - (wide ? 30 : 60) && p.y < r.bottom + (wide ? 30 : 0);
  };
  const wantAt = (p: { y: number; grab: number }, fine: boolean) => {
    const el = scroll.current!;
    return snapTo((p.y - p.grab - el.getBoundingClientRect().top + el.scrollTop - TOP) / px + first, fine ? PLAN.fine : PLAN.snap);
  };

  const [fine, setFine] = useState(false);
  const land = drag && inDay(drag) ? drop(blocks, drag, wantAt(drag, fine), soonest, to) : null;
  const shown = land?.blocks ?? blocks;
  const at = land?.at;
  const felt = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (at !== undefined && felt.current !== undefined && at !== felt.current) buzz(4);
    felt.current = at;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  const give = (t: PlanTask, want: number, len = t.len) => {
    const next = placed(plan, t.id, want, len);
    if (next) on.onChange(next.tasks, next.say);
    return !!next;
  };
  const take = (t: PlanTask) => t.at !== null && on.onChange(tasks.map((x) => (x.id === t.id ? { ...x, at: null } : x)), t.lunch ? 'No lunch on your day today' : `${t.title} is back on the list`);
  const setLen = (t: PlanTask, len: number) => (t.at === null ? on.onChange(tasks.map((x) => (x.id === t.id ? { ...x, len } : x)), '') : void give(t, t.at, len));

  // ---------- Dragging ----------
  const live = useRef({ land, give, take, drag });
  live.current = { land, give, take, drag };
  const page = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  /** Letting go of something he moved is no click on it. */
  const just = useRef(false);
  useEffect(() => {
    const el = page.current;
    if (!el) return;
    // A finger that has hold of something moves it, and not the page. It has to be there before the finger is.
    const keep = (e: TouchEvent) => held.current && e.cancelable && e.preventDefault();
    el.addEventListener('touchmove', keep, { passive: false });
    return () => el.removeEventListener('touchmove', keep);
  }, []);
  const start = (e: Down<HTMLElement>, t: PlanTask, from: Drag['from'], tap?: () => void) => {
    if (e.button || (e.target as HTMLElement).closest('button:not([data-drag]), input')) return;
    const named = !!(e.target as HTMLElement).closest('[data-name]');
    const r = e.currentTarget.getBoundingClientRect();
    const p = { x: e.clientX, y: e.clientY };
    const wait = e.pointerType === 'touch' && from === 'list';
    const slip = e.pointerType === 'touch' ? SHAKE : SLIP;
    // From the list he holds the block a little below its top, as if he had it by its name.
    const grab = from === 'day' ? e.clientY - r.top : Math.min(16, (t.len * px) / 2);
    let is = false;
    const take = (x: number, y: number) => {
      is = held.current = true;
      if (e.pointerType === 'touch') buzz(12);
      setDrag({ id: t.id, title: t.title, len: t.len, grab, x, y, w: r.width, from });
    };
    const timer = wait ? setTimeout(() => take(p.x, p.y), HOLD_MS) : undefined;
    const move = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      const far = Math.hypot(m.clientX - p.x, m.clientY - p.y) >= slip;
      if (!is && !far) return;
      // Moved before it was held: he scrolls.
      if (!is && wait) return stop(false, true);
      if (!is) take(m.clientX, m.clientY);
      m.preventDefault();
      setFine(m.shiftKey);
      setDrag({ id: t.id, title: t.title, len: t.len, grab, x: m.clientX, y: m.clientY, w: r.width, from });
    };
    const stop = (put: boolean, moved = false) => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', away);
      window.removeEventListener('keydown', esc, true);
      held.current = false;
      const { land: l, drag: d } = live.current;
      setDrag(null);
      if (is) {
        just.current = true;
        setTimeout(() => (just.current = false));
      }
      if (!is && put && !moved) return named ? undefined : tap?.();
      if (!is || !put || !d) return;
      if (l) live.current.give(t, l.at);
      else if (from === 'day') live.current.take(t);
    };
    const up = (m: globalThis.PointerEvent) => m.pointerId === e.pointerId && stop(true);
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
    const stop = (put: boolean) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', away);
      window.removeEventListener('keydown', esc, true);
      setSize(null);
      if (put && len !== t.len) live.current.give(t, t.at!, len);
    };
    const up = () => stop(true);
    const away = () => stop(false);
    const esc = (k: globalThis.KeyboardEvent) => k.key === 'Escape' && (k.stopPropagation(), stop(false));
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', away);
    window.addEventListener('keydown', esc, true);
  };
  // Near the edge the day moves along.
  const holding = !!drag;
  useEffect(() => {
    if (!holding) return;
    // Only passing over the edge, up from the list, doesn't move it.
    let since = 0;
    const id = setInterval(() => {
      const el = scroll.current;
      const d = live.current.drag;
      if (!el || !d || !inDay(d)) return;
      const r = el.getBoundingClientRect();
      const by = d.y < r.top + 40 ? -9 : d.y > r.bottom - 40 ? 9 : 0;
      if (!by) since = 0;
      else since ||= performance.now();
      const was = el.scrollTop;
      if (by && performance.now() - since > EDGE_MS) el.scrollTop += by;
      if (el.scrollTop !== was) setDrag({ ...d });
    }, 16);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holding]);
  const keys = (e: KeyboardEvent, t: PlanTask) => {
    if (e.target !== e.currentTarget) return;
    const by = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (by) {
      e.preventDefault();
      give(t, t.at! + by * (e.shiftKey ? PLAN.fine : PLAN.snap));
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      take(t);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!t.lunch) on.onOpen(t.id);
    }
  };

  // With less motion nothing slides: what has a new place fades in there.
  const places = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const now = new Map(shown.map((b) => [b.id, b.from]));
    if (still) for (const [id, from] of now) if ((places.current.get(id) ?? from) !== from && id !== drag?.id) page.current?.querySelector(`[data-block="${CSS.escape(id)}"]`)?.animate?.([{ opacity: 0.15 }, { opacity: 1 }], SLIDE_MS);
    places.current = now;
  }, [shown, still, drag?.id]);

  const loose = tasks.filter((t) => t.at === null);
  const fits = toFit(tasks);
  const fit = () => {
    const next = fitAll(blocks, fits, earliest, to);
    const n = next.length - blocks.length;
    if (!n) return;
    on.onChange(putAt(tasks, new Map(next.map((b) => [b.id, b.from]))), n < fits.length ? `${n} fitted in, ${fits.length - n} still on the list` : 'Fitted in. Move what you like');
  };
  const hours = Array.from({ length: Math.floor((to - first) / 60) + 1 }, (_, i) => first + i * 60);
  const moved = new Set(land?.moved);
  const ends = endsOf(plan);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const over = drag?.from === 'day' && !land;
  const past1 = pastWords(fixed);

  // ---------- What is drawn ----------
  type Drawn = { id: string; from: number; len: number; is: PlanFixed | null; items: PlanTask[] };
  const drawn: Drawn[] = [
    ...fixed.filter((f) => done || f.look !== 'done').map((f) => ({ id: `f:${f.id}`, from: f.from, len: f.len, is: f, items: [] })),
    ...stacks(shown.filter((b) => byId.has(b.id)), (b) => b.len <= QUICK && !byId.get(b.id)!.lunch && b.id !== drag?.id && !moved.has(b.id) && !spread.includes(b.id) && size?.id !== b.id).map((s) => ({
      id: s.items[0].id, from: s.from, len: s.items.length > 1 ? s.len : size?.id === s.items[0].id ? size.len : s.len, is: null, items: s.items.map((b) => byId.get(b.id)!),
    })),
  ];
  const side = lanes(drawn);
  const place = heights(drawn.map((b) => ({ id: b.id, top: y(b.from), bottom: y(b.from + b.len) - 3, lane: side.get(b.id)! })), 22);
  const where = (id: string) => {
    const { lane, of } = side.get(id)!;
    const { top, height } = place.get(id)!;
    return { top, height, ...(of > 1 ? { left: `calc(var(--in) + (100% - var(--in)) * ${lane / of})`, right: `calc((100% - var(--in)) * ${(of - lane - 1) / of} + ${lane < of - 1 ? 3 : 0}px)` } : {}) };
  };
  const low = (id: string) => place.get(id)!.height < 40;

  const add = (e: FormEvent, atOnce = false) => {
    e.preventDefault();
    if (text.trim()) on.onAdd(text.trim(), atOnce);
    setText('');
  };
  const list = (
    <section key="list" className={cx(ui.glass, ui.solid, css.card, css.list, over && css.catch)} aria-label="What to place">
      {wide && (
        <form className={css.add} onSubmit={add}>
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.ctrlKey && add(e, true)} placeholder="Add a task" title="Enter puts it on the list, Ctrl Enter takes it up now" aria-label="Add a task" maxLength={200} data-add />
        </form>
      )}
      <div className={css.rows} data-rows>
        {!calm && !loose.some((t) => !t.lunch) && <Resting className={css.rest}>{tasks.some((t) => !t.lunch) ? 'Everything has a time. Nothing left to place.' : 'Nothing on the list. Enjoy it.'}</Resting>}
        {(calm || loose.length > 0 ? GROUPS : []).map(([g, name]) => {
          const of = loose.filter((t) => t.group === g);
          const is = open.includes(g);
          if (calm && !of.length) return null;
          return (
            <div key={g} className={css.group} role="group" aria-label={name}>
              <button type="button" className={css.fold} aria-expanded={is} onClick={() => setOpen(is ? open.filter((x) => x !== g) : [...open, g])}>
                <Heading>{name}</Heading>
                <span>
                  {of.filter((t) => !t.lunch).length}
                  <Icon name="chev" size={16} />
                </span>
              </button>
              {is &&
                of.map((t) => (
                  <ListRow key={t.id} t={t} wide={wide} gone={drag?.id === t.id} open={row === t.id} now={soonest} to={to}
                    busy={() => just.current} onTap={() => setRow(row === t.id ? null : t.id)}
                    onDown={(e) => start(e, t, 'list', () => (wide ? !t.lunch && on.onOpen(t.id) : setRow(row === t.id ? null : t.id)))}
                    onLen={(l) => setLen(t, l)} onTime={(m) => give(t, m)} onName={(title) => on.onChange(tasks.map((x) => (x.id === t.id ? { ...x, title } : x)), '')}
                    onStart={() => on.onStart(t.id)} onDone={() => on.onDone(t.id)} onOpen={() => on.onOpen(t.id)} />
                ))}
              {is && !of.length && <p className={css.none}>{g === 'today' ? 'Everything has a time.' : 'Nothing here.'}</p>}
            </div>
          );
        })}
        {end}
      </div>
      {!calm && (
        <div className={css.foot}>
          <Btn block size="mid" disabled={!fits.length} onClick={fit}>
            Fit the rest in
          </Btn>
        </div>
      )}
    </section>
  );
  const day = (
    <section key="day" className={cx(ui.glass, ui.solid, css.card, css.day)} aria-label="Your day">
      <div className={css.head}>
        <span>
          <Heading>{calm ?? doneAround(ends.at)}</Heading>
          {!calm && ends.at !== null && <small className={css.free}>{youWanted(ends.at, plan.stop)}</small>}
        </span>
        {!calm && ends.wait.length > 0 && <TextLink onClick={on.onWait}>Move {ends.wait.length} to tomorrow</TextLink>}
      </div>
      {plan.allDay.length > 0 && (
        <p className={css.allDay}>
          All day
          {plan.allDay.map((p) => (
            <TextLink key={p.id} onClick={() => on.onEvent(p.id)}>{p.title}</TextLink>
          ))}
        </p>
      )}
      {past1 && (
        <TextLink quiet className={css.past} onClick={() => setDone(!done)}>
          {done ? 'Hide what is done' : past1}
        </TextLink>
      )}
      <div ref={scroll} className={css.scroll} data-day>
        <div className={css.hours} style={{ height: (to - first) * px + 26 }}>
          {hours.map((h) => (
            <div key={h} className={css.hour} style={{ top: y(h) }} aria-hidden>
              <span>{hour12(h)}</span>
            </div>
          ))}
          {drawn.map((b) => {
            if (b.is) {
              const f = b.is;
              const say = `${f.title}, ${span12(f.from, f.from + f.len)}`;
              return (
                <div key={b.id} className={cx(css.block, f.look === 'now' ? css.running : css[f.look], low(b.id) && css.small, f.tick && css.ticked)} style={where(b.id)}>
                  {f.look === 'sleep' ? <span className={css.words}><b>{f.title}</b></span> : (
                    <button type="button" className={css.words} aria-label={`${say}. Open it`} onClick={() => (f.task ? on.onOpen(f.id) : on.onEvent(f.id.replace(WAY, '')))}>
                      <b>{f.title}</b>
                      <Times from={f.from} to={f.from + f.len} />
                    </button>
                  )}
                  {f.tick && (
                    <button type="button" role="checkbox" aria-checked={f.tick === 'met'} className={cx(css.been, f.tick === 'met' && css.is)} aria-label={`${f.title}: were you there?`} onClick={() => on.onMeeting(f.id)}>
                      <span className={cx(ui.box, f.tick === 'met' && ui.boxOn)} />
                    </button>
                  )}
                </div>
              );
            }
            if (b.items.length > 1)
              return (
                <button key={b.id} type="button" className={cx(css.block, css.task, css.quick, low(b.id) && css.small)} style={where(b.id)} onClick={() => setSpread([...spread, ...b.items.map((x) => x.id)])}>
                  <b>{b.items.length} quick ones: {b.items.map((x) => x.title).join(', ')}</b>
                  <Times from={b.from} to={b.from + b.len} />
                </button>
              );
            const t = b.items[0];
            const ghost = drag?.id === t.id;
            return (
              <div key={t.id} data-block={t.id} role="button" tabIndex={0} aria-label={`${t.title}, ${say12(b.from)}, ${spell(b.len)}. Arrow keys move it, Delete takes it off the day`}
                className={cx(css.block, css.task, t.lunch && css.lunch, ghost && css.ghost, size?.id === t.id && css.sizing, moved.has(t.id) && css.shift, low(b.id) && css.small)}
                style={where(b.id)} onPointerDown={(e) => start(e, t, 'day', t.lunch ? undefined : () => on.onOpen(t.id))} onKeyDown={(e) => keys(e, t)} onClick={(e) => e.detail === 0 && e.target === e.currentTarget && !t.lunch && on.onOpen(t.id)} onContextMenu={(e) => e.preventDefault()}>
                <b>{t.title}</b>
                <Times from={b.from} to={b.from + b.len} />
                {!drag && !size && (
                  <span className={css.acts}>
                    {!t.lunch && <button type="button" aria-label={`Take up ${t.title} now`} title="Take it up now" onClick={() => on.onStart(t.id)}><Icon name="play" size={15} /></button>}
                    <button type="button" aria-label={`Take ${t.title} off the day`} title="Back to the list" onClick={() => take(t)}><Icon name="close" size={15} /></button>
                  </span>
                )}
                <i className={css.edge} onPointerDown={(e) => stretch(e, t)} />
              </div>
            );
          })}
          <i className={cx(css.now, drawn.some((b) => b.from < now && b.from + b.len > now) && css.short)} style={{ top: y(now) }} />
        </div>
      </div>
    </section>
  );

  return (
    <div ref={page} className={cx(css.page, drag && css.dragging)}>
      {wide ? [list, <div key="middle" className={css.middle}>{children}</div>, day] : [day, list]}
      {drag &&
        createPortal(
          <div className={css.held} style={{ left: drag.x - (drag.from === 'list' ? 24 : Math.min(120, drag.w / 2)), top: drag.y - Math.min(20, drag.grab) - (wide ? 0 : 34), width: Math.min(300, drag.w) }} aria-hidden>
            <b>{drag.title}</b>
            <span>{land ? span12(land.at, land.at + drag.len) : drag.from === 'day' ? 'Back on the list' : spell(drag.len)}</span>
          </div>,
          document.body,
        )}
    </div>
  );
}

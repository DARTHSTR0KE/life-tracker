// The day line of the laptop: his hours on one line, a block for everything with a time, as wide as
// it is long. The sun travels along the top, sets, and the moon takes over.
import { useLayoutEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '../../components/Icon';
import { cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import type { Task } from '../../data/db';
import { ruleOf } from '../../data/settings';
import { addDays, istClock, minuteOfDay } from '../../rules/day';
import { lineUp } from '../../rules/dayLine';
import { lateUntil, lineHours } from '../../rules/myDay';
import { kindOf, USUAL_LENGTH } from '../../rules/planKinds';
import { planSpan } from '../../rules/planTime';
import { hmToMin, hourRange, minToHm, type RouteStop } from '../../rules/route';
import { LUNCH_MIN } from '../../rules/scene';
import { sunTimes } from '../../rules/sun';
import { worldArt } from '../../scenes/pictures';
import { useThemeStore } from '../../theme/themeStore';
import { briefDay, type Day } from '../useDay';
import css from './dayLine.module.css';
import { hour12, time12 } from '../../rules/clock12';

/** Room at both ends of the line, in px. */
const EDGE = 26;
const ROW = 57;
/** A thing with no length is drawn as this long. */
const SOME_MIN = 30;
const clockAt = (iso: string) => {
  const { hour, minute } = istClock(new Date(iso));
  return minToHm(hour * 60 + minute);
};

interface Block {
  id: string;
  /** Minutes from the day's midnight: 00:30 tonight is 1470. */
  min: number;
  len: number;
  title: string;
  look: 'done' | 'now' | 'event' | 'open';
  say: string;
  open: () => void;
}

/** What has a time today, with the plan whose card is beside it. */
const onLine = (d: Day): RouteStop<Task>[] => {
  const c = d.card && d.card.phase !== 'eve' && !d.dateDay && d.card.plan.time && d.card.plan.start_date === d.day ? d.card.plan : null;
  const now = d.route.now?.plan_day === d.day && d.route.now.plan_time ? d.route.now : null;
  return [...d.route.later, ...(c ? [{ id: c.id, kind: 'plan' as const, title: c.title, time: c.time, task: null }] : []), ...(now ? [{ id: now.id, kind: 'task' as const, title: now.title, time: now.plan_time!, task: now }] : [])];
};
/** Done today, for the line. What was done before he slept is not on the next morning's. */
const doneOnLine = (d: Day) => d.route.done.filter((t) => t.completed_at && (d.night || hmToMin(clockAt(t.completed_at)) >= lateUntil(d.settings.myDay)));

export function dayRange(d: Day): [number, number] {
  const [wake, to] = d.settings.myDay ? lineHours(d.hours) : [8, 22];
  // Up after midnight, the new date's line begins there.
  const from = d.night ? 0 : wake;
  const times = [...onLine(d).map((s) => s.time!), ...doneOnLine(d).map((t) => clockAt(t.completed_at!))];
  return hourRange(times, from, to, d.from);
}

function blocksOf(d: Day, openTask: (id: string) => void, openStop: (s: RouteStop<Task>) => void): Block[] {
  const rule = ruleOf(d.settings);
  const at = (hm: string) => minuteOfDay(hm, d.from);
  const running = d.running && d.route.now;
  const lengthOf = (s: RouteStop<Task>): number => {
    if (s.kind === 'lunch') return d.lunch?.min ?? LUNCH_MIN;
    if (s.task) return s.task.estimate_min ?? SOME_MIN;
    const p = [...d.plans, ...d.calendar].find((x) => x.id === s.id);
    if (!p) return s.kind === 'movie' ? 180 : 60;
    const { from, to } = planSpan(p, rule);
    return p.end_time || USUAL_LENGTH[kindOf(p)] !== null ? (to - from) / 60_000 : 60;
  };
  const stops = [...onLine(d).filter((s) => s.id !== running?.id), ...d.afterMidnight];
  return [
    ...doneOnLine(d).map((t): Block => {
      const len = t.actual_min || t.estimate_min || SOME_MIN;
      const end = at(clockAt(t.completed_at!));
      return { id: t.id, min: Math.max(0, end - len), len, title: t.title, look: 'done', say: 'done', open: () => openTask(t.id) };
    }),
    ...(running ? [{ id: running.id, min: at(clockAt(d.running!.started_at)), len: d.running!.planned_min, title: running.title, look: 'now' as const, say: 'now', open: () => openTask(running.id) }] : []),
    ...stops.map((s): Block => {
      const min = s.late ? 1440 + hmToMin(s.time!) : at(s.time!);
      const len = lengthOf(s);
      const on = !running && !s.late && d.dayMin >= min && d.dayMin < min + len;
      return { id: s.id, min, len, title: s.title, look: on ? 'now' : s.cal ? 'event' : 'open', say: [time12(s.time!), s.late ? briefDay(addDays(d.day, 1)) : '', s.note].filter(Boolean).join(', '), open: () => (s.task ? openTask(s.task.id) : openStop(s)) };
    }),
  ].sort((a, b) => a.min - b.min);
}

export function DayLine({ d, onOpenTask, onOpenStop, onWhole }: { d: Day; onOpenTask: (id: string) => void; onOpenStop: (s: RouteStop<Task>) => void; onWhole: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1344);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 1344));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [from, to] = dayRange(d);
  const hour = (w - 2 * EDGE) / (to - from);
  const xOf = (min: number) => EDGE + Math.max(0, Math.min(to - from, min / 60 - from)) * hour;
  const every = hour < 54 ? 2 : 1;
  const hours = Array.from({ length: Math.floor((to - from) / every) + 1 }, (_, i) => from + i * every);
  const all = blocksOf(d, onOpenTask, onOpenStop).map((b) => ({ ...b, x: Math.round(xOf(b.min)), w: Math.max(18, Math.round((b.len / 60) * hour) - 5) }));
  const byId = new Map(all.map((b) => [b.id, b]));
  const places = lineUp(all.map((b) => ({ id: b.id, x: b.x, w: Math.max(b.w, 44), done: b.look === 'done' })), w - 8);
  const x = xOf(d.dayMin);
  const lines = Math.max(0, ...places.map((p) => p.row));
  return (
    <div className={css.wrap}>
      <SkyMark day={d.day} min={d.clockMin} x={x} />
      <div ref={box} className={cx(ui.glass, css.line)} style={{ height: 124 + ROW * lines - (lines ? 14 : 0) }}>
        {hours.map((h) => (
          <span key={h} className={css.hour} style={{ left: EDGE + (h - from) * hour }} aria-hidden>
            {hour12(h * 60)}
          </span>
        ))}
        <ul aria-label="The day">
          {places.map((p) => {
            const b = byId.get(p.ids[0])!;
            const many = p.ids.length > 1;
            const wide = many ? p.w : b.w;
            return (
              <li key={b.id}>
                <button type="button" className={css.block} style={{ left: p.x, top: 40 + p.row * ROW, width: p.w }} onClick={many ? onWhole : b.open} aria-label={many ? `Done: ${p.ids.map((id) => byId.get(id)!.title).join(', ')}` : `${b.title}: ${b.say}`}>
                  <span className={cx(css.bar, css[b.look])} style={{ width: Math.min(wide, w - p.x - 6) }}>
                    {(b.look === 'done' || b.look === 'event') && wide > 20 && <Icon name={(b.look === 'done' ? 'tick' : 'cal') as IconName} size={18} />}
                  </span>
                  <span className={cx(css.name, b.look === 'now' && css.on, !p.free && css.short, hour < 56 && css.tiny)} style={{ width: Math.max(44, Math.min(150, p.room)) }}>
                    {many ? `${p.ids.length} done` : b.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <i className={css.here} style={{ left: x }} />
      </div>
    </div>
  );
}

/** The sun on the line by day; it sinks behind it at sunset, and the moon comes up. */
function SkyMark({ day, min, x }: { day: string; min: number; x: number }) {
  const theme = useThemeStore((s) => s.theme);
  const { rise, set } = sunTimes(day);
  const up = min >= rise && min < set;
  const near = up ? Math.min(set - min, min - rise) : Math.min(Math.abs(min - set), Math.abs(min - rise));
  const k = Math.min(1, near / 42);
  const y = 17 + 58 * (1 - k * k * (3 - 2 * k));
  return (
    <div className={css.sky} style={{ left: x }} role="img" aria-label="Now">
      <div style={{ transform: `translateY(${y.toFixed(1)}px)` }}>
        {up ? (
          <>
            <img src={worldArt('rays', theme)} alt="" className={css.rays} />
            <img src={worldArt('disc', theme)} alt="" />
          </>
        ) : (
          <img src={worldArt('moon', theme)} alt="" />
        )}
      </div>
    </div>
  );
}

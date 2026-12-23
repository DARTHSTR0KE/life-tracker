import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import type { Task } from '../../data/db';
import { addDays, istClock, minuteOfDay } from '../../rules/day';
import { lateUntil, lineHours } from '../../rules/myDay';
import { hmToMin, hourRange, lengthLabel, minToHm, stackRows, type RouteStop } from '../../rules/route';
import { lineMark } from '../../scenes/dials';
import { useThemeStore } from '../../theme/themeStore';
import { briefDay, type Day } from '../useDay';
import css from './wideToday.module.css';

/** Where a time sits on the line, 0 to 1. Half an hour of room at both ends. */
export const lineAt = (min: number, [from, to]: readonly [number, number]): number => Math.max(0, Math.min(1, (min / 60 - (from - 0.5)) / (to - from + 1)));
const clockAt = (iso: string) => {
  const { hour, minute } = istClock(new Date(iso));
  return minToHm(hour * 60 + minute);
};

interface Hanging {
  id: string;
  time: string;
  /** Minutes from the day's midnight: 00:30 tonight is 1470. */
  min: number;
  title: string;
  note: string;
  done: boolean;
  open: () => void;
}
const ROW = 64;
/** Room for the words: the line is drawn before the text is measured. */
const widthOf = (h: Hanging) => Math.round(Math.max(100, Math.min(220, 30 + Math.max(h.title.length * 7.5, h.note.length * 7))));

/** What has a time today, with the plan whose card is beside it. */
const onLine = (d: Day): RouteStop<Task>[] => {
  const c = d.card && d.card.phase !== 'eve' && !d.dateDay && d.card.plan.time && d.card.plan.start_date === d.day ? d.card.plan : null;
  return c ? [...d.route.later, { id: c.id, kind: 'plan', title: c.title, time: c.time, task: null }] : d.route.later;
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

/** The day along the ground: hours above, today's things hanging from their times. */
export function DayLine({ d, range, onOpenTask, onOpenStop }: { d: Day; range: readonly [number, number]; onOpenTask: (id: string) => void; onOpenStop: (s: RouteStop<Task>) => void }) {
  const theme = useThemeStore((s) => s.theme);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1280);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 1280));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const hung: Hanging[] = [
    ...doneOnLine(d).map((t) => ({ id: t.id, time: clockAt(t.completed_at!), min: minuteOfDay(clockAt(t.completed_at!), d.from), title: t.title, note: t.estimate_min ? lengthLabel(t.actual_min ?? t.estimate_min) : 'Done', done: true, open: () => onOpenTask(t.id) })),
    ...[...onLine(d), ...d.afterMidnight].map((s) => ({ id: s.id, time: s.time!, min: s.late ? 1440 + hmToMin(s.time!) : minuteOfDay(s.time!, d.from), title: s.title, note: [s.time, s.late ? briefDay(addDays(d.day, 1)) : '', s.task?.estimate_min ? lengthLabel(s.task.estimate_min) : '', s.note].filter(Boolean).join(', '), done: false, open: () => (s.task ? onOpenTask(s.task.id) : onOpenStop(s)) })),
  ].sort((a, b) => a.min - b.min);
  const at = hung.map((h) => {
    const x = Math.round(lineAt(h.min, range) * w);
    const width = widthOf(h);
    return { tick: x, x: Math.max(0, Math.min(x - 10, w - width)), w: width };
  });
  const rows = stackRows(at, 4);
  const hours = Array.from({ length: Math.floor((range[1] - range[0]) / 2) + 1 }, (_, i) => range[0] + i * 2);
  const now = lineAt(d.dayMin, range);
  const mark = useMemo(() => lineMark(theme), [theme]);
  return (
    <div ref={box} className={css.line} style={{ height: 50 + ROW * Math.max(1, ...rows.map((r) => r + 1)) }}>
      <div className={css.hours} aria-hidden>
        {hours.map((h) => (
          <span key={h} style={{ left: `${lineAt(h * 60, range) * 100}%` }}>
            {String(h % 24).padStart(2, '0')}
          </span>
        ))}
      </div>
      <div className={css.ground}>
        <span style={{ width: `${now * 100}%` }} />
      </div>
      <svg className={css.lineMark} style={{ left: `${now * 100}%` }} width="44" height="26" viewBox="0 0 44 26" aria-hidden dangerouslySetInnerHTML={{ __html: mark }} />
      <ul className={css.hung} aria-label="The day">
        {hung.map((h, i) => (
          <li key={h.id}>
            <span className={css.tick} style={{ left: at[i].tick - 1, height: 20 + rows[i] * ROW }} aria-hidden />
            <button type="button" className={cx(ui.small, css.hang, h.done && css.hangDone)} style={{ left: at[i].x, width: at[i].w, top: 24 + rows[i] * ROW }} onClick={h.open} aria-label={`${h.time}: ${h.title}${h.done ? ', done' : ''}`}>
              <span className={ui.cut}>{h.title}</span>
              <span className={ui.cut}>{h.note}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

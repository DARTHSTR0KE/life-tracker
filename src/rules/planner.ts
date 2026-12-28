// The planner (docs/FEATURE-ROUND-4.md § 1, § 2): what stands in the day, what waits on the list, when he is done,
// and what a change of it means for his tasks. Where a dragged thing lands: dayPlan.ts.
import { say12 } from './clock12';
import { addDays } from './day';
import { drop, PLAN, type DayBlock } from './dayPlan';
import { canWait, finishAt, type Todo } from './finish';
import type { Lunch } from './lunch';
import { hmToMin, minToHm } from './route';

export type PlanGroup = 'today' | 'week' | 'someday';
export interface PlanTask {
  id: string;
  title: string;
  len: number;
  /** He never said how long: drawn as half an hour, and counted as `count`. */
  guess?: boolean;
  count?: number;
  /** Starred, due or waited for: never offered for tomorrow. */
  keep?: boolean;
  /** "Fit the rest in" begins with these. */
  star?: boolean;
  group: PlanGroup;
  /** Minutes from the day's midnight; null: on the list. */
  at: number | null;
  /** Lunch: a block of its own each day. Nothing pushes it, only he moves it. */
  lunch?: boolean;
  /** Its time has passed and it is still open: it waits on the list again. */
  was?: number;
  /** "Thursday, 3:00 pm", "Comes back at 4:00 pm" */
  small?: string;
}
/** way: the time to get somewhere, hatched before it. */
export type FixedLook = 'event' | 'done' | 'now' | 'sleep' | 'way';
export interface PlanFixed {
  id: string;
  title: string;
  from: number;
  len: number;
  look: FixedLook;
  /** A meeting: it has a tick. */
  tick?: 'open' | 'met';
  /** A task that is done, or the one that runs. */
  task?: boolean;
}
export interface DayPlanned {
  day: string;
  tasks: PlanTask[];
  fixed: PlanFixed[];
  /** On that day, without a time. */
  allDay: { id: string; title: string }[];
  now: number;
  /** When he sleeps: nothing lands after it. */
  to: number;
  /** From here on "Fit the rest in" looks for room: now, or when he wakes. */
  begin: number;
  /** When he wants to be done. */
  stop: number;
  /** The one that waits for him, and the minutes it has left. */
  waits: { id: string; len: number } | null;
}

export interface PlannerTask {
  id: string;
  title: string;
  plan_day?: string | null;
  plan_time?: string | null;
  due_date?: string | null;
  quadrant: number;
  wait?: string | null;
}
export interface PlannerInput {
  day: string;
  now: number;
  /** When he sleeps and wakes; past midnight over 1440. After midnight `sleep` is tonight's. */
  sleep: number;
  wake: number;
  stop: string;
  today: readonly PlannerTask[];
  /** Tonight still, on the next date. */
  late: readonly PlannerTask[];
  week: readonly PlannerTask[];
  someday: readonly PlannerTask[];
  /** `way`: minutes to get there. */
  events: readonly (Omit<PlanFixed, 'look'> & { way?: number })[];
  allDay: DayPlanned['allDay'];
  done: readonly { id: string; title: string; from: number; len: number }[];
  lunch: Lunch | null;
  /** He took it off today: it waits on the list, this long. */
  lunchOff?: number | null;
  /** From when to when the clock runs; past its end it goes on until now. */
  runs: { id: string; title: string; from: number; to: number } | null;
  waits: { taskId: string; leftMin: number } | null;
  /** His own length, null: he never said. */
  lenOf: (t: PlannerTask) => number | null;
  /** What one without a length takes, by what his past says. */
  countOf: (t: PlannerTask) => number;
  smallOf: (t: PlannerTask, group: PlanGroup) => string;
}
export const LUNCH_ID = 'lunch';
export const SLEEP_ID = 'sleep';
export const WAY = 'way:';

/** One that is due, starred, or that somebody waits for has to be today. */
const keeps = (t: PlannerTask, day: string) => t.quadrant === 1 || (!!t.due_date && t.due_date <= day) || t.wait === 'stuck';

export function planDay(i: PlannerInput): DayPlanned {
  const { now, day } = i;
  // After midnight the rest of tonight and the whole new day are in sight, with his sleep between them.
  const night = now < i.sleep && i.sleep < i.wake;
  const to = night || i.sleep <= now ? i.sleep + 1440 : i.sleep;
  const nap: PlanFixed[] = night ? [{ id: SLEEP_ID, title: 'You sleep', from: i.sleep, len: i.wake - i.sleep, look: 'sleep' }] : [];
  const task = (t: PlannerTask, group: PlanGroup, plus = 0): PlanTask => {
    const own = i.lenOf(t);
    const len = own ?? PLAN.usual;
    const time = group === 'today' && t.plan_time && t.plan_day ? hmToMin(t.plan_time) + plus : null;
    const over = time !== null && time + len <= now;
    return {
      id: t.id, title: t.title, len, group, at: over ? null : time,
      ...(own === null ? { guess: true, count: i.countOf(t) } : {}),
      ...(keeps(t, day) ? { keep: true } : {}),
      ...(t.quadrant === 1 ? { star: true } : {}),
      ...(over ? { was: time } : {}),
      ...((s) => (s ? { small: s } : {}))(i.smallOf(t, group)),
    };
  };
  const here = (t: PlannerTask) => t.id !== i.runs?.id && t.id !== i.waits?.taskId;
  const lunch = i.lunch ? { from: hmToMin(i.lunch.at), len: i.lunch.min } : null;
  const past = !!lunch && lunch.from + lunch.len <= now;
  return {
    day, now, to,
    begin: !night && now < i.wake && i.sleep <= now ? i.wake : now,
    stop: hmToMin(i.stop) < i.wake ? hmToMin(i.stop) + 1440 : hmToMin(i.stop),
    tasks: [
      ...(lunch && !past ? [{ id: LUNCH_ID, title: 'Lunch', len: lunch.len, group: 'today' as const, at: lunch.from, lunch: true }] : i.lunchOff ? [{ id: LUNCH_ID, title: 'Lunch', len: i.lunchOff, group: 'today' as const, at: null, lunch: true }] : []),
      ...i.today.filter(here).map((t) => task(t, 'today')),
      ...i.late.filter(here).map((t) => task(t, 'today', 1440)),
      ...i.week.filter(here).map((t) => task(t, 'week')),
      ...i.someday.filter(here).map((t) => task(t, 'someday')),
    ],
    fixed: [
      ...i.done.map((x) => ({ ...x, look: 'done' as const, task: true })),
      ...(lunch && past ? [{ id: LUNCH_ID, title: 'Lunch', ...lunch, look: 'done' as const }] : []),
      // Nothing is planned on the way there, and nothing pushes it.
      ...i.events.flatMap(({ way, ...e }) => (way && e.from > now ? [{ id: `${WAY}${e.id}`, title: `${way} min to get there`, from: Math.max(0, e.from - way), len: Math.min(way, e.from), look: 'way' as const }] : [])),
      ...i.events.map(({ way: _, ...e }) => ({ ...e, look: e.from + e.len <= now || e.tick === 'met' ? ('done' as const) : ('event' as const) })),
      ...(i.runs ? [{ id: i.runs.id, title: i.runs.title, from: i.runs.from, len: Math.max(i.runs.to, now) - i.runs.from, look: 'now' as const, task: true }] : []),
      ...nap,
    ],
    allDay: [...i.allDay],
    waits: i.waits ? { id: i.waits.taskId, len: i.waits.leftMin } : null,
  };
}

/** What can be pushed and what can't, for drop() and fitAll(). */
export const blocksOf = (p: Pick<DayPlanned, 'tasks' | 'fixed'>): DayBlock[] => [
  ...p.fixed.filter((f) => f.look !== 'done').map((f) => ({ id: f.id, from: f.from, len: f.len, fixed: true })),
  ...p.tasks.filter((t) => t.at !== null).map((t) => ({ id: t.id, from: t.at!, len: t.len, fixed: !!t.lunch })),
];

export interface Ends {
  /** Null: nothing is left. */
  at: number | null;
  /** What could wait for tomorrow so that he is done in time. */
  wait: string[];
}
/** § 2: when he is done. `more`: with one he is just writing; `without`: what he moves away. */
export function endsOf(p: DayPlanned, o: { more?: number; without?: readonly string[] } = {}): Ends {
  const out = new Set(o.without);
  const todo: Todo[] = [
    ...(p.waits ? [{ id: p.waits.id, len: p.waits.len, at: null, keep: true }] : []),
    ...p.tasks.filter((t) => !t.lunch && t.group === 'today' && !out.has(t.id)).map((t) => ({ id: t.id, len: t.guess && t.at === null ? (t.count ?? t.len) : t.len, at: t.at, keep: t.keep })),
    ...p.tasks.filter((t) => t.group !== 'today' && t.at !== null && !out.has(t.id)).map((t) => ({ id: t.id, len: t.len, at: t.at, keep: t.keep })),
    ...(o.more ? [{ id: 'more', len: o.more, at: null, keep: true }] : []),
  ];
  const busy = blocksOf(p).filter((b) => b.fixed);
  const runs = p.fixed.find((f) => f.look === 'now');
  const end = runs ? runs.from + runs.len : null;
  const from = Math.max(p.begin, end ?? 0);
  return { at: finishAt(todo, busy, from, end), wait: canWait(todo, busy, from, end, p.stop) };
}
export const doneAround = (at: number | null): string => (at === null ? 'Nothing left today' : `Done around ${say12(at)}`);
export const youWanted = (at: number | null, stop: number): string => `You wanted ${say12(stop)}${at !== null && at <= stop ? '. It fits' : ''}`;

/** "Fit the rest in": what is for today and has no time, starred ones first, then as on the list. */
export const toFit = (tasks: readonly PlanTask[]): PlanTask[] => tasks.filter((t) => t.group === 'today' && t.at === null && !t.lunch).sort((a, b) => Number(!!b.star) - Number(!!a.star));

/** "2 done before", "2 done, 1 meeting to tick" */
export function pastWords(fixed: readonly PlanFixed[]): string | null {
  const past = fixed.filter((f) => f.look === 'done');
  const open = past.filter((f) => f.tick === 'open').length;
  const done = past.length - open;
  if (!past.length) return null;
  return open ? [done ? `${done} done` : '', `${open} ${open === 1 ? 'meeting' : 'meetings'} to tick`].filter(Boolean).join(', ') : `${done} done before`;
}

// ---------- Drawing ----------
export interface Lane { lane: number; of: number }
/** Two meetings at the same time stand next to each other. */
export function lanes(blocks: readonly Pick<DayBlock, 'id' | 'from' | 'len'>[]): Map<string, Lane> {
  const out = new Map<string, Lane>();
  let group: { id: string; lane: number }[] = [];
  let ends: number[] = [];
  const close = () => {
    for (const g of group) out.set(g.id, { lane: g.lane, of: ends.length });
    [group, ends] = [[], []];
  };
  for (const b of [...blocks].sort((x, y) => x.from - y.from || y.len - x.len)) {
    if (ends.length && ends.every((e) => e <= b.from)) close();
    const free = ends.findIndex((e) => e <= b.from);
    const lane = free < 0 ? ends.length : free;
    ends[lane] = b.from + b.len;
    group.push({ id: b.id, lane });
  }
  close();
  return out;
}
/** Five minutes are too low to be read: a block is at least `least` high, and the next one in its lane moves down a little. */
export function heights(blocks: readonly { id: string; top: number; bottom: number; lane: Lane }[], least: number, air = 2): Map<string, { top: number; height: number }> {
  const out = new Map<string, { top: number; height: number }>();
  const last = new Map<string, number>();
  for (const b of [...blocks].sort((x, y) => x.top - y.top)) {
    const key = `${b.lane.lane}/${b.lane.of}`;
    // One that has the whole width stands under everything before it.
    const above = b.lane.of === 1 ? Math.max(-Infinity, ...last.values()) : Math.max(last.get(key) ?? -Infinity, last.get('0/1') ?? -Infinity);
    const top = Math.max(b.top, above + air);
    const height = Math.max(least, b.bottom - top);
    out.set(b.id, { top, height });
    last.set(key, top + height);
  }
  return out;
}

// ---------- What he changed ----------
export interface TaskChange {
  id: string;
  title?: string;
  estimate_min?: number;
  plan_day?: string;
  plan_time?: string | null;
}
export interface DayChanges {
  tasks: TaskChange[];
  /** Lunch, for this day only; null: none; undefined: as it was. */
  lunch?: Lunch | null;
}
export function changesOf(before: readonly PlanTask[], after: readonly PlanTask[], day: string): DayChanges {
  const was = new Map(before.map((t) => [t.id, t]));
  const out: DayChanges = { tasks: [] };
  for (const t of after) {
    const b = was.get(t.id);
    if (!b || (b.at === t.at && b.len === t.len && b.title === t.title)) continue;
    if (t.lunch) {
      out.lunch = t.at === null ? null : { at: minToHm(t.at), min: t.len };
      continue;
    }
    out.tasks.push({
      id: t.id,
      ...(t.title !== b.title ? { title: t.title } : {}),
      ...(t.len !== b.len ? { estimate_min: t.len } : {}),
      ...(t.at !== b.at ? { plan_day: t.at === null ? day : addDays(day, Math.floor(t.at / 1440)), plan_time: t.at === null ? null : minToHm(t.at % 1440) } : {}),
    });
  }
  return out;
}
/** Its steps have times of their own: a new length is shared out among them, so it is the same everywhere. */
export function shareOut(mins: readonly number[], total: number): number[] {
  const sum = mins.reduce((a, b) => a + b, 0);
  if (!mins.length || !sum) return [...mins];
  const least = Math.max(total, mins.length);
  const out = mins.map((m) => Math.max(1, Math.floor((m / sum) * least)));
  // What rounding left goes to the longest.
  const big = mins.indexOf(Math.max(...mins));
  out[big] = Math.max(1, out[big] + least - out.reduce((a, b) => a + b, 0));
  return out;
}

/** The next moment something can begin. */
export const soonestOf = (p: Pick<DayPlanned, 'now'>): number => Math.ceil(p.now / PLAN.fine) * PLAN.fine;
/** `id` put at `want`, as near as there is room: the tasks as they are then, and what is said. Null: no room. */
export function placed(p: DayPlanned, id: string, want: number, len?: number): { tasks: PlanTask[]; say: string } | null {
  const t = p.tasks.find((x) => x.id === id);
  if (!t) return null;
  const got = drop(blocksOf(p), { id, len: len ?? t.len }, want, soonestOf(p), p.to);
  if (!got) return null;
  const where = new Map(got.blocks.map((b) => [b.id, b.from]));
  const off = got.off.length === 1 ? `. No room for ${p.tasks.find((x) => x.id === got.off[0])?.title} now, it is on the list` : got.off.length ? `. No room for ${got.off.length} now, they are on the list` : '';
  const made = got.moved.length ? `. ${got.moved.length === 1 ? 'One other' : `${got.moved.length} others`} made room` : '';
  return { tasks: at(p.tasks, where).map((x) => (x.id === id && len ? { ...x, len } : x)), say: `${t.title} at ${say12(got.at)}${off || made}` };
}
/** The tasks with the times of `where`; what isn't in there has none. */
export const at = (tasks: readonly PlanTask[], where: ReadonlyMap<string, number>): PlanTask[] => tasks.map((t) => ({ ...t, at: where.get(t.id) ?? null, was: where.has(t.id) ? undefined : t.was }));

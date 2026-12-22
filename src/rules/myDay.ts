// "My day": when he wakes, works and sleeps. The one place that knows his hours; reminders, Ro, the
// route, the widgets and the watch ask here. Every time may cross midnight, so nothing outside this
// file (and day.ts) compares clock times.
import { dayFrom, dayKey, istClock, minuteOfDay, type DayRule } from './day';

export type Weekend = 'game' | 'out' | 'read';
export interface MyDay {
  wake: string;
  sleep: string;
  work: { start: string; end: string };
  /** 0 = Sunday to 6 = Saturday. */
  workDays: readonly number[];
  weekend: Weekend;
}
/** His hours. Suggested once on Today; saved only when he says yes. */
export const MY_DAY: MyDay = { wake: '09:00', sleep: '02:00', work: { start: '11:00', end: '23:00' }, workDays: [1, 2, 3, 4, 5], weekend: 'game' };
export const MY_DAY_ROLLOVER = 180;
/** The bedtime reminder comes this long before sleep. */
export const BEDTIME_BEFORE = 30;
/** Goodnight and the wrap-up are offered this long before sleep. */
export const WRAP_UP_BEFORE = 120;

const DAY = 1440;
export const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** Minutes from one clock time to the next time the other comes round. */
export const until = (from: number, to: number): number => (((to - from) % DAY) + DAY) % DAY;
/** Is a clock minute in [start, end)? Either side of midnight. The same time twice: never. */
export const between = (m: number, start: string | number, end: string | number): boolean => {
  const [a, b] = [start, end].map((x) => (typeof x === 'string' ? mins(x) : x));
  return until(a, m) < until(a, b);
};
/** 'HH:MM' so many minutes earlier or later. */
export const shift = (time: string, by: number): string => {
  const m = until(0, mins(time) + by);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
/** "9:00", "23:00": how times read in My day. */
export const plainTime = (time: string): string => time.replace(/^0(?=\d)/, '');

const clockMin = (ts: Date | number) => {
  const c = istClock(ts);
  return c.hour * 60 + c.minute;
};
const weekdayOf = (key: string) => new Date(`${key}T12:00:00Z`).getUTCDay();

export const asleepAt = (ts: Date | number, my: Pick<MyDay, 'wake' | 'sleep'>): boolean => between(clockMin(ts), my.sleep, my.wake);
/** The date his waking day began: 00:30 on a Saturday is still Friday's. */
export const wakingDay = (ts: Date | number, my: Pick<MyDay, 'wake'>): string => dayKey(ts, mins(my.wake));
export const isWorkDay = (key: string, my: Pick<MyDay, 'workDays'>): boolean => my.workDays.includes(weekdayOf(key));

export type DayPart = 'sleep' | 'before' | 'work' | 'after' | 'weekend';
/** Which part of his day a moment is in. */
export function dayPart(ts: Date | number, my: MyDay): DayPart {
  if (asleepAt(ts, my)) return 'sleep';
  if (!isWorkDay(wakingDay(ts, my), my)) return 'weekend';
  const m = clockMin(ts);
  if (between(m, my.work.start, my.work.end)) return 'work';
  return until(mins(my.wake), m) < until(mins(my.wake), mins(my.work.start)) ? 'before' : 'after';
}
const WEEKEND_DOES = { game: 'game', out: 'walk', read: 'read' } as const;
/** What Ro does when nothing else is on. */
export function usualActivity(ts: Date | number, my: MyDay): 'sleep' | 'walk' | 'work' | 'game' | 'read' {
  const part = dayPart(ts, my);
  if (part === 'weekend') return WEEKEND_DOES[my.weekend];
  return { sleep: 'sleep', before: 'walk', work: 'work', after: 'game' } [part] as 'sleep' | 'walk' | 'work' | 'game';
}
/** The clock times at which that can change. */
export const changesAt = (my: MyDay): string[] => [my.wake, my.work.start, my.work.end, my.sleep];

/** From two hours before sleep until the new day starts (or he sleeps, when that is later). */
export function wrapUpNow(ts: Date | number, my: Pick<MyDay, 'wake' | 'sleep'>, rule: DayRule): boolean {
  const start = shift(my.sleep, -WRAP_UP_BEFORE);
  const from = dayFrom(dayKey(ts, rule), rule);
  return between(clockMin(ts), start, between(from, start, my.wake) ? from : my.sleep);
}
export const bedtimeOf = (my: Pick<MyDay, 'sleep'>): string => shift(my.sleep, -BEDTIME_BEFORE);

/** Hours drawn on the laptop's day line, as hours after midnight: 9 and 26 for 9:00 to 2:00. */
export function lineHours(my: Pick<MyDay, 'wake' | 'sleep'>): [number, number] {
  const from = mins(my.wake);
  return [Math.floor(from / 60), Math.ceil(minuteOfDay(my.sleep, from) / 60)];
}

/** "Mon to Fri", "Mon, Wed, Fri", "Every day", "None" (weeks start on Monday). */
export function workDaysText(days: readonly number[]): string {
  const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const on = NAMES.map((_, i) => days.includes((i + 1) % 7));
  const list = NAMES.filter((_, i) => on[i]);
  if (!list.length) return 'None';
  if (list.length === 7) return 'Every day';
  const first = on.indexOf(true);
  const run = on.slice(first, first + list.length).every(Boolean);
  return run && list.length > 2 ? `${list[0]} to ${list.at(-1)}` : list.join(', ');
}


/** Quarter hours: what the bar on My day can be dragged to. */
export const BAR_STEP = 15;
export type BarHandle = 'start' | 'end' | 'sleep';
/** Where work starts, ends and sleep begins, in minutes after waking up. */
export const barPlaces = (my: MyDay): Record<BarHandle, number> => {
  const at = (t: string) => until(mins(my.wake), mins(t));
  return { start: at(my.work.start), end: at(my.work.end), sleep: at(my.sleep) };
};
/** One line of the bar moved to `at` minutes after waking; it stops at its neighbours. */
export function moveBar(my: MyDay, handle: BarHandle, at: number): MyDay {
  const p = barPlaces(my);
  const [lo, hi] = { start: [0, p.end], end: [p.start, p.sleep], sleep: [p.end, DAY - BAR_STEP] }[handle];
  const time = shift(my.wake, Math.max(lo, Math.min(hi, Math.round(at / BAR_STEP) * BAR_STEP)));
  return handle === 'sleep' ? { ...my, sleep: time } : { ...my, work: { ...my.work, [handle]: time } };
}
/**
 * A typed time: the others give way so that waking, work and sleep stay in this order. Work outside
 * the waking hours moves waking or sleep; a new waking or sleep time cuts work short.
 */
export function fitDay(my: MyDay, typed: 'wake' | 'sleep' | 'work'): MyDay {
  let { wake, sleep, work } = my;
  const asleep = (t: string, edge: 'start' | 'end') => (edge === 'start' ? between(mins(t), sleep, wake) : t !== sleep && between(mins(t), sleep, wake));
  if (asleep(work.start, 'start')) typed === 'work' ? (wake = work.start) : (work = { ...work, start: wake });
  if (asleep(work.end, 'end')) typed === 'work' ? (sleep = work.end) : (work = { ...work, end: sleep });
  if (until(mins(wake), mins(work.end)) < until(mins(wake), mins(work.start))) work = { start: work.start, end: work.start };
  return { ...my, wake, sleep, work };
}
export const WEEKEND_LABEL: Record<Weekend, string> = { game: 'Gaming at home', out: 'Out and about', read: 'Reading' };

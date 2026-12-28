// The cards on Today: the one thing that is on, with one button, and what comes after it
// (docs/SPEC.md "Today"). Pure: the screen, the laptop and the pop-up show what this says.

import { RULES } from './config';
import { minuteOfDay } from './day';
import type { RemoteClock } from './remote';
import { time12 } from './clock12';

export type DeckKind = 'task' | 'plan' | 'event' | 'date' | 'movie' | 'lunch' | 'walk' | 'read' | 'morning' | 'free' | 'empty' | 'close' | 'hours' | 'talk' | 'clock' | 'forgot' | 'slip';
export type DeckAct = 'done' | 'start' | 'leave' | 'live' | 'pages' | 'plan' | 'ideas' | 'add' | 'close' | 'yes' | 'talk' | 'stop' | 'say' | 'goon';
export const ACT_LABEL: Record<DeckAct, string> = { done: 'Done', start: 'Start', leave: 'On my way', live: 'Start', pages: '+5', plan: 'Start', ideas: 'Ideas', add: 'Add', close: 'Close', yes: 'Yes', talk: 'Look', stop: 'Stop', say: 'Say', goon: 'Go on' };

export interface DeckCard {
  id: string;
  kind: DeckKind;
  sub: string;
  title: string;
  /** How far along, 0 to 1; null: no line. */
  f: number | null;
  /** null: there is nothing left to do, so no button. */
  act: DeckAct | null;
}
/** Something with a beginning and an end, in ms. */
export interface OnThing {
  id: string;
  kind: 'plan' | 'event' | 'date' | 'movie' | 'lunch';
  title: string;
  from: number;
  /** null: nobody said. */
  to: number | null;
  /** "38 min left" (work, a call, the gym) instead of "until 21:30". */
  counts?: boolean;
}
export interface DeckTask {
  id: string;
  title: string;
  /** When it was planned for, and how long it takes. */
  at: number | null;
  min: number | null;
  /** Its steps: how many are done, how many there are, and the next one. */
  steps?: { done: number; of: number; next: string | null } | null;
  /** He left it for another: where he was; null: at the start. */
  waits?: { line: string | null } | null;
}
export interface NextThing {
  id: string;
  kind: 'task' | 'plan' | 'event' | 'date' | 'movie' | 'lunch';
  title: string;
  /** 'HH:MM', or null: after the rest. */
  time: string | null;
  /** Tonight still, but after midnight. */
  late?: boolean;
}
export interface DeckInput {
  now: number;
  /** Writes a moment as 'HH:MM'. */
  clock: (ms: number) => string;
  running: { id: string; title: string; from: number; planned: number } | null;
  on: readonly OnThing[];
  /** The clock of a game, a book, a film or a walk. */
  timer?: RemoteClock | null;
  /** From last night: a clock nobody stopped, and what slipped when the watch closed the day. One question each. */
  morning?: readonly { kind: 'forgot' | 'slip'; id: string; title: string; sub: string; act: 'yes' | 'say' }[];
  /** A plan he has to leave for. */
  leave: { id: string; title: string; at: number } | null;
  dateDay: { id: string; title: string } | null;
  /** "Is this your day?", asked until he answers: "9:00 to 2:00". */
  askHours?: string | null;
  task: DeckTask | null;
  next: readonly NextThing[];
  /** A work day, and nothing is chosen yet. */
  unplanned: boolean;
  /** A trip is tomorrow and he is off work: the bag, with what is in it already. */
  pack?: { id: string; title: string; done: number; of: number } | null;
  /** The talk about what slipped is waiting: its title and the small line. */
  talk?: { title: string; sub: string } | null;
  /** Steps still missing, when a walk now would do it. */
  walk: number | null;
  /** The book he is in, when there are pages left for today and it is late. */
  read: { title: string; done: number; of: number } | null;
  /** The last hours of his day, or already after midnight. */
  late: boolean;
  /** He said good night: only that is on, until he starts something again. */
  said?: boolean;
  allDone: boolean;
  doneToday: number;
  hour: number;
}

const MIN = 60_000;
/** Tomorrow morning is this far away: then it is no reason to stay up. */
const FAR = 4 * 60 * MIN;
/** "On my way" is the first card this long before he has to leave. */
const LEAVE_SOON = 60 * MIN;

/** "38 min", "1 hr", "1 hr 10" */
export const spell = (min: number): string => (min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)} hr ${min % 60}` : `${min / 60} hr`);
const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const inWords = (n: number): string => NUMBERS[n] ?? String(n);
export const partOfDay = (hour: number): 'morning' | 'afternoon' | 'evening' => (hour >= 17 || hour < 4 ? 'evening' : hour < 12 ? 'morning' : 'afternoon');

const share = (now: number, from: number, to: number) => Math.max(0.02, Math.min(1, (now - from) / Math.max(1, to - from)));
const left = (now: number, to: number) => (to - now >= MIN / 2 ? `Now, ${spell(Math.ceil((to - now) / MIN))} left` : 'Now');

/** § 6: past its end the clock counts up, quietly; what counts stops at `overrunMaxMin`. */
export function runLeft(now: number, to: number): string {
  const over = Math.min(RULES.time.overrunMaxMin, Math.floor((now - to) / MIN));
  return over >= 1 ? `${spell(over)} over` : left(now, to);
}
/** On the way back to a task he left. */
export const youWereAt = (line: string | null | undefined): string => (line ? `You were at: ${line}` : 'You were at the start');

function onCard(t: OnThing, i: DeckInput): DeckCard {
  return { id: t.id, kind: t.kind, title: t.title, sub: t.to === null ? 'Now' : t.counts ? left(i.now, t.to) : `Now, until ${i.clock(t.to)}`, f: t.to === null ? null : share(i.now, t.from, t.to), act: 'done' };
}

function taskCard(t: DeckTask, i: DeckInput): DeckCard {
  const card = { id: t.id, kind: 'task' as const, title: t.title };
  const steps = t.steps?.of ? t.steps : null;
  if (t.waits) return { ...card, sub: youWereAt(t.waits.line), f: steps ? steps.done / steps.of : null, act: 'goon' };
  if (t.at !== null && t.at <= i.now) {
    const to = t.at + (t.min ?? 0) * MIN;
    const on = to > i.now;
    return { ...card, sub: on ? left(i.now, to) : 'Now', f: on ? share(i.now, t.at, to) : steps ? steps.done / steps.of : null, act: 'done' };
  }
  const f = steps ? steps.done / steps.of : null;
  if (steps && !steps.next) return { ...card, sub: 'All steps done', f, act: 'done' };
  const sub = t.at !== null ? `Next, at ${i.clock(t.at)}` : steps ? `Step ${steps.done + 1} of ${steps.of}, ${steps.next}` : t.min ? `Next, about ${spell(t.min)}` : 'Next';
  return { ...card, sub, f, act: 'start' };
}

/** "Playing, 25 min, till 21:45" */
export function clockCard(c: RemoteClock, i: Pick<DeckInput, 'now' | 'clock'>): DeckCard {
  const min = Math.floor((i.now - c.from) / MIN);
  const long = c.paused ? 'paused' : min < 1 ? 'just now' : spell(min);
  const card = { id: c.run, kind: 'clock' as const, title: c.t, f: null, act: 'stop' as const };
  const f = c.limit ? share(i.now, c.from, c.limit) : null;
  const till = c.limit && c.limit > i.now && !c.paused ? `, till ${i.clock(c.limit)}` : '';
  if (c.k === 'game') return { ...card, sub: `Playing, ${long}${till}`, f };
  if (c.k === 'read') return { ...card, sub: `Reading, ${long}${till}`, f };
  if (c.k === 'walk') return { ...card, title: 'Out for a walk', sub: cap(long) };
  return { ...card, title: c.t || 'A film', sub: c.paused ? 'The film is paused' : 'Nothing buzzes till you stop', f: c.min ? share(i.now, c.from, c.from + c.min * MIN) : null };
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

const closeCard = (i: DeckInput): DeckCard => ({ id: 'close', kind: 'close', sub: i.doneToday ? `${inWords(i.doneToday)} ${i.doneToday === 1 ? 'thing' : 'things'} today` : 'The day is over', title: 'Good night', f: null, act: i.said ? null : 'close' });

/** Everything that wants to be the first card, the first one first. Never empty. */
function tops(i: DeckInput): DeckCard[] {
  const out: DeckCard[] = [];
  if (i.running) out.push({ id: i.running.id, kind: 'task', title: i.running.title, sub: runLeft(i.now, i.running.from + i.running.planned * MIN), f: share(i.now, i.running.from, i.running.from + i.running.planned * MIN), act: 'done' });
  const clock = i.running ? null : i.timer;
  if (clock) out.push(clockCard(clock, i));
  if (i.said) return [...out, closeCard(i)];
  if (i.askHours) out.push({ id: 'hours', kind: 'hours', sub: 'Is this your day?', title: i.askHours, f: null, act: 'yes' });
  if (i.leave && i.leave.at - i.now <= LEAVE_SOON) out.push({ id: i.leave.id, kind: 'plan', sub: `Leave at ${i.clock(i.leave.at)}`, title: i.leave.title, f: null, act: 'leave' });
  // The film of a plan or a film night is on once, not twice.
  out.push(...i.on.filter((t) => !(clock && t.id === clock.id)).map((t) => onCard(t, i)));
  out.push(...(i.morning ?? []).map((q): DeckCard => ({ ...q, f: null })));
  if (i.dateDay) out.push({ id: i.dateDay.id, kind: 'date', sub: 'Work can wait today', title: i.dateDay.title, f: null, act: 'live' });
  else if (i.unplanned) out.push({ id: 'morning', kind: 'morning', sub: '2 minutes', title: 'Plan your day', f: null, act: 'plan' });
  if (i.talk) out.push({ id: 'talk', kind: 'talk', sub: i.talk.sub, title: i.talk.title, f: null, act: 'talk' });
  const task = i.task && i.task.id !== i.running?.id ? taskCard(i.task, i) : null;
  if (task?.act === 'done' || task?.act === 'goon') out.push(task);
  if (i.pack) out.push({ id: i.pack.id, kind: 'plan', sub: 'Tomorrow you go', title: i.pack.title, f: i.pack.of ? i.pack.done / i.pack.of : null, act: 'done' });
  if (task?.act === 'start') out.push(task);
  // What is planned for later is no reason not to go for a walk now.
  const free = !out.length || out.every((c) => c.kind === 'task' && c.act === 'start' && c.id === i.task?.id && i.task.at !== null);
  if (free) {
    const rest: DeckCard[] = [];
    if (i.walk) rest.push({ id: 'walk', kind: 'walk', sub: `${i.walk.toLocaleString('en-IN')} steps to go`, title: `${{ morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' }[partOfDay(i.hour)]} walk`, f: null, act: 'done' });
    if (i.read) rest.push({ id: 'read', kind: 'read', sub: `${i.read.done} of ${i.read.of} pages`, title: i.read.title, f: i.read.done / i.read.of, act: 'pages' });
    // Late, and what is next is for tomorrow: then the day comes first.
    if (i.late && !rest.length && i.task?.at && i.task.at - i.now > FAR) rest.push(closeCard(i));
    out.unshift(...rest);
  }
  if (out.length) return out;
  if (i.late) return [closeCard(i)];
  if (i.allDone) return [{ id: 'free', kind: 'free', sub: 'All done for today', title: `Free ${partOfDay(i.hour)}`, f: null, act: 'ideas' }];
  return [{ id: 'empty', kind: 'empty', sub: 'Nothing planned yet', title: 'One small thing is enough', f: null, act: 'add' }];
}

/** The card on top and at most two behind it. */
export function deckOf(i: DeckInput): DeckCard[] {
  const first = tops(i);
  const more = i.next.filter((n) => !first.some((c) => c.id === n.id)).map((n): DeckCard => ({ id: n.id, kind: n.kind, title: n.title, sub: n.time ? `Next, at ${time12(n.time)}` : 'Next', f: null, act: n.kind === 'task' ? 'start' : 'done' }));
  return [...first, ...more].slice(0, 3);
}

/** By time, tonight after midnight behind the evening, and what has no time at the end as it came. */
export const inOrder = <T extends NextThing>(next: readonly T[], from: number): T[] => {
  const when = (n: T) => (n.time ? (n.late ? 1440 : 0) + minuteOfDay(n.time, from) : Infinity);
  return [...next].sort((a, b) => (when(a) === when(b) ? 0 : when(a) - when(b)));
};
/** "Read 10 pages", "Read 5 more pages" */
export const readRow = (done: number, of: number) => ({ id: 'read', time: null, title: `Read ${of - done} ${done ? 'more ' : ''}${of - done === 1 ? 'page' : 'pages'}` });

/** The two lines under it: what comes next, and closing the day as the last thing. */
export function nextRows(next: readonly Pick<NextThing, 'id' | 'time' | 'title'>[], top: string, n = 2): { id: string; time: string; title: string }[] {
  const rows = next.filter((x) => x.id !== top).slice(0, n).map((x) => ({ id: x.id, time: x.time ? time12(x.time) : 'Then', title: x.title }));
  return rows.length < n && top !== 'close' ? [...rows, { id: 'close', time: 'Last', title: 'Close the day' }] : rows;
}

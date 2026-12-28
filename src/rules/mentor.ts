// The mentor's rules (docs/FEATURE-NEW-LOOK.md § 8). No AI, no network: the same tasks always give
// the same answer. Times are minutes of his day, counted from its midnight: 01:00 is 1500.
// Taken over from design/new-look/planner/engine.js.

export const MENTOR = {
  /** Three big things at most, and one sitting of small ones. */
  maxBig: 3,
  smallUpTo: 20,
  smallSitting: 60,
  /** A gap counts from this long on; after an event he gets ten minutes to breathe. */
  minGap: 20,
  breathe: 10,
  shortestPart: 40,
  lunch: 45,
  /** His guess times this, while there are not enough finished ones to know better. */
  careful: 1.25,
  /** "Two minutes: do it right away", the short clock, and when a break is offered first. */
  quick: 2,
  round: 20,
  restAfter: 60,
  /** What a task without a guess counts as. */
  unknown: 30,
} as const;

/** What happens if it waits: someone is stuck, it costs me something, nobody notices but I care, nothing. */
export type Wait = 'stuck' | 'costs' | 'matters' | 'nothing';
/** The finish line: a rough version, one part finished, ready to send. */
export type Enough = 'rough' | 'part' | 'send';

export interface MTask {
  id: string;
  title: string;
  /** His guess, in minutes. */
  est: number;
  /** Which finished tasks it is compared with: its list. */
  kind: string;
  /** Days until it is due: 0 today or before, null without a date. */
  due: number | null;
  /** That day in words: "Thursday". */
  dueOn?: string;
  /** He put it on today himself. */
  mine?: boolean;
  wait: Wait | null;
  who?: string | null;
  /** How often it has moved. */
  carried: number;
  /** "Something came up": it comes back at its own time. */
  held?: boolean;
  /** It took longer before: his own time counts this much more. */
  more?: number;
  /** The place among equals. */
  order: number;
}
export type Past = Record<string, { x: number; n: number } | undefined>;

export interface MEvent {
  title: string;
  from: number;
  to: number;
  /** When he leaves for it. */
  leave?: number;
  /** Minutes after it that are not planned; ten without. */
  after?: number;
}
export interface MDay {
  start: number;
  end: number;
  /** How much of the free time gets planned: 0.7. */
  share: number;
  lunch: number | null;
  lunchMin?: number;
  events: readonly MEvent[];
}

const r5 = (x: number) => Math.round(x / 5) * 5;
const r15 = (x: number) => Math.floor(x / 15) * 15;
const starts = (e: MEvent) => e.leave ?? e.from;
const ends = (e: MEvent) => e.to + (e.after ?? MENTOR.breathe);

/** "45 min", "6 h 50" */
export const dur = (m: number): string => (m < 60 ? `${m}\u00a0min` : `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${String(m % 60).padStart(2, '0')}` : ''}`);
/** Minutes of the day as a clock time: 1500 is "1:00". */
export const clockOfDay = (m: number): string => {
  const x = ((m % 1440) + 1440) % 1440;
  return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
};

/** How long finished things of a list really took against the guess. */
export function pastOf(done: readonly { kind: string; est: number | null; took: number | null }[]): Past {
  const by: Record<string, number[]> = {};
  for (const t of done) if (t.est && t.took) (by[t.kind] ??= []).push(t.took / t.est);
  return Object.fromEntries(Object.entries(by).map(([k, r]) => [k, { x: r.reduce((a, b) => a + b, 0) / r.length, n: r.length }]));
}
/** How long it will really take: his own past (at least three finished ones), or a careful guess. */
export function real(t: Pick<MTask, 'est' | 'kind' | 'more'>, past: Past): number {
  const p = past[t.kind];
  if (t.est <= 5) return t.est;
  return Math.max(5, r5(r5(t.est * (p && p.n >= 3 ? Math.min(2, Math.max(1, p.x)) : MENTOR.careful)) * (t.more ?? 1)));
}

/** What a day can hold from a minute on: its gaps, all the free time, and how much of it gets planned. */
export function room(day: MDay, from: number): { gaps: [number, number][]; free: number; plan: number } {
  const blocks = day.events.map((e) => ({ a: starts(e), b: ends(e) }));
  if (day.lunch !== null && from < day.lunch + 15) blocks.push({ a: day.lunch, b: day.lunch + (day.lunchMin ?? MENTOR.lunch) });
  blocks.sort((x, y) => x.a - y.a);
  const gaps: [number, number][] = [];
  let at = from;
  for (const b of blocks) {
    if (b.b <= at) continue;
    const to = Math.min(b.a, day.end);
    if (to - at >= MENTOR.minGap) gaps.push([at, to]);
    at = Math.max(at, b.b);
  }
  if (day.end - at >= MENTOR.minGap) gaps.push([at, day.end]);
  const free = gaps.reduce((s, g) => s + g[1] - g[0], 0);
  return { gaps, free, plan: r15(free * day.share) };
}

/** What comes first, and why, in words: the two strongest reasons. */
export function weigh(t: MTask): { points: number; why: string[] } {
  const r: [number, string][] = [];
  if (t.due !== null && t.due <= 0) r.push([40, 'it is due today']);
  else if (t.due === 1) r.push([25, 'it is due tomorrow']);
  else if (t.due !== null && t.due <= 5) r.push([10, t.dueOn ? `it is due ${t.dueOn}` : 'it is due this week']);
  if (t.wait === 'stuck') r.push([30, `${t.who?.trim() || 'someone'} is waiting`]);
  if (t.wait === 'costs') r.push([20, 'waiting costs you']);
  if (t.wait === 'matters') r.push([15, 'it matters and nobody will chase you for it']);
  if (t.carried && t.wait !== 'nothing') r.push([Math.min(15, 5 * t.carried), t.carried === 1 ? 'it has moved once already' : `it has moved ${t.carried} times already`]);
  // The least there is: he put it on today himself. It never beats a real reason.
  if (t.mine) r.push([1, 'you put it on today']);
  r.sort((a, b) => b[0] - a[0]);
  return { points: r.reduce((s, x) => s + x[0], 0), why: r.slice(0, 2).map((x) => x[1]) };
}
export const because = (t: MTask): string => weigh(t).why.join(', and ') || 'nothing breaks if it waits';

export const order = <T extends MTask>(tasks: readonly T[], past: Past): T[] => tasks.slice().sort((a, b) => weigh(b).points - weigh(a).points || real(a, past) - real(b, past) || a.order - b.order);
export const isSmall = (t: MTask, past: Past): boolean => real(t, past) <= MENTOR.smallUpTo;

/** Three big things, one sitting of small ones, and the rest is not today. `maxBig`: how many big ones. */
export function pick(tasks: readonly MTask[], cap: number, past: Past, maxBig: number = MENTOR.maxBig): { big: MTask[]; small: MTask[]; not: MTask[] } {
  const all = order(tasks, past);
  const small: MTask[] = [];
  let big: MTask[] = [];
  const not: MTask[] = [];
  let sitting = 0;
  for (const t of all.filter((x) => isSmall(x, past))) {
    const m = real(t, past);
    if (sitting + m <= MENTOR.smallSitting && weigh(t).points > 0) {
      small.push(t);
      sitting += m;
    } else not.push(t);
  }
  let left = cap - sitting;
  const large = all.filter((t) => !isSmall(t, past));
  for (const t of large) {
    const m = real(t, past);
    if (big.length < maxBig && (m <= left || !big.length) && weigh(t).points > 0) {
      big.push(t);
      left -= m;
    } else not.push(t);
  }
  // Something that matters but nobody chases gets a place too, even if only its first hour.
  const quiet = large.find((t) => t.wait === 'matters' && !big.includes(t));
  if (quiet && !big.some((t) => t.wait === 'matters')) {
    const last = big.at(-1);
    if (big.length === maxBig && last && last.wait !== 'stuck' && !(last.due !== null && last.due <= 0)) {
      big = big.slice(0, -1);
      left += real(last, past);
      not.unshift(last);
    }
    if (big.length < maxBig && left >= MENTOR.shortestPart) {
      big.push(quiet);
      not.splice(not.indexOf(quiet), 1);
    }
  }
  return { big, small, not };
}

/** Two minutes or less: they come first, what has moved most often before the others. */
export const quicks = <T extends MTask>(tasks: readonly T[]): T[] => tasks.filter((t) => t.est <= MENTOR.quick && !t.held).sort((a, b) => b.carried - a.carried || a.order - b.order);

export interface Lead {
  /** The one suggestion, or null when nothing asks for today. */
  one: MTask | null;
  /** What comes after it today. */
  rest: MTask[];
  not: MTask[];
}
export interface LeadOptions {
  /** How many big ones today; 0: none any more. */
  maxBig?: number;
  /** The first of the day is the biggest one, or the one that has moved most (rules/tries.ts). */
  first?: 'big' | 'moved' | null;
  /** Right after an event: the small ones come first. */
  smallFirst?: boolean;
}
function firstOf(plan: MTask[], open: readonly MTask[], past: Past, o: LeadOptions): MTask[] {
  if (!o.first) return plan;
  // The biggest of today's; what has moved most, whether it had a place today or not.
  const from = o.first === 'big' ? plan : order(open, past);
  const by = o.first === 'big' ? (t: MTask) => real(t, past) : (t: MTask) => t.carried;
  const top = from.reduce<MTask | null>((a, b) => (!a || by(b) > by(a) ? b : a), null);
  return top && by(top) > 0 ? [top, ...plan.filter((t) => t !== top)] : plan;
}
/** Which one first: the best that is left after the ones he waved away. Never a list. */
export function lead(tasks: readonly MTask[], cap: number, past: Past, skip: readonly string[] = [], o: LeadOptions = {}): Lead {
  const open = tasks.filter((t) => !t.held && t.est > MENTOR.quick);
  const p = pick(open, cap, past, o.maxBig);
  const plan = firstOf([...p.big, ...p.small], open, past, o);
  // Two big things are done and he wants no third: only small ones come after that.
  const rest = order(open, past).filter((t) => !plan.includes(t) && weigh(t).points > 0 && (o.maxBig !== 0 || isSmall(t, past)));
  const line = [...plan, ...(o.smallFirst ? [...rest].sort((a, b) => Number(isSmall(b, past)) - Number(isSmall(a, past))) : rest)];
  if (o.smallFirst) line.sort((a, b) => Number(isSmall(b, past)) - Number(isSmall(a, past)));
  const one = line.find((t) => !skip.includes(t.id)) ?? line[0] ?? null;
  return { one, rest: order(plan.filter((t) => t !== one), past), not: p.not.filter((t) => t !== one) };
}

/** At most two questions "What happens if this waits till tomorrow?": the ones without an answer or a date. */
export const toAsk = (tasks: readonly MTask[], n = 2): MTask[] =>
  tasks
    .filter((t) => !t.wait && !(t.due !== null && t.due <= 0) && t.est > MENTOR.quick && !t.held)
    .sort((a, b) => Number(!!b.mine) - Number(!!a.mine) || (a.due ?? 9) - (b.due ?? 9) || a.order - b.order)
    .slice(0, n);

/** Something small that has waited longest, for a gap of so many minutes. */
export const gapTask = (min: number, tasks: readonly MTask[], past: Past): MTask | null => order(tasks.filter((t) => !t.held && real(t, past) <= min), past)[0] ?? null;

const isIn = (m: number, e: MEvent) => m >= starts(e) && m < e.to;
/** "the client review" for something said like that, else its title as it is. */
const THE = /\b(call|review|meeting|lunch|dinner|breakfast|interview|sync|shoot|class|session|check-?in|standup|stand-up|film|movie|show|party|wedding)\b/i;
export const theEvent = (title: string): string => (THE.test(title) && !/\bwith\b/i.test(title) ? `the ${/^[A-Z][a-z]/.test(title) ? title[0].toLowerCase() + title.slice(1) : title}` : title);

export interface HoldTime {
  key: 'soon' | 'after' | 'late' | 'tomorrow';
  at: number;
  label: string;
}
/** When to bring something back: real moments of this day, never "later". Tomorrow is always there. */
export function holdTimes(now: number, day: MDay): HoldTime[] {
  const out: HoldTime[] = [];
  const inside = (m: number) => day.events.find((e) => isIn(m, e));
  let at = Math.ceil((now + 30) / 5) * 5;
  let label = 'In 30 minutes';
  // Two meetings in a row: after the last of them.
  for (let e = inside(at); e; e = inside(at)) {
    at = ends(e);
    label = `After ${theEvent(e.title)}`;
  }
  if (at < day.end - 15) out.push({ key: 'soon', at, label });
  const next = day.events.filter((e) => e.from > at).sort((a, b) => a.from - b.from)[0];
  if (next && ends(next) < day.end - 45 && !inside(ends(next))) out.push({ key: 'after', at: ends(next), label: `After ${theEvent(next.title)}` });
  const last = day.end - 30;
  if (last - now > 60 && !inside(last) && !out.some((o) => o.at === last)) out.push({ key: 'late', at: last, label: 'Before I stop' });
  return [...out, { key: 'tomorrow', at: day.start, label: 'Tomorrow' }];
}

export const ASK = { quiet: 60, apart: 45, most: 6 } as const;
export interface AskInput {
  now: number;
  day: MDay;
  /** When the running clock ends. */
  roundEnd?: number | null;
  held?: readonly { id: string; at: number }[];
  /** When it asked last, and when he last did anything here. */
  last?: number | null;
  active?: number | null;
  asked?: number;
  /** A day off, something for both of them, or switched off. */
  off?: boolean;
  /** Times a day at most, and never before this minute. */
  most?: number;
  from?: number;
  /** It may ask in a meeting too. */
  inMeetings?: boolean;
  /** Moments it asks at whatever else: the end of ten minutes off, one more after lunch. Not counted against `most`. */
  also?: readonly number[];
}
export interface NextAsk {
  at: number;
  why: 'round' | 'held' | 'quiet';
  id?: string;
}
/**
 * When "How's it going?" comes: at the end of a clock, when something held is due, or after a quiet
 * hour. Not in a meeting or right after it, not outside his work hours, not too often.
 */
export function nextAsk(i: AskInput): NextAsk | null {
  const { now, day, roundEnd = null, held = [], last = null, active = null, asked = 0, most = ASK.most, from = 0 } = i;
  if (i.off) return null;
  const free = (m: number): number => {
    let at = Math.max(m, from);
    for (let k = 0; k <= day.events.length && !i.inMeetings; k++) {
      const e = day.events.find((x) => at >= starts(x) && at < ends(x));
      if (!e) break;
      at = ends(e);
    }
    return at;
  };
  const all: NextAsk[] = [];
  if (roundEnd !== null) all.push({ at: roundEnd, why: 'round' });
  for (const h of held) all.push({ at: free(Math.max(now, h.at)), why: 'held', id: h.id });
  if (roundEnd === null && asked < most) all.push({ at: free(Math.max(now, (active ?? day.start) + ASK.quiet, last === null ? 0 : last + ASK.apart, day.start + ASK.quiet)), why: 'quiet' });
  if (roundEnd === null) for (const at of i.also ?? []) if (last === null || last < at) all.push({ at: free(Math.max(now, at)), why: 'quiet' });
  return all.filter((c) => c.at < day.end).sort((a, b) => a.at - b.at)[0] ?? null;
}

/** A morning's plan: what gets a time today, and what goes to tomorrow. Nothing that is due waits, and no time of his own is taken away. */
export function settle(l: Lead, own: (id: string) => { today: boolean; time: boolean }): { today: MTask[]; later: MTask[] } {
  const today = [l.one, ...l.rest].filter((t): t is MTask => !!t);
  return { today, later: l.not.filter((t) => own(t.id).today && !own(t.id).time && !(t.due !== null && t.due <= 0)) };
}

/** What "It's done" means: a last look first, today's part is finished, or all of it. */
export type Finish = 'last' | 'part' | 'all';
export function finishAs(t: Pick<MTask, 'est' | 'due' | 'wait'>, i: { enough: Enough | null; openSteps: number; work: boolean }): Finish {
  const out = i.enough === 'send' || t.wait === 'stuck' || (t.due !== null && t.due <= 0);
  // Without steps of its own the last bit is about something that goes out to somebody.
  if (out && t.est > MENTOR.quick && (i.openSteps ? i.openSteps <= 3 : i.work || i.enough === 'send')) return 'last';
  return !out && (i.enough === 'rough' || i.enough === 'part') ? 'part' : 'all';
}

// The Sunday talk and the page "Why things slip": counting only (docs/FEATURE-WHY-THINGS-SLIP.md § 2, 4,
// 5). A week goes from the talk to the next talk, Sunday 18:30, so that he hears about what he sees.
import { addDays, dayKey, dayStart } from './day';
import { SLIP_REASONS, type SlipReason } from './slips';
import type { SpecialKind } from './notify';
import { kindOf, USUAL_LENGTH } from './planKinds';
import { planSpan, spellOut, type TimedPlan } from './planTime';
import { hmToMin } from './route';
import { titleOf, toJudge, weeksOn, type TryRow } from './tries';
import { forBoth, whoOfPlan, whoOfSpecial, type Who } from './who';
import { count } from './words';

const MIN = 60_000;
export const TALK = {
  /** When it comes, how long after something for both, and when it is too late for it. */
  at: 18 * 60 + 30,
  after: 60,
  latest: 21 * 60 + 30,
  least: 3,
  /** The page: so many weeks, and how many it needs before it says anything. */
  weeks: 12,
  enough: 3,
  /** "Fewer": at least a quarter under the four before. */
  quarter: 0.25,
  stones: 4,
} as const;
/** The day of the talk, 0 is Sunday; null: never. The weeks still go from Sunday to Sunday then. */
export type TalkDay = number | null;

export interface SlipLike {
  id: string;
  task_id: string;
  day: string;
  reason: SlipReason | null;
  nth: number;
  title: string;
  list: string;
  est_min: number | null;
  had_steps: boolean;
  plan_time: string | null;
  created_at: string;
  deleted_at?: string | null;
}

/** When it slipped: as it was written down, but no later than the night of its own day. */
export const slipAt = (s: Pick<SlipLike, 'day' | 'created_at'>): number => Math.min(Date.parse(s.created_at), dayStart(addDays(s.day, 1), 0).getTime() + 4 * 60 * MIN);

const weekdayOf = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();
const momentOf = (day: string) => dayStart(day, 0).getTime() + TALK.at * MIN;
/** The day whose talk ends the week of this moment. What happens at 18:30 is the next week's. */
export function weekOf(ts: number, talk: TalkDay): string {
  const day = dayKey(ts, 0);
  const off = ((talk ?? 0) - weekdayOf(day) + 7) % 7;
  const end = addDays(day, off);
  return ts >= momentOf(end) ? addDays(end, 7) : end;
}
const alive = <T extends { deleted_at?: string | null }>(s: readonly T[]) => s.filter((x) => !x.deleted_at);
/** What slipped in the week that ends on `end`, tasks he deleted since included. */
export const inWeek = <T extends SlipLike>(slips: readonly T[], end: string): T[] => {
  const to = momentOf(end);
  const from = momentOf(addDays(end, -7));
  return alive(slips).filter((s) => slipAt(s) >= from && slipAt(s) < to);
};
export const countOf = (slips: readonly SlipLike[], reason: string, end: string): number => inWeek(slips, end).filter((s) => s.reason === reason).length;

export interface Stone {
  code: SlipReason;
  words: string;
  n: number;
}
/** How often each reason was given, the most common first. Equal ones stay in their order. */
export const stonesOf = (slips: readonly Pick<SlipLike, 'reason' | 'deleted_at'>[]): Stone[] =>
  SLIP_REASONS.map(({ code, words }) => ({ code, words, n: alive(slips).filter((s) => s.reason === code).length }))
    .filter((s) => s.n > 0)
    .sort((a, b) => b.n - a.n);
/** Two or more are the biggest: he picks. */
export const equalTop = (stones: readonly Stone[]): number => stones.filter((s) => s.n === stones[0]?.n).length;

export interface Slipped {
  task_id: string;
  title: string;
  /** How often it has moved in all. */
  moved: number;
  /** How often it slipped for this reason in this week. */
  n: number;
  last: SlipLike;
}
/** What lies behind a stone: one line for each task, what has moved most first. */
export function behind(slips: readonly SlipLike[]): Slipped[] {
  const by = new Map<string, SlipLike[]>();
  for (const s of alive(slips)) by.set(s.task_id, [...(by.get(s.task_id) ?? []), s]);
  return [...by.values()]
    .map((all) => {
      const last = all.reduce((a, b) => (slipAt(b) >= slipAt(a) ? b : a));
      return { task_id: last.task_id, title: last.title, moved: Math.max(...all.map((s) => s.nth)), n: all.length, last };
    })
    .sort((a, b) => b.moved - a.moved || (b.last.est_min ?? 0) - (a.last.est_min ?? 0) || a.title.localeCompare(b.title));
}
export const movedWords = (n: number): string => (n <= 1 ? 'moved once' : n === 2 ? 'moved twice' : `moved ${n} times`);

export const TRAITS = [
  { code: 'no_step', words: 'No first step' },
  { code: 'over_two', words: 'Over two hours' },
  // The app can't see this one: it only comes to fill up.
  { code: 'waiting', words: 'Waiting for someone' },
  { code: 'evening', words: 'After five in the evening' },
  { code: 'work', words: 'Work' },
  { code: 'not_mine', words: 'Not something I chose' },
] as const;
export type Trait = (typeof TRAITS)[number]['code'];
const isTrue: Partial<Record<Trait, (s: SlipLike) => boolean>> = {
  no_step: (s) => !s.had_steps,
  over_two: (s) => (s.est_min ?? 0) >= 120,
  evening: (s) => !!s.plan_time && (s.plan_time >= '17:00' || s.plan_time < '04:00'),
  work: (s) => s.list === 'work',
};
/** Three things they may have in common: what is true for at least half of them, then the list. */
export function inCommon(of: readonly Slipped[]): Trait[] {
  const n = (t: Trait) => of.filter((x) => isTrue[t]?.(x.last)).length;
  const seen = of.length ? TRAITS.map((t) => t.code).filter((t) => n(t) * 2 >= of.length) : [];
  const true_ = seen.filter((t) => isTrue[t]).sort((a, b) => n(b) - n(a));
  return [...new Set([...true_, ...TRAITS.map((t) => t.code)])].slice(0, 3);
}
export const traitWords = (code: string): string => TRAITS.find((t) => t.code === code)?.words ?? code;

/* ---- When the talk comes ---- */
interface PlanForTwo extends TimedPlan {
  who?: Who | null;
  quiet?: true;
  with_name?: string | null;
}
interface DayForTwo {
  kind: SpecialKind;
  date: string | null;
  time: string | null;
  who?: Who | null;
  quiet?: true;
  with_name?: string | null;
  started_at?: string | null;
  deleted_at?: string | null;
}
const EVENING = 18 * 60;
/** What is on for the two of them on a day. A date day is the whole of it; without a time it is the evening. */
export function forTwo(day: string, plans: readonly PlanForTwo[], days: readonly DayForTwo[], partner: string): { from: number; to: number }[] {
  const zero = dayStart(day, 0).getTime();
  const evening = (min: number) => ({ from: zero + EVENING * MIN, to: zero + (EVENING + min) * MIN });
  const out = [];
  for (const p of spellOut(plans, day, day)) {
    if (p.deleted_at || !forBoth(whoOfPlan(p, partner), p)) continue;
    const s = planSpan(p);
    const usual = USUAL_LENGTH[kindOf(p)];
    if (s.first > day || s.last < day) continue;
    out.push(p.time || usual === null ? { from: s.leave, to: s.to } : evening(usual));
  }
  for (const d of days) {
    if (d.deleted_at || d.date !== day || (d.kind !== 'date_day' && d.kind !== 'movie_night') || !forBoth(whoOfSpecial(d, partner), d)) continue;
    if (d.kind === 'date_day') out.push({ from: zero, to: zero + 24 * 60 * MIN });
    else {
      const from = d.started_at ? Date.parse(d.started_at) : d.time ? zero + hmToMin(d.time) * MIN : null;
      out.push(from === null ? evening(USUAL_LENGTH.movie!) : { from, to: from + USUAL_LENGTH.movie! * MIN });
    }
  }
  return out;
}
export interface TalkInput {
  day: string;
  talk: TalkDay;
  slips: readonly SlipLike[];
  tries: readonly TryRow[];
  /** What is on for the two of them, a date day as the whole day. */
  both: readonly { from: number; to: number }[];
  /** "Not today", or he had it already. */
  over: boolean;
}
export interface Talk {
  at: number;
  /** How many slipped in the week before. */
  n: number;
  /** An idea whose week is over. */
  judge: TryRow | null;
}
/** The next day there may be a talk, today included. */
export function nextTalkDay(day: string, talk: TalkDay): string | null {
  return talk === null ? null : addDays(day, (talk - weekdayOf(day) + 7) % 7);
}
/** The talk of this day, or null: another day, too little to talk about, or he said no. */
export function talkOf(i: TalkInput): Talk | null {
  if (i.talk === null || i.over || weekdayOf(i.day) !== i.talk) return null;
  const n = inWeek(i.slips, i.day).length;
  const judge = toJudge(i.tries, i.day);
  if (n < TALK.least && !judge) return null;
  const last = dayStart(i.day, 0).getTime() + TALK.latest * MIN;
  let at = momentOf(i.day);
  for (let k = 0; k <= i.both.length; k++) {
    // Two of them in a row: after the last one.
    const on = i.both.find((s) => s.from <= at && at < s.to + TALK.after * MIN && s.to > momentOf(i.day));
    if (!on) break;
    at = on.to + TALK.after * MIN;
  }
  return at > last ? null : { at, n, judge };
}

/* ---- The page ---- */
export interface WeekBar {
  /** The day of the talk it ends with. */
  end: string;
  /** With a reason, by reason; and those without. */
  by: Partial<Record<SlipReason, number>>;
  n: number;
  without: number;
  slips: SlipLike[];
}
/** The last twelve weeks, the one that is still going on last. */
export function weekBars(slips: readonly SlipLike[], now: number, talk: TalkDay, n: number = TALK.weeks): WeekBar[] {
  const end = weekOf(now, talk);
  return Array.from({ length: n }, (_, i) => {
    const day = addDays(end, (i - n + 1) * 7);
    const of = inWeek(slips, day);
    const stones = stonesOf(of);
    const with_ = stones.reduce((s, x) => s + x.n, 0);
    return { end: day, by: Object.fromEntries(stones.map((s) => [s.code, s.n])), n: with_, without: of.length - with_, slips: of };
  });
}
export type Trend = 'soon' | 'first' | 'fewer' | 'same' | 'more';
/**
 * Fewer or more, honestly: only whole weeks, the last four against the four before. "Fewer" only when
 * that is so with the ones without a reason too: tapping less is not slipping less.
 */
export function trendOf(bars: readonly WeekBar[]): Trend {
  const since = bars.findIndex((b) => b.n > 0);
  const whole = since < 0 ? [] : bars.slice(since, -1);
  if (whole.length < TALK.enough) return 'soon';
  const last = whole.slice(-4);
  const before = whole.slice(-8, -4);
  if (!before.length) return 'first';
  const avg = (of: readonly WeekBar[], f: (b: WeekBar) => number) => of.reduce((s, b) => s + f(b), 0) / of.length;
  const down = (f: (b: WeekBar) => number) => avg(last, f) <= avg(before, f) * (1 - TALK.quarter);
  const up = (f: (b: WeekBar) => number) => avg(last, f) >= avg(before, f) * (1 + TALK.quarter) && avg(last, f) > avg(before, f);
  const all = (b: WeekBar) => b.n + b.without;
  if (down((b) => b.n) && down(all) && avg(before, all) > 0) return 'fewer';
  return up((b) => b.n) && up(all) ? 'more' : 'same';
}
export const TREND_WORDS: Record<Trend, string> = {
  soon: 'More to see after three weeks',
  first: 'What got in the way so far',
  fewer: 'Fewer things slip now',
  same: 'About the same',
  more: 'More slipped lately. Want to look at it on {day}?',
};
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const talkDayName = (talk: TalkDay): string => DAYS[talk ?? 0];

/** Between which two bars something was changed: only what is still on, or was kept for a while. */
export function changeLines(bars: readonly WeekBar[], tries: readonly TryRow[]): { at: number; id: string }[] {
  return tries
    .filter((t) => !t.deleted_at && (t.verdict === 'keep' || t.verdict === 'ended' || t.verdict === null))
    .map((t) => ({ id: t.id, at: bars.findIndex((b) => b.end === t.started_on || (t.started_on < b.end && addDays(b.end, -7) < t.started_on)) + (bars.some((b) => b.end === t.started_on) ? 1 : 0) }))
    .filter((l) => l.at > 0 && l.at < bars.length);
}
const SHORT = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export const dayMonth = (day: string): string => SHORT.format(new Date(`${day}T12:00:00Z`));
const weeks = (n: number) => (n === 1 ? 'a week' : count(n, 'week', 'weeks', true).toLowerCase());
/** What came of it: "Helped. On since the dashed line" */
export function tryWords(t: TryRow, lines: readonly { id: string }[], today: string): string {
  const since = lines.length === 1 && lines[0].id === t.id ? 'the dashed line' : dayMonth(t.started_on);
  if (t.verdict === null) return t.ends_on > today ? `Until ${DAYS[weekdayOf(t.ends_on)]}` : `On since ${since}`;
  if (t.verdict === 'keep') return `Helped. On since ${since}`;
  const on = weeks(weeksOn(t));
  if (t.verdict === 'ended') return `Helped. Stopped after ${on}`;
  return t.verdict === 'else' ? `Helped a bit. Stopped after ${on}` : `Didn’t help. Stopped after ${on}`;
}

/** What he said about the biggest stone of a week, kept with that day. */
export interface Said {
  /** "Not today", or he went through it. */
  over?: boolean;
  reason?: SlipReason;
  /** A trait's code, or his own line. */
  common?: string;
}
export function readSaid(value: string | null | undefined): Said {
  try {
    const x = JSON.parse(value || '{}') as Said;
    return x && typeof x === 'object' ? x : {};
  } catch {
    return {};
  }
}

/** The last twelve weeks in plain sentences, to take into a conversation. */
export function asText(i: { bars: readonly WeekBar[]; tries: readonly TryRow[]; said: readonly Said[]; today: string; titles: boolean }): string {
  const { bars } = i;
  const all = bars.flatMap((b) => b.slips);
  const n = bars.reduce((s, b) => s + b.n, 0);
  const without = bars.reduce((s, b) => s + b.without, 0);
  const out = [`Why things slip, ${dayMonth(addDays(bars[0].end, -7))} to ${dayMonth(i.today)}.`, '', `${count(n, 'thing')} slipped${without ? `, and ${without} without a reason` : ''}.`];
  const stones = stonesOf(all);
  if (stones.length) out.push(...stones.map((s) => `${s.words}: ${s.n}`));
  out.push('', 'Week by week, the oldest first:', bars.map((b) => b.n).join(', '));
  const common = new Map<string, number>();
  for (const s of i.said) if (s.common) common.set(s.common, (common.get(s.common) ?? 0) + 1);
  if (common.size) out.push('', 'What the big ones had in common:', ...[...common].sort((a, b) => b[1] - a[1]).map(([c, k]) => `${traitWords(c)}${k > 1 ? ` (${k} times)` : ''}`));
  const tries = i.tries.filter((t) => !t.deleted_at).sort((a, b) => a.started_on.localeCompare(b.started_on));
  if (tries.length)
    out.push(
      '',
      'What I tried:',
      ...tries.map((t) => {
        const words = tryWords(t, [], i.today).replace(/^Didn’t/, 'It didn’t');
        const nums = t.before !== null && t.after !== null ? ` It slipped ${times(t.before)} in the week before, ${times(t.after)} after.` : '';
        return `${titleOf(t)}, for “${SLIP_REASONS.find((r) => r.code === t.reason)?.words ?? t.reason}”. ${words}.${nums}`;
      }),
    );
  if (i.titles) {
    const top = behind(all).slice(0, 15);
    if (top.length) out.push('', 'What slipped most:', ...top.map((x) => `${x.title}, ${movedWords(x.moved)}`));
  }
  return out.join('\n');
}
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

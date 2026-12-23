// When a plan shows up: the line a week before, packing the day before, the day itself, while it is
// on, and in between leaving and the way back. Used by Today, the scenes, reminders and the widgets.
import type { PlanScene } from '../scenes/plans';
import { addDays, dayKey, dayStart, daysBetween, type DayRule } from './day';
import { kindOf, MORE_DAYS, NO_NUDGES, placeOf, REST_WAITS, sceneOf, USUAL_LENGTH, withPartner, type GoingBy, type PlanKind } from './planKinds';
import type { PlanLike } from './plans';

export interface TimedPlan extends PlanLike {
  kind?: PlanKind | null;
  going_by?: GoingBy | null;
  end_time?: string | null;
  leave_at?: string | null;
  with_name?: string | null;
  repeat_weekly?: boolean | null;
  left_at?: string | null;
  /** From the phone's calendar: it has a scene, but the day stays as it is. */
  event?: boolean;
}

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const at = (date: string, hm: string) => Date.parse(`${date}T${hm}:00+05:30`);
/** A line about a plan comes this many days before. */
export const LINE_DAYS = 7;
/** A night train or a wedding does not end at midnight: it lasts at least this long. */
const LATE_MIN = 6 * 60;
/** The reminder comes this long before "leave home at". */
export const LEAVE_BEFORE = 30;

export interface PlanSpan {
  /** When it starts (ms). Without a time: when its day starts. */
  from: number;
  /** When he leaves home for it; the same as `from` when not said. */
  leave: number;
  to: number;
  /** App days, first and last. */
  first: string;
  last: string;
  timed: boolean;
}

export function planSpan(p: TimedPlan, rule?: DayRule): PlanSpan {
  const kind = kindOf(p);
  const from = p.time ? at(p.start_date, p.time) : dayStart(p.start_date, rule).getTime();
  const first = dayKey(from, rule);
  const more = manyDays(p);
  const endDate = more ? p.end_date! : p.start_date;
  let to: number;
  if (p.end_time) {
    to = at(endDate, p.end_time);
    // 22:00 to 01:00 ends the next day.
    while (to <= from) to += DAY;
  } else if (more || !p.time || USUAL_LENGTH[kind] === null) {
    to = dayStart(addDays(more ? endDate : first, 1), rule).getTime();
    if (!more && p.time) to = Math.max(to, from + LATE_MIN * MIN);
  }
  else to = from + USUAL_LENGTH[kind]! * MIN;
  let leave = from;
  if (p.leave_at) {
    leave = at(p.start_date, p.leave_at);
    // Leave at 23:30 for a flight at 01:15.
    if (leave > from) leave = p.time ? leave - DAY : from;
  }
  if (p.left_at) {
    const left = Date.parse(p.left_at);
    if (left < leave && left > from - DAY) leave = left;
  }
  return { from, leave, to, first, last: dayKey(to - 1, rule), timed: !!p.time };
}

/** Has a last day of its own (a film past midnight has not). */
export const manyDays = (p: TimedPlan): boolean => !!p.end_date && p.end_date > p.start_date;

/** A weekly plan as the plans of single days between two dates (both included); any other as it is. */
export function occurrencesOf<T extends TimedPlan>(p: T, from: string, to: string): T[] {
  if (p.deleted_at) return [];
  if (!p.repeat_weekly) return [p];
  const out: T[] = [];
  const skip = Math.max(0, Math.ceil(daysBetween(p.start_date, from) / 7));
  for (let d = addDays(p.start_date, skip * 7); d <= to; d = addDays(d, 7)) out.push(d === p.start_date ? p : { ...p, start_date: d, end_date: null });
  return out;
}
/** Every plan with weekly ones spelled out, from the day before `from` (a late night) to `to`. */
export const spellOut = <T extends TimedPlan>(plans: readonly T[], from: string, to: string): T[] => plans.flatMap((p) => occurrencesOf(p, addDays(from, -1), to));

/**
 * 'now': from leaving home until the end, past midnight too (a trip: until the day it starts is over,
 * a late one a few hours longer). 'today': its
 * day, before it starts, or a day of a longer plan. 'eve': the day before. 'away': between the day
 * a trip starts and the way back.
 */
export type PlanPhase = 'now' | 'today' | 'eve' | 'away';

export function planPhase(p: TimedPlan, now: Date | number, rule?: DayRule): PlanPhase | null {
  const t = typeof now === 'number' ? now : now.getTime();
  const s = planSpan(p, rule);
  if (t >= s.to) return null;
  const day = dayKey(t, rule);
  if (t >= s.leave) {
    if (day <= s.first) return s.timed ? 'now' : 'today';
    if (kindOf(p) === 'trip') return s.timed && t < s.from + LATE_MIN * MIN ? 'now' : 'away';
    return manyDays(p) ? 'today' : 'now';
  }
  return day === s.first ? 'today' : day === addDays(s.first, -1) ? 'eve' : null;
}

export interface PlanMoment<T> {
  plan: T;
  phase: PlanPhase;
  /** What is drawn; null: Ro walks. */
  scene: PlanScene | null;
  pair: boolean;
}
const RANK: Record<PlanPhase, number> = { now: 0, today: 1, eve: 2, away: 3 };

/**
 * The plan that has the scene at a moment. The day before belongs to trips (packing); with
 * `anyEve` also to the others, as the widgets show them. A calendar event only has its own time.
 */
export function planMoment<T extends TimedPlan>(plans: readonly T[], now: Date | number, rule?: DayRule, anyEve = false): PlanMoment<T> | null {
  const day = dayKey(now, rule);
  let best: { m: PlanMoment<T>; from: number } | null = null;
  for (const p of spellOut(plans, day, addDays(day, 1))) {
    const phase = planPhase(p, now, rule);
    if (!phase) continue;
    const trip = kindOf(p) === 'trip';
    if (phase === 'eve' && (p.event || p.repeat_weekly || !(trip || anyEve))) continue;
    if (p.event && (phase !== 'now' || !sceneOf(p))) continue;
    // "Other" is only a line on the route until it is on.
    if (phase === 'today' && !trip && !sceneOf(p)) continue;
    const scene = phase === 'away' ? null : phase === 'eve' && trip ? 'packing' : sceneOf(p);
    const m = { plan: p, phase, scene, pair: withPartner(p) };
    const { from } = planSpan(p, rule);
    // What started last is what is on; of what is still to come, the first.
    const better = !best || RANK[phase] < RANK[best.m.phase] || (phase === best.m.phase && (phase === 'now' ? from > best.from : from < best.from));
    if (better) best = { m, from };
  }
  return best?.m ?? null;
}

/** Is this day given to a plan (a trip, a wedding, comic con)? That plan, or null. */
export function dayOff<T extends TimedPlan>(plans: readonly T[], now: Date | number, rule?: DayRule): T | null {
  const t = typeof now === 'number' ? now : now.getTime();
  const day = dayKey(t, rule);
  return (
    spellOut(plans, day, day).find((p) => {
      if (p.event || !REST_WAITS.includes(kindOf(p))) return false;
      const s = planSpan(p, rule);
      return s.first <= day && s.to > t;
    }) ?? null
  );
}

/** Plans on an app day, by when they start. */
export function plansOfDay<T extends TimedPlan>(plans: readonly T[], day: string, rule?: DayRule): T[] {
  return spellOut(plans, day, addDays(day, 1))
    .map((p) => ({ p, s: planSpan(p, rule) }))
    .filter(({ p, s }) => s.first === day || (manyDays(p) && s.first < day && s.last >= day))
    .sort((a, b) => a.s.from - b.s.from || a.p.title.localeCompare(b.p.title))
    .map((x) => x.p);
}

/** What is still to come or on, by when it starts. A weekly one once, at its next time. */
export function comingPlans<T extends TimedPlan>(plans: readonly T[], now: Date | number, rule?: DayRule): T[] {
  const t = typeof now === 'number' ? now : now.getTime();
  const day = dayKey(t, rule);
  return plans
    .flatMap((p) => (p.repeat_weekly ? occurrencesOf(p, addDays(day, -1), addDays(p.start_date > day ? p.start_date : day, 7)).filter((o) => planSpan(o, rule).to > t).slice(0, 1) : p.deleted_at || planSpan(p, rule).to <= t ? [] : [p]))
    .map((p) => ({ p, from: planSpan(p, rule).from }))
    .sort((a, b) => a.from - b.from || a.p.title.localeCompare(b.p.title))
    .map((x) => x.p);
}

/** The next plan for the quiet line, 1 to 7 days ahead. */
export function nextLine<T extends TimedPlan>(plans: readonly T[], now: Date | number, rule?: DayRule): { plan: T; inDays: number } | null {
  const day = dayKey(now, rule);
  for (const plan of comingPlans(plans, now, rule)) {
    const inDays = daysBetween(day, planSpan(plan, rule).first);
    if (inDays > 0) return inDays <= LINE_DAYS && !plan.repeat_weekly ? { plan, inDays } : null;
  }
  return null;
}
/** "Goa" for a trip, else its title. */
export const shortName = (p: TimedPlan): string => (kindOf(p) === 'trip' ? placeOf(p) : p.title.trim());

/** No nudges inside these (ms). */
export function noNudgeSpans(plans: readonly TimedPlan[], now: number, rule?: DayRule): { from: number; to: number }[] {
  const day = dayKey(now, rule);
  return spellOut(plans, day, addDays(day, 2))
    .filter((p) => NO_NUDGES.includes(kindOf(p)))
    .map((p) => planSpan(p, rule))
    .filter((s) => s.to > now)
    .map((s) => ({ from: s.leave, to: s.to }));
}

/** When to say "leave home at 11:30": 30 minutes before, for the days ahead. */
export function leaveTimes<T extends TimedPlan>(plans: readonly T[], now: number, days: number, rule?: DayRule): { plan: T; at: number; leave: number }[] {
  const day = dayKey(now, rule);
  return spellOut(plans, day, addDays(day, days))
    .filter((p) => p.leave_at && !p.event)
    .map((p) => ({ plan: p, s: planSpan({ ...p, left_at: null }, rule) }))
    // Already on the way: nothing to say.
    .filter(({ plan, s }) => !(plan.left_at && Date.parse(plan.left_at) > s.leave - DAY / 2))
    .map(({ plan, s }) => ({ plan, at: s.leave - LEAVE_BEFORE * MIN, leave: s.leave }))
    .filter((x) => x.at > now && dayKey(x.at, rule) <= addDays(day, days))
    .sort((a, b) => a.at - b.at);
}

/** Can this kind have a last day? */
export const canLast = (kind: PlanKind): boolean => MORE_DAYS.includes(kind);

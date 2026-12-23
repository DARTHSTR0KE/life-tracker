// What Ro is doing right now: one pure function, used by every screen, the widgets, the panel and
// the notifications (docs/DESIGN.md "Ro and Ar"). The first match wins.
import { dayKey, type DayRule } from './day';
import { asleepAt, eveningOf, usualActivity, type MyDay } from './myDay';
import type { SpecialKind } from './notify';
import { isQuietHours } from './panel';
import { planMoment, type PlanMoment, type TimedPlan } from './planTime';

export type Activity = 'date' | 'movie' | 'movie_apart' | 'sleep' | 'work' | 'game' | 'read' | 'ready' | 'plan' | 'walk';

/** A movie night left running counts as over after this long. */
export const MOVIE_MAX_MIN = 6 * 60;
/** Pages logged this recently: he is still reading. */
export const READING_MIN = 30;

export interface LiveDay {
  id: string;
  kind: SpecialKind;
  date: string | null;
  started_at: string | null;
  apart?: boolean;
  deleted_at?: string | null;
}

/** The date day or movie night happening now (started and not ended), a date day first. A date day lasts until he sleeps. */
export function liveDay<T extends LiveDay>(days: readonly T[], now: Date | number, rolloverMin?: DayRule, myDay: MyDay | null = null): T | null {
  const t = typeof now === 'number' ? now : now.getTime();
  const started = days.filter((d) => !d.deleted_at && d.started_at && Date.parse(d.started_at) <= t);
  const tonight = eveningOf(t, rolloverMin ?? 0, myDay);
  return (
    started.find((d) => d.kind === 'date_day' && dayKey(d.started_at!, rolloverMin) >= tonight) ??
    started.find((d) => d.kind === 'movie_night' && t - Date.parse(d.started_at!) < MOVIE_MAX_MIN * 60_000) ??
    null
  );
}

export interface SceneInput {
  now: Date | number;
  rolloverMin?: DayRule;
  specialDays: readonly LiveDay[];
  /** The evening "Goodnight" was said for, if any (rules/myDay.ts eveningOf). */
  goodnightDay: string | null;
  quiet: { start: string; end: string };
  /** His hours, once he has said them: when he sleeps and what he does when nothing else is on. */
  myDay?: MyDay | null;
  focusRunning: boolean;
  gameRunning: boolean;
  /** When pages were last logged. */
  lastPagesAt: string | null;
  plans?: readonly TimedPlan[];
  /** The widgets also show a film or a dinner the day before. */
  anyEve?: boolean;
}

export interface NowScene {
  activity: Activity;
  /** Nothing else is on: this is what he usually does now. */
  usual: boolean;
  /** The plan that has the day, with what is drawn for it ('plan'), or why he walks ("In Goa until Monday"). */
  plan: PlanMoment<TimedPlan> | null;
}
export const activityNow = (i: SceneInput): Activity => nowScene(i).activity;

/**
 * In this order: a date day or film going on, a plan going on, sleep, what he is doing in the app,
 * a date day or plan later today (or packing for tomorrow), then his usual day.
 */
export function nowScene(i: SceneInput): NowScene {
  const plan = i.plans?.length ? planMoment(i.plans, i.now, i.rolloverMin, i.anyEve) : null;
  const doing = activityWith(i, plan);
  return { activity: doing ?? (i.myDay ? usualActivity(i.now, i.myDay) : 'walk'), usual: !doing, plan };
}

/** These are only in the street, at an hour when he is at work or at home. */
const STREET_SECRETS = ['painted_egg', 'jet_ski_dog', 'ledge_pizza', 'dressed_up', 'upside_down', 'getaway_car'];
/** Free time at home: while a street secret is out that was never found, he is outside, so it can be found. */
export const outForSecret = ({ activity, usual }: NowScene, out: ReadonlySet<string>, found: ReadonlySet<string>): boolean =>
  usual && (activity === 'game' || activity === 'read') && STREET_SECRETS.some((c) => out.has(c) && !found.has(c));

function activityWith(i: SceneInput, plan: PlanMoment<TimedPlan> | null): Activity | null {
  const t = typeof i.now === 'number' ? i.now : i.now.getTime();
  const today = dayKey(t, i.rolloverMin);
  const live = liveDay(i.specialDays, t, i.rolloverMin, i.myDay ?? null);
  if (live?.kind === 'date_day') return 'date';
  if (live) return live.apart ? 'movie_apart' : 'movie';
  if (plan?.phase === 'now') return plan.scene ? 'plan' : 'walk';
  if (i.goodnightDay === eveningOf(t, i.rolloverMin ?? 0, i.myDay ?? null) || (i.myDay ? asleepAt(t, i.myDay) : isQuietHours(t, i.quiet))) return 'sleep';
  if (i.focusRunning) return 'work';
  if (i.gameRunning) return 'game';
  if (i.lastPagesAt) {
    const ago = t - Date.parse(i.lastPagesAt);
    if (ago >= 0 && ago < READING_MIN * 60_000) return 'read';
  }
  if (i.specialDays.some((d) => !d.deleted_at && d.kind === 'date_day' && d.date === today)) return 'ready';
  if (plan) return plan.scene ? 'plan' : 'walk';
  return null;
}

/** Is it dark outside in the scene (Vice Nights and First Light)? */
export const isNightOutside = (clockMin: number): boolean => clockMin >= 19 * 60 || clockMin < 6 * 60;

// What Ro is doing right now: one pure function, used by every screen, the widgets, the panel and
// the notifications (docs/DESIGN.md "Ro and Ar"). The first match wins.
import { addDays, dayKey, istClock, type DayRule } from './day';
import { asleepAt, dayPart, eveningOf, mins, MY_DAY, until, usualActivity, type MyDay } from './myDay';
import type { SpecialKind } from './notify';
import { isQuietHours } from './panel';
import { kindOf, USUAL_LENGTH, wayOf } from './planKinds';
import { manyDays, planMoment, planPhase, planSpan, spellOut, type PlanMoment, type TimedPlan } from './planTime';
import type { Light } from './sun';
import { whoOfPlan, whoOfSpecial, type Who } from './who';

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

/* ------------------------------------------------------------------------------------------------
 * Which picture (docs/FEATURE-NEW-LOOK.md § 3). The names are the files in art/phone and art/laptop.
 * ---------------------------------------------------------------------------------------------- */

const ONCE = ['date', 'movie', 'apart', 'movie_1', 'wedding_1', 'wedding_2', 'wedding_3', 'eat', 'dinner', 'friends', 'gym', 'walk', 'sleep', 'call', 'work', 'mentor', 'chai', 'game', 'read', 'pushups', 'pack', 'plan', 'rest', 'coffee', 'steps', 'home'] as const;
const TWICE = ['cinema', 'show', 'comic', 'flight', 'train', 'bus', 'car', 'ferry', 'bike'] as const;
export type Picture = (typeof ONCE)[number] | Exclude<(typeof TWICE)[number], 'cinema'> | 'cinema_1' | `${(typeof TWICE)[number]}_2`;
export const PICTURES: readonly Picture[] = [...ONCE, ...TWICE.flatMap((t) => [t === 'cinema' ? 'cinema_1' : t, `${t}_2`] as Picture[])];
/** These exist only by night. */
export const NIGHT_ONLY: readonly Picture[] = ['cinema_1', 'cinema_2', 'show', 'show_2'];

const WAY_PICTURE = { flight: 'flight', train: 'train', bus: 'bus', car: 'car', ferry: 'ferry', two_wheeler: 'bike' } as const;

/** The picture of a plan while it is on; null: it has none of its own. */
export function planPicture(p: TimedPlan & { who?: Who | null }, partner: string): Picture | null {
  const who = whoOfPlan(p, partner);
  const both = who === 'both';
  switch (kindOf(p)) {
    case 'movie':
      return both ? 'cinema_2' : 'cinema_1';
    case 'show':
      return both ? 'show_2' : 'show';
    case 'comic_con':
      return both ? 'comic_2' : 'comic';
    case 'wedding':
      return ({ me: 'wedding_1', both: 'wedding_2', friends: 'wedding_3' } as const)[who];
    case 'dinner':
      return ({ me: 'eat', both: 'dinner', friends: 'friends' } as const)[who];
    case 'friends':
      return both ? 'dinner' : 'friends';
    case 'gym':
      return 'gym';
    case 'trip': {
      const way = wayOf(p);
      return way ? (both ? `${WAY_PICTURE[way]}_2` : WAY_PICTURE[way]) : outPicture(who);
    }
    case 'day_out':
      return outPicture(who);
    default:
      return null;
  }
}
const outPicture = (who: Who): Picture => ({ me: 'walk', both: 'date', friends: 'friends' } as const)[who];

const CALL_WORDS = /\b(call|calls|meeting|meet|stand-?up|sync|zoom|teams|1:1|one-on-one|interview|review|check-?in|catch-?up|huddle)\b/i;
/** A calendar event he talks in. */
export const isCall = (title: string): boolean => CALL_WORDS.test(title);
/** "Call Naveed": the clock of a task that is a call. */
export const isCallTask = (title: string): boolean => /^calls?\b/i.test(title.trim());

export interface PictureInput extends Omit<SceneInput, 'focusRunning' | 'specialDays' | 'plans' | 'anyEve'> {
  specialDays: readonly (LiveDay & { who?: Who | null; with_name?: string | null })[];
  plans?: readonly (TimedPlan & { who?: Who | null; bag?: readonly { done: boolean }[] | null })[];
  partner: string;
  /** The task whose clock runs. */
  focusOn: string | null;
  /** The mentor is planning with him, or asks something. */
  mentor?: 'morning' | 'asks' | null;
  /** Push-ups or the plank are open. */
  exercising?: boolean;
  /** A work day and nothing is chosen yet. */
  unplanned?: boolean;
  /** 'HH:MM', or null: none. */
  lunch?: string | null;
  /** There was something to do today, and all of it is done. */
  allDone?: boolean;
  stepsMissing?: boolean;
  /** What he did last at home. */
  lastFun?: 'game' | 'read' | null;
}
/** "Lunch", "Lunch with Vicky", "Team lunch": then his usual lunch is not on the day a second time. */
export const isLunch = (title: string): boolean => /^(team |office |family |birthday )?lunch\b/i.test(title.trim());
export const LUNCH_MIN = 45;
/** Packing begins at this hour on the day before. */
const PACK_FROM = 18;
/** The last hours before sleep. */
const LATE_MINS = 120;

/** The picture for this moment: phone, laptop, pop-up, widgets and watch all ask here. */
export function pictureNow(i: PictureInput): Picture {
  const t = typeof i.now === 'number' ? i.now : i.now.getTime();
  const my = i.myDay ?? null;
  const live = liveDay(i.specialDays, t, i.rolloverMin, my);
  if (live?.kind === 'date_day') return 'date';
  if (live) return whoOfSpecial(live, i.partner) === 'both' ? (live.apart ? 'apart' : 'movie') : 'movie_1';

  const day = dayKey(t, i.rolloverMin);
  const near = spellOut(i.plans ?? [], day, addDays(day, 1)).map((plan) => ({ plan, phase: planPhase(plan, t, i.rolloverMin), span: planSpan(plan, i.rolloverMin) }));
  // What started last is what is on. Without a time, only what takes the whole day.
  const on = near
    .filter(({ plan, phase, span }) => phase === 'now' || phase === 'away' || (phase === 'today' && t >= span.leave && (manyDays(plan) || (!plan.event && USUAL_LENGTH[kindOf(plan)] === null))))
    .sort((a, b) => Number(b.phase === 'now') - Number(a.phase === 'now') || b.span.from - a.span.from);
  for (const { plan, phase } of on) {
    const p = phase === 'away' ? outPicture(whoOfPlan(plan, i.partner)) : planPicture(plan, i.partner);
    if (p && (phase === 'now' || !(my && asleepAt(t, my)))) return p;
  }

  if (i.goodnightDay === eveningOf(t, i.rolloverMin ?? 0, my) || (my ? asleepAt(t, my) : isQuietHours(t, i.quiet))) return 'sleep';
  if (i.focusOn !== null) return isCallTask(i.focusOn) ? 'call' : 'work';
  if (i.mentor) return i.mentor === 'morning' ? 'mentor' : 'chai';
  if (i.gameRunning) return 'game';
  if (i.lastPagesAt) {
    const ago = t - Date.parse(i.lastPagesAt);
    if (ago >= 0 && ago < READING_MIN * 60_000) return 'read';
  }
  if (i.exercising) return 'pushups';
  if (near.some(({ plan, phase }) => plan.event && phase === 'now' && isCall(plan.title))) return 'call';
  const clock = istClock(t);
  if (clock.hour >= PACK_FROM && near.some(({ plan, phase }) => phase === 'eve' && !plan.event && kindOf(plan) === 'trip' && !(plan.bag?.length && plan.bag.every((b) => b.done)))) return 'pack';
  if (i.unplanned) return 'plan';
  const m = clock.hour * 60 + clock.minute;
  if (i.lunch && until(mins(i.lunch), m) < LUNCH_MIN) return 'eat';
  if (i.allDone) return 'rest';
  const hours = my ?? MY_DAY;
  const part = dayPart(t, hours);
  if (part === 'weekend') return m >= mins(hours.wake) && m < 720 ? 'walk' : usualPicture[hours.weekend];
  if (part === 'before') return 'coffee';
  if (part === 'work') return 'work';
  if (until(m, mins(hours.sleep)) <= LATE_MINS) return i.lastFun ?? 'game';
  return i.stepsMissing ? 'steps' : 'home';
}
const usualPicture = { game: 'game', out: 'walk', read: 'read' } as const;

/** Day or night for a picture: some exist only by night. */
export const lightOf = (p: Picture, light: Light): Light => (NIGHT_ONLY.includes(p) ? 'night' : light);

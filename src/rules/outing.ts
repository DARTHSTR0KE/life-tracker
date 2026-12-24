// "Add a plan" for one, two or friends (docs/FEATURE-NEW-LOOK.md § 7): the eleven kinds, who goes and
// when at first, and plain words read on the device. A title never has a name in it.
import { addDays, daysBetween, type DayRule } from './day';
import { mins } from './myDay';
import type { SpecialKind } from './notify';
import { FRIENDS, kindOf, PARTNER, parsePlan, type GoingBy, type KindLike, type PlanKind } from './planKinds';
import { parseQuickAdd } from './quickAdd';
import { minToHm } from './route';
import type { Who } from './who';

export type What = 'cinema' | 'movie_night' | 'dinner' | 'day_out' | 'trip' | 'show' | 'wedding' | 'comic_con' | 'friends' | 'gym' | 'other';
/** In the order of page 47. */
export const WHATS: readonly What[] = ['cinema', 'movie_night', 'dinner', 'day_out', 'trip', 'show', 'wedding', 'comic_con', 'friends', 'gym', 'other'];

interface About {
  /** On its tile. */
  name: string;
  /** What the plan is called when he adds nothing. */
  title: string;
  who: Who;
  time: string | null;
  /** The days offered: this evening first, the weekend first, or today first. */
  days: 'tonight' | 'night_or_next' | 'weekend' | 'today';
  kind: PlanKind | null;
}
export const ABOUT: Record<What, About> = {
  cinema: { name: 'Cinema', title: 'Cinema', who: 'both', time: '21:00', days: 'tonight', kind: 'movie' },
  movie_night: { name: 'Movie night', title: 'Movie night', who: 'both', time: '21:30', days: 'night_or_next', kind: null },
  dinner: { name: 'Dinner', title: 'Dinner', who: 'both', time: '20:30', days: 'tonight', kind: 'dinner' },
  day_out: { name: 'Day out', title: 'Day out', who: 'both', time: '11:00', days: 'weekend', kind: 'day_out' },
  trip: { name: 'Trip', title: 'Trip', who: 'me', time: '08:00', days: 'weekend', kind: 'trip' },
  show: { name: 'Concert or show', title: 'Concert', who: 'me', time: '19:30', days: 'tonight', kind: 'show' },
  wedding: { name: 'Wedding', title: 'Wedding', who: 'me', time: '19:00', days: 'weekend', kind: 'wedding' },
  comic_con: { name: 'Comic con', title: 'Comic con', who: 'me', time: null, days: 'weekend', kind: 'comic_con' },
  friends: { name: 'Friends', title: 'Friends', who: 'friends', time: '19:30', days: 'tonight', kind: 'friends' },
  gym: { name: 'Gym', title: 'Gym', who: 'me', time: '08:00', days: 'today', kind: 'gym' },
  other: { name: 'Something else', title: '', who: 'me', time: null, days: 'today', kind: 'other' },
};
const OF_KIND = Object.fromEntries(WHATS.filter((w) => ABOUT[w].kind).map((w) => [ABOUT[w].kind, w])) as Record<PlanKind, What>;
export const whatOfPlan = (p: KindLike): What => OF_KIND[kindOf(p)] ?? 'other';
export const whatOfSpecial = (kind: SpecialKind): What => (kind === 'movie_night' ? 'movie_night' : 'day_out');

/** A day out for both is a date day, a movie night a movie night; everything else is a plan. */
export const isSpecial = (what: What, who: Who): boolean => what === 'movie_night' || (what === 'day_out' && who === 'both');

const weekdayOf = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();
/** The next Saturday (6) or Sunday (0), today included. */
export const nextOn = (today: string, wd: number): string => addDays(today, (wd - weekdayOf(today) + 7) % 7);
const LATEST = '22:30';

/** The two days offered first, next to "Pick a day". */
export function dayChoices(what: What, today: string, clock: string): string[] {
  const { days } = ABOUT[what];
  const tomorrow = addDays(today, 1);
  if (days === 'weekend') {
    const two = [nextOn(today, 6), nextOn(today, 0)].sort();
    // Sunday evening is not the time for a day out: the next weekend.
    return clock > '15:00' ? two.map((d) => (d === today ? addDays(d, 7) : d)).sort() : two;
  }
  const first = clock >= LATEST ? tomorrow : today;
  if (days !== 'tonight') return [first, addDays(first, 1)];
  const sat = nextOn(addDays(first, 1), 6);
  return [first, sat];
}
/** Its usual time; when that is over today, the next half hour. */
export function timeFor(what: What, day: string, today: string, clock: string): string | null {
  const usual = ABOUT[what].time;
  if (!usual || day !== today || usual > clock) return usual;
  const next = Math.ceil((mins(clock) + 1) / 30) * 30;
  return next >= 24 * 60 ? '23:30' : minToHm(next);
}

const FILLER = /\b(an?|the|go(ing)? to|go for|going|watch(ing)?|see|catch|out for|have|do|let[’']?s|my|at|on|for|to)\b/gi;
const KIND_ONLY: Partial<Record<What, RegExp>> = {
  cinema: /^(movies?|films?|cinema)$/i,
  movie_night: /^(movie|film) nights?$/i,
  dinner: /^dinner$/i,
  day_out: /^(day out|date( day| night)?|dates?)$/i,
  show: /^(concert or )?show$/i,
  friends: /^(friends|hang ?out)$/i,
  gym: /^(gym|work ?out)$/i,
};
/** "Movie with Coony" is "Cinema"; "Dune with Coony" is "Dune". */
export function bareTitle(text: string, what: What): string {
  const own = text.replace(/\s*,?\s*\b(with|w\/)\s+.+$/i, '').replace(/\s+/g, ' ').replace(/[\s,]+$/, '').trim();
  const words = own.replace(FILLER, ' ').replace(/\s+/g, ' ').trim();
  if (!words || KIND_ONLY[what]?.test(words)) return ABOUT[what].title;
  return own[0].toUpperCase() + own.slice(1);
}

export interface TypedOuting {
  what: What;
  title: string;
  who: Who | null;
  with_name: string | null;
  going_by: GoingBy | null;
  day: string | null;
  time: string | null;
  endDay: string | null;
  endTime: string | null;
}
/** "cinema Saturday 9 pm", "flight to Goa 5 Feb 14:35 back 8 Feb", "movie night with Coony". Null: nothing typed. */
export function readOuting(text: string, now: Date | number, partner: string, rule?: DayRule): TypedOuting | null {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  const p = parsePlan(clean, now, partner, rule);
  const q = parseQuickAdd(clean, now, rule);
  const withName = p?.with_name ?? (new RegExp(`\\bwith ${partner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(clean) ? PARTNER : null);
  const night = /\b(movie|film) nights?\b/i.test(clean);
  const what: What = night ? 'movie_night' : p?.date && p.kind === 'other' ? 'day_out' : p ? whatOfPlan(p) : 'other';
  const who: Who | null = withName === PARTNER || p?.date ? 'both' : withName ? 'friends' : null;
  return {
    what,
    title: bareTitle(p?.title ?? q.title, what),
    who,
    with_name: withName && withName !== PARTNER && withName !== FRIENDS ? withName : null,
    going_by: p?.going_by ?? null,
    day: p?.day ?? q.day,
    time: p?.time ?? q.time,
    endDay: p?.endDay ?? null,
    endTime: p?.endTime ?? null,
  };
}

/** Be ready this long before leaving matters: shoes, keys, the lift. */
const SPARE_MIN = 10;
/** The house is left so many minutes before it starts, and ten more. */
export const leaveFor = (time: string, travel: number): string => minToHm((mins(time) - travel - SPARE_MIN + 24 * 60) % (24 * 60));
/** How long the way is, read back from when he leaves. */
export const TRAVEL_STEP = 5;

/** Round days together: every 50 up to 500, every 100 up to 1,000, then every 250. */
export function nextRoundDay(since: string, today: string): { n: number; date: string; inDays: number } {
  const now = Math.max(0, daysBetween(since, today));
  const step = now < 500 ? 50 : now < 1000 ? 100 : 250;
  const n = now === 0 ? step : Math.ceil(now / step) * step;
  return { n, date: addDays(since, n), inDays: n - now };
}

const VIEW = /\b(beach|sea|seaside|sunset|promenade|bandstand|marine drive|fort|hill|lake|terrace|rooftop|viewpoint)\b/i;
/** Is the sunset worth a word at this stop? */
export const seesSunset = (title: string, time: string | null, sunset: string): boolean => !!time && VIEW.test(title) && time <= sunset && mins(sunset) - mins(time) <= 180;

// The kinds of plans, and plain words that say which one it is ("flight to Goa", "movie with
// Coony"). Word matching only; it also gives calendar events their scene.
import type { PlanScene } from '../scenes/plans';
import type { DayRule } from './day';
import { parseQuickAdd } from './quickAdd';

export type PlanKind = 'day_out' | 'trip' | 'movie' | 'show' | 'dinner' | 'friends' | 'gym' | 'wedding' | 'comic_con' | 'other';
export type GoingBy = 'flight' | 'train' | 'bus' | 'car' | 'ferry' | 'two_wheeler';

export const PLAN_KINDS: readonly PlanKind[] = ['day_out', 'trip', 'movie', 'show', 'dinner', 'friends', 'gym', 'wedding', 'comic_con', 'other'];
export const KIND_NAME: Record<PlanKind, string> = { day_out: 'Day out', trip: 'Trip', movie: 'Movie', show: 'Show', dinner: 'Dinner', friends: 'Friends', gym: 'Gym', wedding: 'Wedding', comic_con: 'Comic con', other: 'Other' };
export const WAYS: readonly GoingBy[] = ['flight', 'train', 'bus', 'car', 'ferry', 'two_wheeler'];
export const WAY_NAME: Record<GoingBy, string> = { flight: 'Flight', train: 'Train', bus: 'Bus', car: 'Car', ferry: 'Ferry', two_wheeler: 'Two-wheeler' };
export const WAY_SCENE: Record<GoingBy, PlanScene> = { flight: 'flight', train: 'train', bus: 'bus', car: 'car', ferry: 'ferry', two_wheeler: 'two-wheeler' };
const KIND_SCENE: Record<PlanKind, PlanScene | null> = { day_out: null, trip: null, movie: 'cinema', show: 'show', dinner: 'dinner', friends: 'friends', gym: 'gym', wedding: 'wedding', comic_con: 'comic-con', other: null };

/** Minutes a plan lasts when no end is given; null: the whole day. */
export const USUAL_LENGTH: Record<PlanKind, number | null> = { day_out: null, trip: null, movie: 180, show: 240, dinner: 120, friends: 240, gym: 90, wedding: null, comic_con: null, other: 60 };
/** Days that belong to the plan: tasks move under "The rest can wait". */
export const REST_WAITS: readonly PlanKind[] = ['trip', 'wedding', 'comic_con'];
/** No nudges while one of these is on. */
export const NO_NUDGES: readonly PlanKind[] = ['trip', 'day_out', 'wedding', 'show', 'movie'];
/** Can go on for several days. */
export const MORE_DAYS: readonly PlanKind[] = ['trip', 'wedding', 'comic_con', 'other'];

export interface PlanWords {
  kind: PlanKind;
  going_by: GoingBy | null;
}
const WAY_WORDS: readonly (readonly [GoingBy, RegExp])[] = [
  ['flight', /\b(flights?|fly(ing)?|plane|airport)\b/],
  ['train', /\b(trains? (to|from)|by train|train (journey|ride|trip)|railway station|(shatabdi|rajdhani|vande bharat|duronto)( express)?)\b|^train$/],
  ['ferry', /\b(ferry|boat|ro-?ro|speedboat)\b/],
  ['bus', /\b(bus|volvo)\b/],
  ['two_wheeler', /\b((motor)?bike|scooter|two[- ]wheeler|motorcycle) (ride|trip|to)\b|\bby (bike|scooter|two[- ]wheeler|motorcycle)\b|\btwo[- ]wheeler\b/],
  ['car', /\b(road ?trip|by (car|road|cab|taxi)|car (to|trip|ride)|driv(e|ing) (to|down|up)|long drive|(cab|taxi) to)\b/],
];
const KIND_WORDS: readonly (readonly [PlanKind, RegExp])[] = [
  ['comic_con', /\bcomic[- ]?con\b/],
  ['wedding', /\b(wedding|sangeet|mehe?ndi|haldi|shaadi|engagement (party|ceremony))\b/],
  ['movie', /\b(movies?|films?|cinema|pvr|inox|imax)\b/],
  ['show', /\b(concert|gig|musical|theatre|(a|the) play|music fest(ival)?|comedy( (show|night|special))?|stand[- ]?up (comedy|show|special|night)|(live|magic|dance|variety) show)\b/],
  ['dinner', /\b(dinner|supper|brunch|dine)\b/],
  ['gym', /\b(gym|work ?out|leg day)\b/],
  ['friends', /\b(friends|hang ?out|house ?party|party|game night|reunion|get[- ]together)\b/],
  ['day_out', /\b(day out|picnic)\b/],
  ['trip', /\b(trip|holiday|vacation|getaway|trek|travel(ling)? to)\b/],
];

/** What the words say it is, or null when they don't. A way of going makes it a trip. */
export function planWords(text: string): PlanWords | null {
  const t = text.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').trim();
  const kind = KIND_WORDS.find(([, re]) => re.test(t))?.[0] ?? null;
  // "Car to the wedding" is the wedding; "bus trip" is a bus.
  if (kind && kind !== 'trip') return { kind, going_by: null };
  const way = WAY_WORDS.find(([, re]) => re.test(t))?.[0] ?? null;
  return way || kind ? { kind: 'trip', going_by: way } : null;
}

export interface KindLike {
  title: string;
  kind?: PlanKind | null;
  going_by?: GoingBy | null;
}
/** A plan's kind; one from before kinds existed says it in its title. */
export const kindOf = (p: KindLike): PlanKind => p.kind ?? planWords(p.title)?.kind ?? 'other';
export const wayOf = (p: KindLike): GoingBy | null => p.going_by ?? (p.kind ? null : (planWords(p.title)?.going_by ?? null));
/** The scene of a plan while it is on; null: Ro walks. */
export function sceneOf(p: KindLike): PlanScene | null {
  const way = kindOf(p) === 'trip' ? wayOf(p) : null;
  return way ? WAY_SCENE[way] : KIND_SCENE[kindOf(p)];
}

/** Who with. */
export const PARTNER = '{partner}';
export const FRIENDS = 'friends';
export const withPartner = (p: { with_name?: string | null }): boolean => p.with_name === PARTNER;
/** "Coony", "Friends", "Vicky", or null for just me. */
export const withText = (p: { with_name?: string | null }, partner: string): string | null => (!p.with_name ? null : withPartner(p) ? partner : p.with_name === FRIENDS ? 'Friends' : p.with_name);

/** Where a trip goes, for "Goa in 4 days" and "In Goa until Monday": from "Flight to Goa", "Goa trip", "Goa with Coony". */
export function placeOf(p: { title: string; place?: string | null }): string {
  const bare = p.title.replace(/\s+with\s+.+$/i, '').trim();
  const to = /\bto (?:the )?(.+)$/i.exec(bare)?.[1];
  const rest = (to ?? bare.replace(/\b(flight|train|bus|ferry|car|road|bike|weekend|family|trip|holiday|vacation|getaway)\b/gi, ' ')).replace(/\s+/g, ' ').trim();
  return rest || p.place?.trim() || p.title.trim();
}

export interface TypedPlan extends PlanWords {
  /** 'date': the words ask for a date day. */
  date: boolean;
  title: string;
  day: string | null;
  time: string | null;
  endDay: string | null;
  endTime: string | null;
  with_name: string | null;
  /** Clear enough to offer the plan first; else the task comes first. */
  sure: boolean;
}
/** "Book the flight", "call the wedding hall": something to do, not the plan itself. */
const DOING = /^(book|buy|call|ask|pay|cancel|check|plan|pack|get|send|order|reserve|fix|write|email|mail|message|text|renew|print|find|finish|return|pick|choose|look|search|compare|confirm|download|edit|review|prepare|clean|invite|tell|remind|research|submit|upload|make|do|start|wrap)\b/i;

/** "flight to Goa 5 Feb 14:35 back 8 Feb", "movie with Coony tomorrow 9 pm". Null: not a plan. */
export function parsePlan(text: string, now: Date | number, partner: string, rule?: DayRule): TypedPlan | null {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length < 3 || DOING.test(clean)) return null;
  // "5 to 8 Feb", "5-8 Feb": from and until.
  const range = clean.replace(/\b(\d{1,2})(?:st|nd|rd|th)?\s?(?:-|–|to|until)\s?(\d{1,2})(?:st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)([a-z]*)\b/i, '$1 $3$4 until $2 $3$4');
  const [first, back] = range.split(/\s(?:and )?(?:back|until|till|return(?:ing)?)(?=\s)/i);
  const q = parseQuickAdd(first, now, rule);
  const date = /\b(date (night|day|with)|on a date)\b/i.test(q.title);
  const words = planWords(q.title) ?? (date ? { kind: 'other' as const, going_by: null } : null);
  if (!words) return null;
  const end = back ? parseQuickAdd(`x${back}`, now, rule) : null;
  // "back Monday" is the Monday after leaving, not the coming one.
  let endDay = end?.day ?? null;
  if (endDay && q.day && endDay < q.day) endDay = parseQuickAdd(`x${back}`, Date.parse(`${q.day}T12:00:00+05:30`), rule).day;
  const who = /\bwith (?:my )?(.+)$/i.exec(q.title)?.[1]?.trim() ?? null;
  const named = who && (new RegExp(`^${partner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(who) ? PARTNER : /^friends\b/i.test(who) ? FRIENDS : who);
  return { ...words, date, title: q.title, day: q.day, time: q.time, endDay: endDay && (!q.day || endDay > q.day) ? endDay : null, endTime: end?.time ?? null, with_name: named, sure: !!q.day && words.kind !== 'gym' };
}

/** No title has a name in it: "Dinner with Vicky" of earlier versions reads "Dinner". Who comes along
 *  is kept next to it (`with_name`). What is saved stays as it is. */
export function namelessPlan<T extends { title: string; with_name?: string | null }>(p: T): T {
  if (!p.with_name) return p;
  const title = p.title.replace(/\s*,?\s*\b(with|w\/)\s+.+$/i, '').trim();
  return title && title !== p.title ? { ...p, title } : p;
}

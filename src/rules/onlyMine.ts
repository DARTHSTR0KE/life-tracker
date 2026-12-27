// "Only my own things": what the app says and shows while everything about the two of them is hidden
// (docs/FEATURE-ROUND-3.md § 9). Nothing is deleted or changed; only what is on the screen.
import type { SpecialKind } from './notify';
import type { Picture } from './scene';
import { whoOfPlan, whoOfSpecial, type Who } from './who';
import type { PlanKind } from './planKinds';

export type OnlyMine = 'off' | 'half' | 'hour' | 'tomorrow';

/** Until when, in ms. `wake`: when he gets up next. */
export const endsAt = (m: OnlyMine, now: number, wake: number): number | null => (m === 'off' ? null : m === 'half' ? now + 30 * 60_000 : m === 'hour' ? now + 60 * 60_000 : wake);
/**
 * Still hidden? The time being over is not enough: it comes back when the app is opened again (or was
 * out of sight), never while someone is looking at it.
 */
export const stillHidden = (until: number | null, now: number, openedAt: number): boolean => until !== null && (now < until || openedAt < until);

const IST = 330 * 60_000;
/** "until 20:05"; the next morning is "until tomorrow". */
export function untilWords(until: number, now: number): string {
  const day = (ms: number) => Math.floor((ms + IST) / 86_400_000);
  return day(until) > day(now) && until - now > 2 * 60 * 60_000 ? 'until tomorrow' : `until ${new Date(until + IST).toISOString().slice(11, 16)}`;
}

/** The same moment with only him in the picture. */
const SOLO: Partial<Record<Picture, Picture>> = {
  date: 'walk', movie: 'movie_1', apart: 'movie_1', wedding_2: 'wedding_1', dinner: 'eat', cinema_2: 'cinema_1', show_2: 'show', comic_2: 'comic',
  flight_2: 'flight', train_2: 'train', bus_2: 'bus', car_2: 'car', ferry_2: 'ferry', bike_2: 'bike',
};
export const soloOf = <P extends string>(p: P): P => (SOLO[p as unknown as Picture] as P | undefined) ?? p;

/** On a row while it is hidden: this one is for the two of them, and nothing on the screen says so. */
export interface Quiet {
  quiet?: true;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const word = (s: string, flags: string) => new RegExp(`(?<![\\p{L}\\p{N}])${s}(?![\\p{L}\\p{N}])`, flags);
/** The name he typed in Settings counts however it is written; "Ar" only like this ("AR demo" is something else). */
const namesOf = (partner: string): [string, string][] => [...(partner.trim() ? ([[esc(partner.trim()), 'giu']] as [string, string][]) : []), ['Ar', 'gu']];
const JOINS = 'with|and|for|at|to|from|of|in|on|by|near';

function withoutName(text: string, [name, flags]: [string, string]): string {
  return text
    .replace(word(`(${JOINS})\\s+${name}[’']s(?=\\s+\\S)`, flags), '$1 the')
    .replace(new RegExp(`\\s*[,&+]?\\s*(?<![\\p{L}\\p{N}])(with|and|for)\\s+${name}([’']s)?(?![\\p{L}\\p{N}])`, flags), '')
    .replace(new RegExp(`(?<![\\p{L}\\p{N}])${name}([’']s)?(?![\\p{L}\\p{N}])\\s*`, flags), '');
}
/** Words of his own, for where she is always Ar (the pictures of the year). */
export const asAr = (text: string, partner: string): string => namesOf(partner).reduce((t, [n, flags]) => t.replace(word(n, flags), 'Ar'), text.replace(/\{partner\}/g, 'Ar'));
/** Is she named in it? */
export const namesHer = (text: string | null | undefined, partner: string): boolean => !!text && (text.includes('{partner}') || namesOf(partner).some(([n, flags]) => word(n, flags).test(text)));

/**
 * Words without the two of them: "Date day" is a day out, "Movie night" a film, and the name he keeps
 * for his partner goes, with the "with" before it. `both`: it is the title of something for the two of
 * them. `none`: said when nothing is left.
 */
export function plainTitle(title: string, partner: string, { both, none = 'Plan' }: { both?: boolean; none?: string } = {}): string {
  let t = title.replace(/\{partner\}/g, partner);
  for (const n of namesOf(partner)) t = withoutName(t, n);
  t = t
    .replace(/^\s*date$/i, 'Day out')
    .replace(/\bdate[ -](day|night)\b/gi, 'day out')
    .replace(/^\s*(the |our )?movie night\b/i, 'Film')
    .replace(/\b(the |our )?movie night\b/gi, 'the film')
    .replace(/\s*\b(for|on|to)\s+(our|the)\s+(\w+\s+)?anniversary\b/gi, '')
    .replace(/^\s*(our |the )?(\w+ )?anniversary\b(?!\s+of\b)/i, '')
    .replace(/\b(our|the)\s+anniversary\b/gi, '')
    .replace(/\s*\b(for|of)?\s*the two of us\b/gi, '');
  if (both) t = t.replace(/\s+(together|date)\b/gi, '').replace(/\banniversary\b/gi, '');
  t = t.replace(new RegExp(`\\s+(${JOINS})\\s*$`, 'i'), '').replace(/^\s*(and|with)\s+/i, '').replace(/\s+([,.!?])/g, '$1').replace(/^[\s,.&+:-]+|[\s,&+:-]+$/g, '').replace(/\s{2,}/g, ' ');
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : none;
}

interface DayLike extends Quiet {
  kind: SpecialKind;
  group?: string | null;
  title: string;
  who?: Who | null;
  with_name?: string | null;
  film?: string | null;
  apart?: boolean;
  plan?: readonly StopLike[];
}
interface StopLike {
  title: string;
  place: string;
}
interface PlanLike extends Quiet {
  title: string;
  who?: Who | null;
  kind?: PlanKind | null;
  with_name?: string | null;
  place?: string | null;
  stops?: readonly StopLike[] | null;
  bag?: readonly { title: string }[] | null;
}
const plainStop = <S extends StopLike>(s: S, partner: string): S => ({ ...s, title: plainTitle(s.title, partner, { none: 'Somewhere nice' }), place: s.place && plainTitle(s.place, partner, { none: '' }) });

/** Her birthday, the days they count, and any other day with her name in it. */
export const aboutBoth = (d: DayLike, partner: string): boolean => d.kind !== 'date_day' && d.kind !== 'movie_night' && (d.kind === 'anniversary' || d.group === 'partner' || d.group === 'anniversary' || namesHer(d.title, partner));

/** The special days as anyone may see them: what is about both is gone, a day out and a film are only his. */
export function plainDays<T extends DayLike>(days: readonly T[], partner: string): T[] {
  return days
    .filter((d) => !aboutBoth(d, partner))
    .map((d) => {
      if (d.kind !== 'date_day' && d.kind !== 'movie_night') return d;
      const both = whoOfSpecial(d, partner) === 'both';
      return {
        ...d,
        title: plainTitle(d.title, partner, { both, none: d.kind === 'movie_night' ? 'Film' : 'Day out' }),
        plan: d.plan?.map((s) => plainStop(s, partner)),
        ...(both ? { who: 'me' as const, with_name: null, apart: false, quiet: true as const } : {}),
      };
    });
}
/** A plan as anyone may see it. */
export function plainPlan<T extends PlanLike>(p: T, partner: string): T {
  const both = whoOfPlan(p, partner) === 'both';
  return {
    ...p,
    title: plainTitle(p.title, partner, { both }),
    place: p.place && plainTitle(p.place, partner, { none: '' }),
    stops: p.stops?.map((s) => plainStop(s, partner)) ?? p.stops,
    bag: p.bag?.map((b) => ({ ...b, title: plainTitle(b.title, partner, { none: 'Something' }) })) ?? p.bag,
    ...(both ? { who: 'me' as const, with_name: null, quiet: true as const } : {}),
  };
}
type Row = Record<string, unknown>;
const listOf = (r: Row, k: string) => (Array.isArray(r[k]) ? (r[k] as ({ id: string } & Row)[]) : []);
/**
 * What he saves again without having changed it keeps the words it has: `view` is how the row looks
 * while it is hidden, `patch` what the page would save.
 */
export function keepWords<P extends object>(row: object, view: object | undefined, patch: P): P {
  if (!view) return patch;
  const [old, seen, next] = [row as Row, view as Row, { ...patch } as Row];
  const same = (o: Row, v: Row, n: Row) => {
    for (const k of ['title', 'place']) if (k in n && n[k] === v[k]) n[k] = o[k];
    return n;
  };
  same(old, seen, next);
  for (const k of ['stops', 'plan', 'bag'])
    if (Array.isArray(next[k]))
      next[k] = listOf(next, k).map((x) => {
        const [o, v] = [old, seen].map((r) => listOf(r, k).find((y) => y.id === x.id));
        return o && v ? same(o, v, { ...x }) : x;
      });
  return next as P;
}

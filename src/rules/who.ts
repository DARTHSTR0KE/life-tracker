// Who goes along to a plan or a special day (docs/FEATURE-RECORD-AND-CLEAR.md § 3).
import { FRIENDS, kindOf, PARTNER, type PlanKind } from './planKinds';
import type { SpecialKind } from './notify';

export type Who = 'me' | 'both' | 'friends';
export const WHO: readonly { id: Who; label: string }[] = [
  { id: 'me', label: 'Just me' },
  { id: 'both', label: 'Both of us' },
  { id: 'friends', label: 'Friends' },
];

/** Is the partner in what he typed ("{partner}", "Coony and Vicky")? */
function named(withName: string | null | undefined, partner: string): boolean {
  if (!withName) return false;
  const words = (s: string) => ` ${s.toLowerCase().split(/[^\p{L}\p{N}]+/u).join(' ')} `;
  return withName.includes(PARTNER) || (!!partner.trim() && words(withName).includes(words(partner.trim())));
}

/** A plan where nobody said: with the partner when they are named, friends for friends, else just him. */
export function whoOfPlan(p: { who?: Who | null; title: string; kind?: PlanKind | null; with_name?: string | null }, partner: string): Who {
  if (p.who) return p.who;
  if (named(p.with_name, partner)) return 'both';
  return kindOf(p) === 'friends' || p.with_name === FRIENDS ? 'friends' : 'me';
}
/** A date day and a movie night are for two. */
export function whoOfSpecial(d: { who?: Who | null; kind: SpecialKind; with_name?: string | null }, partner: string): Who {
  if (d.who) return d.who;
  return d.kind === 'date_day' || d.kind === 'movie_night' || named(d.with_name, partner) ? 'both' : 'me';
}

/** `with_name` after picking one of the three: a name he typed stays, the app's own words follow. */
export function withNameFor(who: Who, old: string | null): string | null {
  if (old && old !== PARTNER && old !== FRIENDS) return old;
  return who === 'both' ? PARTNER : who === 'friends' ? FRIENDS : null;
}

// [43] "What are you in the mood for?": two answers, then one book, game or series from his own shelf.
// Always the same answer for the same shelf, and a reason he can follow.
import type { Mood as Felt, Pace } from './liked';

/** Minutes he has; null: all evening. */
export type FreeTime = 30 | 60 | null;
/** How much is left in him. */
export type Mood = 'easy' | 'proper';

export interface Pickable {
  id: string;
  kind: 'book' | 'game' | 'series';
  /** On the go already, with something read or played. */
  begun: boolean;
  /** About how many hours are left in it; null: not known. */
  hoursLeft: number | null;
  /** What he said about it, or about another one by the same writer. */
  felt?: Felt | null;
  pace?: Pace | null;
}
/** More like the last one he finished, or something else. */
export interface Taste {
  want: 'same' | 'other';
  felt: Felt;
  pace: Pace | null;
}
/** How well it goes with what he liked. One nobody has said anything about stays where it is. */
const tasteOf = (p: Pickable, t: Taste | null): number =>
  !t || !p.felt ? 0 : t.want === 'other' ? (p.felt === t.felt ? -4 : 3) : p.felt === t.felt ? 5 + (t.pace && p.pace === t.pace ? 1 : 0) : 0;
export type Why = 'like_that' | 'for_a_change' | 'one_chapter' | 'know_the_way' | 'nearly_done' | 'short' | 'long' | 'waited' | 'comic' | 'issue';

/** About how fast he reads. Only used to put books and games next to each other. */
export const PAGES_AN_HOUR = 30;
const NEARLY = 3;
const SHORT = 8;
const LONG = 20;

function score(p: Pickable, free: FreeTime, mood: Mood): number {
  let n = 0;
  // One chapter is short and easy, and there is something new in it. With half an hour it comes before a book not begun.
  if (p.kind === 'series') return (free === 30 ? 4 : 0) + (mood === 'easy' ? 5 : 2);
  if (free === 30) n += p.kind === 'book' ? 3 : 0;
  if (free === null) n += p.kind === 'game' ? 1 : 0;
  if (mood === 'easy') n += (p.begun ? 4 : 0) + (p.hoursLeft !== null && p.hoursLeft <= SHORT ? 1 : 0);
  else n += (p.begun ? 0 : 2) + (p.hoursLeft !== null && p.hoursLeft >= LONG && free !== 30 ? 1 : 0);
  return n;
}

/** Best first; what waits longest comes first among equals. `all` is in the order it was added. */
export const rankTonight = <T extends Pickable>(all: readonly T[], free: FreeTime, mood: Mood, taste: Taste | null = null): T[] =>
  all.map((p, i) => ({ p, i, n: score(p, free, mood) + tasteOf(p, taste) })).sort((a, b) => b.n - a.n || a.i - b.i).map((x) => x.p);

export function whyTonight(p: Pickable, taste: Taste | null = null): Why {
  if (taste && p.felt && (p.felt === taste.felt) === (taste.want === 'same')) return taste.want === 'same' ? 'like_that' : 'for_a_change';
  if (p.kind === 'series') return (p.hoursLeft ?? 0) > 0.1 ? 'issue' : 'comic';
  if (p.begun) return p.hoursLeft !== null && p.hoursLeft <= NEARLY ? 'nearly_done' : p.kind === 'book' ? 'one_chapter' : 'know_the_way';
  if (p.hoursLeft !== null && p.hoursLeft <= SHORT) return 'short';
  return p.hoursLeft !== null && p.hoursLeft >= LONG ? 'long' : 'waited';
}

/** How long he plays at most, in the steps of the stepper; 0: no end. */
export const PLAY_STEPS: readonly number[] = [15, 30, 45, 60, 90, 120, 150, 180, 240, 0];
/** The game timer has a question now: its limit is over. */
export const playOver = (limit: { session: string; at: string } | null, session: { id: string } | null | undefined, now: number): boolean => !!limit && !!session && limit.session === session.id && now >= Date.parse(limit.at);

/** What still fits before he sleeps, out of the three answers. `left`: minutes; the last one is always there. */
export const freeTimes = (left: number): FreeTime[] => [...([30, 60] as const).filter((m) => m < left), null];
/** All evening, when there isn't much of it left, counts as what it is. */
export const freeOf = (free: FreeTime, left: number): FreeTime => (free !== null ? free : left <= 40 ? 30 : left <= 80 ? 60 : null);

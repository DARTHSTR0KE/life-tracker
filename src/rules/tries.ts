// Things to try against a reason (docs/FEATURE-WHY-THINGS-SLIP.md § 3): a fixed list, and what the app
// does while one is on. Nothing is switched anywhere: what is on is read from the table `tries`, so
// stopping one puts everything back as it was.
import { addDays, daysBetween } from './day';
import type { SlipReason } from './slips';

export type IdeaCode =
  | 'cut' | 'big_early' | 'two_big'
  | 'first_step' | 'two_min' | 'ask_who'
  | 'more_room' | 'own_hour' | 'after_event'
  | 'third' | 'one_only' | 'good_enough'
  | 'three_out' | 'ask_twice' | 'give_time'
  | 'ten_first' | 'dull_first' | 'treat'
  | 'own';

export interface Idea {
  code: IdeaCode;
  /** The reasons it fits; the first one is its own. */
  fits: readonly SlipReason[];
  title: string;
  /** What the app does by itself. {start}: when his work starts. */
  does: string;
  /** "Did {cutting things up} help?" */
  said: string;
  /** It needs one more word from him: an hour, or one of his treats. */
  needs?: 'hour' | 'treat';
}

/** The order is the order they are offered in. */
export const IDEAS: readonly Idea[] = [
  { code: 'cut', fits: ['too_big', 'no_start', 'longer'], title: 'Cut anything over an hour', does: 'I ask you for the first step', said: 'cutting things up' },
  { code: 'big_early', fits: ['too_big', 'no_mood'], title: 'The big one before lunch', does: 'I put it first, at {start}', said: 'the big one before lunch' },
  { code: 'two_big', fits: ['too_big', 'longer', 'came_up'], title: 'Two big things a day', does: 'I stop you at the third', said: 'two big things a day' },
  { code: 'first_step', fits: ['no_start', 'too_big'], title: 'A first step for everything', does: 'I ask for it with each new task', said: 'a first step for everything' },
  { code: 'two_min', fits: ['no_start', 'no_mood'], title: 'Start with two minutes', does: 'Every clock starts with two, then goes on', said: 'starting with two minutes' },
  { code: 'ask_who', fits: ['no_start'], title: 'Ask someone first', does: 'I ask for a name with every long task', said: 'asking someone first' },
  { code: 'more_room', fits: ['came_up', 'longer'], title: 'Leave more room', does: 'I plan 55% of the free time, no more', said: 'leaving more room' },
  { code: 'own_hour', fits: ['came_up'], title: 'One hour nobody gets', does: 'You pick it, I keep it free', said: 'the hour nobody gets', needs: 'hour' },
  { code: 'after_event', fits: ['came_up', 'longer'], title: 'Nothing after a meeting', does: 'No big thing in the 30 minutes after it', said: 'nothing after a meeting' },
  { code: 'third', fits: ['longer'], title: 'Add a third', does: 'I count every guess a third longer', said: 'adding a third' },
  { code: 'one_only', fits: ['longer', 'no_mood'], title: 'One thing at a time', does: 'The next one shows after Done', said: 'one thing at a time' },
  { code: 'good_enough', fits: ['longer', 'too_big'], title: 'Stop at good enough', does: 'I ask what is enough before you start', said: 'stopping at good enough' },
  { code: 'three_out', fits: ['forgot'], title: 'Three things on the lock screen', does: 'I list them there in the morning', said: 'three things on the lock screen' },
  { code: 'ask_twice', fits: ['forgot'], title: 'Ask me twice more', does: 'I ask up to {asks} times a day', said: 'asking twice more' },
  { code: 'give_time', fits: ['forgot', 'no_mood'], title: 'Give it a time', does: 'I ask when, for anything today', said: 'giving it a time' },
  { code: 'ten_first', fits: ['no_mood', 'no_start'], title: 'Ten minutes first', does: 'The clock starts with ten', said: 'ten minutes first' },
  { code: 'dull_first', fits: ['no_mood', 'forgot'], title: 'The dull one first', does: 'What has moved most comes first', said: 'the dull one first' },
  { code: 'treat', fits: ['no_mood'], title: 'A treat after it', does: 'You pick one, at its normal price', said: 'a treat after it', needs: 'treat' },
];
export const ideaOf = (code: string): Idea | null => IDEAS.find((i) => i.code === code) ?? null;

/** 'keep': it helped and goes on. 'ended': it helped, and he stopped it later. */
export type Verdict = 'keep' | 'else' | 'stop' | 'ended';
export interface TryRow {
  id: string;
  idea: string;
  reason: string;
  /** Something of his own; with `own_hour` its hour, with `treat` the treat's id. */
  own_words: string | null;
  started_on: string;
  ends_on: string;
  verdict: Verdict | null;
  before: number | null;
  after: number | null;
  deleted_at?: string | null;
}
/** Still on: not asked about yet, or he said keep it. */
export const isOn = (t: Pick<TryRow, 'verdict' | 'deleted_at'>): boolean => !t.deleted_at && (t.verdict === null || t.verdict === 'keep');
/** The one that is being tried this week. */
export const running = <T extends TryRow>(tries: readonly T[]): T | null => tries.filter((t) => !t.deleted_at && t.verdict === null).sort((a, b) => b.started_on.localeCompare(a.started_on))[0] ?? null;
/** Its week is over: "Did it help?" */
export const toJudge = <T extends TryRow>(tries: readonly T[], day: string): T | null => {
  const t = running(tries);
  return t && t.ends_on <= day ? t : null;
};
export const titleOf = (t: Pick<TryRow, 'idea' | 'own_words'>): string => (t.idea === 'own' ? (t.own_words ?? '').trim() || 'Something of your own' : (ideaOf(t.idea)?.title ?? 'Something you tried'));
export const saidOf = (t: Pick<TryRow, 'idea' | 'own_words'>): string => (t.idea === 'own' ? `“${titleOf(t).replace(/[.!?]+$/, '')}”` : (ideaOf(t.idea)?.said ?? 'it'));
/** "Did it help" in his numbers: how many weeks it was on. */
export const weeksOn = (t: Pick<TryRow, 'started_on' | 'ends_on'>): number => Math.max(1, Math.round(daysBetween(t.started_on, t.ends_on) / 7));

/**
 * Three to choose from: first what fits and was not tried yet, or helped before; then the next in the
 * list. What is on already is not offered again.
 */
export function offer(reason: SlipReason, tries: readonly TryRow[], n = 3): Idea[] {
  const of = (i: Idea) => tries.filter((t) => t.idea === i.code && !t.deleted_at);
  const free = IDEAS.filter((i) => !of(i).some(isOn));
  const last = (i: Idea) => of(i).sort((a, b) => b.started_on.localeCompare(a.started_on))[0]?.verdict ?? null;
  const good = (i: Idea) => last(i) === null || last(i) === 'ended';
  const own = free.filter((i) => i.fits[0] === reason);
  const also = free.filter((i) => i.fits[0] !== reason && i.fits.includes(reason));
  return [...new Set([...own.filter(good), ...also.filter(good), ...own, ...also, ...free])].slice(0, n);
}

/** What all that is on does, for the rest of the app. */
export interface Helps {
  /** A new task longer than this asks for its first step; null: it doesn't. */
  cutOver: number | null;
  /** Each new task asks "The first thing I do is…". */
  firstStep: boolean;
  /** A new task longer than this asks who could help. */
  askWho: number | null;
  /** A task for today needs a time. */
  needsTime: boolean;
  /** Which one is suggested first on a day. */
  first: 'big' | 'moved' | null;
  maxBig: number;
  /** At most this much of the free time gets planned, in per cent. */
  planPart: number | null;
  /** 'HH:MM': kept free every day. */
  hour: string | null;
  /** Minutes after an event without a big thing. */
  afterEvent: number | null;
  /** Every guess counts this much more. */
  more: number;
  oneOnly: boolean;
  /** "What is enough?" is asked for everything longer than this. */
  enoughOver: number | null;
  /** The morning's note lists the three. */
  threeOut: boolean;
  /** More questions a day. */
  asks: number;
  /** The clock starts with so many minutes, then goes on. */
  start: number | null;
  /** The treat that comes with it. */
  treat: string | null;
  /** His own words, for the morning. */
  own: string[];
}
export const TRY = { long: 60, enough: 30, room: 55, after: 30, more: 1.33, asks: 2, two: 2, ten: 10, days: 7 } as const;
export const NO_HELPS: Helps = {
  cutOver: null, firstStep: false, askWho: null, needsTime: false, first: null, maxBig: 3, planPart: null, hour: null, afterEvent: null,
  more: 1, oneOnly: false, enoughOver: null, threeOut: false, asks: 0, start: null, treat: null, own: [],
};
export function helpsOf(tries: readonly TryRow[]): Helps {
  const on = tries.filter(isOn).sort((a, b) => a.started_on.localeCompare(b.started_on));
  if (!on.length) return NO_HELPS;
  const h: Helps = { ...NO_HELPS, own: [] };
  // The newest one wins where two say something about the same thing.
  for (const t of on)
    switch (t.idea as IdeaCode) {
      case 'cut': h.cutOver = TRY.long; break;
      case 'first_step': h.firstStep = true; break;
      case 'ask_who': h.askWho = TRY.long; break;
      case 'give_time': h.needsTime = true; break;
      case 'big_early': h.first = 'big'; break;
      case 'dull_first': h.first = 'moved'; break;
      case 'two_big': h.maxBig = 2; break;
      case 'more_room': h.planPart = TRY.room; break;
      case 'own_hour': h.hour = t.own_words; break;
      case 'after_event': h.afterEvent = TRY.after; break;
      case 'third': h.more = TRY.more; break;
      case 'one_only': h.oneOnly = true; break;
      case 'good_enough': h.enoughOver = TRY.enough; break;
      case 'three_out': h.threeOut = true; break;
      case 'ask_twice': h.asks = TRY.asks; break;
      case 'two_min': h.start = TRY.two; break;
      case 'ten_first': h.start = TRY.ten; break;
      case 'treat': h.treat = t.own_words; break;
      case 'own': if (t.own_words?.trim()) h.own.push(t.own_words.trim()); break;
    }
  return h;
}

/** What a new task is asked for, with the ideas that are on. `must`: it can't have a day without it. */
export interface Wanted {
  step: 'must' | 'ask' | null;
  who: boolean;
  time: boolean;
}
export function wantedOf(h: Helps, t: { minutes: number | null; steps: number; day: string | null; time: string | null }, today: string): Wanted {
  const min = t.minutes ?? 0;
  const long = h.cutOver !== null && min > h.cutOver;
  return {
    step: t.steps ? null : long ? 'must' : h.firstStep && t.minutes !== TRY.two ? 'ask' : null,
    who: h.askWho !== null && min > h.askWho,
    time: h.needsTime && t.day === today && !t.time,
  };
}
/** The treat that comes with it: for a big one, and for one that has moved before. */
export const earnsTreat = (h: Helps, t: { estimate_min: number | null; moved: number }): boolean => !!h.treat && ((t.estimate_min ?? 0) >= TRY.long || t.moved > 0);

/** Until the next talk, a week later. */
export const endOf = (day: string): string => addDays(day, TRY.days);

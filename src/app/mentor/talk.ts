// What is open of the mentor's card, and what he has filled in so far: the same on the pop-up and in the
// app (docs/FEATURE-ROUND-4.md § 8), so an open question comes along when he goes to the other window.
import { sharedStore } from '../../platform/shared';
import type { Where } from '../../rules/popup';
import type { Stuck } from '../../content/mentor';

/** Without one, the card shows the question that stands. */
export type TalkView = 'call' | 'pick' | 'stuck' | 'way' | 'came' | 'other' | 'last' | 'enough' | 'steps';
export interface TalkState {
  view: TalkView | null;
  /** The task it is about. */
  id: string | null;
  way: Stuck | null;
  /** Before the first round: his last answer said it was too big. */
  first: boolean;
  /** Where he opened it. */
  at: Where;
  since: number;
  /** "Something came up": his own time as he typed it, and the line where he was. */
  own: string;
  line: string;
  /** The last look. */
  ticks: number[];
  /** Waved away while he looks for another one. */
  skip: string[];
  /** The question that has come up already: it doesn't glow again in the other window. */
  seen: string | null;
  /** Waved away on the phone. */
  away: string | null;
  /** "Keep going" after an hour in one go: that run of clocks. */
  kept: number | null;
}
const NEW: TalkState = { view: null, id: null, way: null, first: false, at: 'main', since: 0, own: '', line: '', ticks: [], skip: [], seen: null, away: null, kept: null };
/** Left open for so long, it is closed. */
const FRESH_MS = 30 * 60_000;

const [useTalkState, put] = sharedStore<TalkState>('lt-talk', (x) => {
  const t = { ...NEW, ...(typeof x === 'object' ? x : {}) } as TalkState;
  return t.view && Date.now() - t.since > FRESH_MS ? { ...NEW, seen: t.seen, away: t.away, kept: t.kept } : t;
});
export { useTalkState };
export const changeTalk = (patch: Partial<TalkState>): void => put(patch);
export function openTalk(view: TalkView, at: Where, more: Partial<TalkState> = {}): void {
  const { seen, away, kept, id } = useTalkState.getState();
  put({ ...NEW, seen, away, kept, id, view, at, since: Date.now(), ...more });
}
export function closeTalk(): void {
  const { seen, away, kept } = useTalkState.getState();
  put({ ...NEW, seen, away, kept });
}

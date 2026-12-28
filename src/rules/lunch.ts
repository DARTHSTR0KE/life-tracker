// Lunch is on every day at its usual time (My day). Moved, made longer or taken off it is so for that
// day only: the day's fact `lunch`, "13:00/60" or "off" (docs/FEATURE-ROUND-4.md § 1).
import { LUNCH_MIN } from './scene';

export interface Lunch {
  at: string;
  min: number;
}
/** What a day has for lunch; null: none. */
export type Lunches = (day: string) => Lunch | null;
export const LUNCH_OFF = 'off';
export const lunchFact = (l: Lunch | null): string => (l ? `${l.at}/${l.min}` : LUNCH_OFF);

export function lunchOn(usual: string | null, fact: string | null | undefined): Lunch | null {
  if (fact === LUNCH_OFF) return null;
  const m = /^(\d{2}:\d{2})\/(\d{1,3})$/.exec(fact ?? '');
  if (m) return { at: m[1], min: Number(m[2]) || LUNCH_MIN };
  return usual ? { at: usual, min: LUNCH_MIN } : null;
}
/** `facts`: what he changed, by day. */
export const lunches = (usual: string | null, facts: Readonly<Record<string, string>> = {}): Lunches => (day) => lunchOn(usual, facts[day]);

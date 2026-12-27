// "Only my own things", on this device: until when it is on. Never synced (docs/FEATURE-ROUND-3.md § 9).
import { createContext, useContext } from 'react';
import { create } from 'zustand';
import { endsAt, stillHidden, type OnlyMine } from '../rules/onlyMine';
import { partnerName } from '../rules/partner';
import { addDays, dayKey } from '../rules/day';
import { getSettings, now } from './base';
import { hoursOf } from './settings';

const KEY = 'lt-only-mine';
/** The big window is out of sight: then the pop-up may bring everything back by itself. */
const OUT = 'lt-only-mine-out';
const ms = () => now().getTime();
const stored = (): number | null => Number(localStorage.getItem(KEY)) || null;
const store = (key: string, value: string | null) => (value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value));

export const useOnlyMine = create<{ until: number | null }>()(() => {
  const until = stored();
  return { until: stillHidden(until, ms(), ms()) ? until : null };
});
/** What the laptop makes for the phone comes in both versions, whatever this device shows (LiveBridge.tsx). */
export const HiddenAs = createContext<boolean | null>(null);
export function useHidden(): boolean {
  const as = useContext(HiddenAs);
  const on = useOnlyMine((s) => s.until !== null);
  return as ?? on;
}
export const isHidden = (): boolean => useOnlyMine.getState().until !== null;

function set(until: number | null): void {
  store(KEY, until === null ? null : String(until));
  useOnlyMine.setState({ until });
}
/** When he gets up next. */
async function nextWake(): Promise<number> {
  const { wake } = hoursOf(await getSettings());
  const today = dayKey(now(), 0);
  const at = (day: string) => Date.parse(`${day}T${wake}:00+05:30`);
  return at(today) > ms() ? at(today) : at(addDays(today, 1));
}
/** On for that long, or off. Says until when. */
export async function hideFor(mode: OnlyMine): Promise<number | null> {
  const until = endsAt(mode, ms(), mode === 'tomorrow' ? await nextWake() : 0);
  set(until);
  return until;
}

/** Comes back when the app is opened again after its time, never while someone looks at it. */
export function watchOnlyMine(popUp: boolean): () => void {
  if (!popUp && stored() && !isHidden()) store(KEY, null);
  const look = () => {
    const seen = document.visibilityState === 'visible';
    if (!popUp) store(OUT, seen ? null : '1');
    if (!seen || (popUp && !localStorage.getItem(OUT))) return;
    if (isHidden() && !stillHidden(useOnlyMine.getState().until, ms(), ms())) set(null);
  };
  // The pop-up follows the big window, and the other way round.
  const other = (e: StorageEvent) => e.key === KEY && useOnlyMine.setState({ until: stored() });
  if (!popUp) look();
  document.addEventListener('visibilitychange', look);
  window.addEventListener('storage', other);
  return () => {
    document.removeEventListener('visibilitychange', look);
    window.removeEventListener('storage', other);
  };
}

/** The partner's name while it is hidden, else null. */
export async function hiddenName(): Promise<string | null> {
  return isHidden() ? partnerName((await getSettings()).partnerName) : null;
}

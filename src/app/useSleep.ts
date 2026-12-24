import { useEffect } from 'react';
import { getSettings, now } from '../data/base';
import { noteAsleep } from '../data/factsRepo';
import { useSettings } from '../data/hooks';
import { hoursOf } from '../data/settings';
import { sleepSessions } from '../platform/health';
import { addDays, dayStart } from '../rules/day';
import { nightOf, sleepStart } from '../rules/dayFacts';

/** So many nights back: the watch may hand them over late. */
const NIGHTS = 3;
const EVERY_MS = 60 * 60_000;

/** When the last nights began, from Health Connect. Nothing there changes nothing. */
export async function readSleep(read = sleepSessions): Promise<void> {
  const my = hoursOf(await getSettings());
  const tonight = nightOf(now(), my);
  const first = addDays(tonight, -NIGHTS);
  const sessions = await read(dayStart(first, 0), now());
  for (let i = 1; i <= NIGHTS; i++) {
    const day = addDays(tonight, -i);
    const start = sleepStart(sessions, day, my);
    if (start !== null) await noteAsleep(new Date(start), 'health', day);
  }
}

/** On open and on resume, at most once an hour, when he switched it on. */
export function useSleep(): void {
  const { sleepFromWatch } = useSettings();
  useEffect(() => {
    if (!sleepFromWatch) return;
    let last = 0;
    const seen = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < EVERY_MS) return;
      last = Date.now();
      void readSleep().catch(() => undefined);
    };
    seen();
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, [sleepFromWatch]);
}

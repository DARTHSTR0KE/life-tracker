import { useEffect, useState } from 'react';
import { useNow, useSettings, useTodayKey } from '../data/hooks';
import { CUTE_MOMENT_MS, cuteMomentNow, type CuteMoment } from '../rules/cuteMoments';
import type { World } from './useWorld';

const OWN_SCENE: readonly World['activity'][] = ['date', 'ready', 'movie', 'movie_apart', 'plan'];
const KEY = 'lt-cute-moments';
function shownOn(day: string): number {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { day?: string; n?: number };
    return v.day === day ? (v.n ?? 0) : 0;
  } catch {
    return 0;
  }
}
function markShown(day: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ day, n: shownOn(day) + 1 }));
  } catch {
    /* fine: it may show once more */
  }
}

export const MOMENT_WORDS: Record<CuteMoment, string> = {
  highfive: 'High five!',
  selfie: 'Selfie time',
  dance: 'A little dance',
  flower: 'A flower for you',
  peekaboo: 'Peek-a-boo',
  twirl: 'A little twirl',
};

/** Now and then Ar drops by on Today for a few seconds. Null the rest of the time. */
export function useCuteMoment(i: { dateDay: boolean; movieNight: boolean; blocked: boolean; habitsDone: number; world: Pick<World, 'activity' | 'plan'> }): { moment: CuteMoment | null; skip: () => void } {
  const settings = useSettings();
  const day = useTodayKey();
  const now = useNow(60_000);
  const [moment, setMoment] = useState<CuteMoment | null>(null);
  // A plan, a date or a trip has the scene: they are already out together, or he is away.
  const owned = !!i.world.plan || OWN_SCENE.includes(i.world.activity);
  const next = moment
    ? null
    : cuteMomentNow({
        day,
        now,
        enabled: settings.cuteMoments,
        partnerSet: settings.partnerName.trim().length > 0,
        dateDay: i.dateDay,
        movieNight: i.movieNight,
        quiet: settings.quietHours,
        reminderShowing: i.blocked || owned,
        shownToday: shownOn(day),
        habitsDone: i.habitsDone,
      });
  useEffect(() => {
    if (!next || document.visibilityState !== 'visible') return;
    markShown(day);
    setMoment(next);
  }, [next, day]);
  useEffect(() => {
    if (!moment) return;
    const id = setTimeout(() => setMoment(null), CUTE_MOMENT_MS);
    return () => clearTimeout(id);
  }, [moment]);
  return { moment: owned ? null : moment, skip: () => setMoment(null) };
}

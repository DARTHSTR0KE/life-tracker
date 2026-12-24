import { useEffect } from 'react';
import { dayKey, istClock } from '../rules/day';
import { eveningOf } from '../rules/myDay';
import { startAtMidnight } from '../data/myDayRepo';
import { seedSpecialDays } from '../data/specialDaysRepo';
import { ensureSeeded, getSettings, now } from '../data/base';
import { settleDays } from '../data/habitsRepo';
import { ruleOf } from '../data/settings';
import { noteWorld } from '../data/factsRepo';
import { followSavedTheme } from '../data/theme';
import { useThemeStore } from '../theme/themeStore';
import { useSettings } from '../data/hooks';
import { useFeedback } from './feedback';

const MORNING_KEY = 'lt-last-open-day';

function lastOpenDay(): string | null {
  try {
    return localStorage.getItem(MORNING_KEY);
  } catch {
    return null;
  }
}

function setLastOpenDay(day: string): void {
  try {
    localStorage.setItem(MORNING_KEY, day);
  } catch {
    /* ignore */
  }
}

/** Seed on first run, close ended days on open/resume and every minute, show the first-open line. */
export function useBoot(): void {
  const report = useFeedback((s) => s.report);
  const showMoment = useFeedback((s) => s.showMoment);

  // The world of the day (docs/DATA-MODEL.md, day_facts): whenever the app or the pop-up comes to the
  // front, and when he changes it. One that changes out of sight is not a world he was in.
  useEffect(() => {
    const seen = () => document.visibilityState === 'visible' && void noteWorld(useThemeStore.getState().theme);
    const off = useThemeStore.subscribe((s, was) => void (s.theme !== was.theme && seen()));
    window.addEventListener('focus', seen);
    return () => {
      off();
      window.removeEventListener('focus', seen);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async (firstOpenCheck: boolean) => {
      await ensureSeeded();
      if (firstOpenCheck) {
        await followSavedTheme();
        if (document.visibilityState === 'visible') await noteWorld(useThemeStore.getState().theme);
      }
      await seedSpecialDays();
      await startAtMidnight();
      const out = await settleDays();
      if (cancelled) return;
      report({ ...out, moment: null });
      if (!firstOpenCheck) return;
      const s = await getSettings();
      // The new date has begun at 00:10, but his morning has not.
      const evening = eveningOf(now(), ruleOf(s), s.myDay);
      if (lastOpenDay() === evening) return;
      setLastOpenDay(evening);
      const { hour, minute } = istClock(now());
      const late = hour * 60 + minute >= 22 * 60 + 30 || evening < dayKey(now(), ruleOf(s));
      showMoment(out.moment === 'miss' ? 'miss' : late ? 'late' : 'morning');
    };
    void run(true);
    const onVisible = () => document.visibilityState === 'visible' && void run(true);
    document.addEventListener('visibilitychange', onVisible);
    const id = setInterval(() => void run(false), 60_000);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(id);
    };
  }, [report, showMoment]);

  // The theme is saved when you pick one (data/theme.ts), never from here: a new install must not
  // stamp its own look as your latest choice. One switched on another device arrives by sync.
  const settings = useSettings();
  useEffect(() => {
    document.documentElement.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
  }, [settings.reduceMotion]);
}

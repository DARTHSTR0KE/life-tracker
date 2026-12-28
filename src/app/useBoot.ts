import { useEffect } from 'react';
import { startAtMidnight } from '../data/myDayRepo';
import { seedSpecialDays } from '../data/specialDaysRepo';
import { ensureSeeded } from '../data/base';
import { guessChapters } from '../data/seriesRepo';
import { settleDays } from '../data/habitsRepo';
import { payBackDoubleXp } from '../data/shopRepo';
import { tuckOld } from '../data/tuckRepo';
import { noteWorld } from '../data/factsRepo';
import { watchOnlyMine } from '../data/onlyMine';
import { checkChapters } from '../platform/comicSearch';
import { isPanelWindow } from '../platform/desktop';
import { followSavedTheme } from '../data/theme';
import { useThemeStore } from '../theme/themeStore';
import { useSettings } from '../data/hooks';
import { useFeedback } from './feedback';

/** Seed on first run, close ended days on open/resume and every minute. */
export function useBoot(): void {
  const report = useFeedback((s) => s.report);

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

  // "Only my own things" ends when the app comes back after its time, never while he looks at it.
  useEffect(() => watchOnlyMine(isPanelWindow()), []);

  useEffect(() => {
    let cancelled = false;
    const run = async (opened: boolean) => {
      await ensureSeeded();
      if (opened) {
        await followSavedTheme();
        if (document.visibilityState === 'visible') await noteWorld(useThemeStore.getState().theme);
      }
      await seedSpecialDays();
      await startAtMidnight();
      const out = await settleDays();
      await payBackDoubleXp();
      await tuckOld();
      if (cancelled) return;
      report(out);
      // New chapters: asked for only when he looks, and the pop-up leaves it to the app.
      if (opened && !isPanelWindow() && document.visibilityState === 'visible') await checkChapters();
      else await guessChapters();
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
  }, [report]);

  // The theme is saved when you pick one (data/theme.ts), never from here: a new install must not
  // stamp its own look as your latest choice. One switched on another device arrives by sync.
  const settings = useSettings();
  useEffect(() => {
    document.documentElement.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
  }, [settings.reduceMotion]);
}

import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { db, ME } from '../data/db';
import { dayKey, istClock } from '../rules/day';
import { ensureSeeded, getSettings, now, updateSettings } from '../data/base';
import { settleDays } from '../data/habitsRepo';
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

  useEffect(() => {
    let cancelled = false;
    const run = async (firstOpenCheck: boolean) => {
      await ensureSeeded();
      const out = await settleDays();
      if (cancelled) return;
      report({ ...out, moment: null });
      if (!firstOpenCheck) return;
      const { rolloverMin } = await getSettings();
      const today = dayKey(now(), rolloverMin);
      if (lastOpenDay() === today) return;
      setLastOpenDay(today);
      const { hour, minute } = istClock(now());
      const late = hour * 60 + minute >= 22 * 60 + 30 || hour * 60 + minute < rolloverMin;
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

  // Keep the saved settings in step with the theme and apply Reduce motion.
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const settings = useSettings();
  // A theme switched on another device arrives through sync: follow it. Only reacts to the
  // stored value changing (not to local theme taps, which the next effect saves).
  const savedTheme = useLiveQuery(async () => (await db.profiles.get(ME))?.settings.theme, []);
  useEffect(() => {
    if (savedTheme && savedTheme !== useThemeStore.getState().theme) setTheme(savedTheme);
  }, [savedTheme, setTheme]);
  useEffect(() => {
    void getSettings().then(async (s) => {
      if (s.theme !== theme) await updateSettings({ theme });
    });
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
  }, [settings.reduceMotion]);
}

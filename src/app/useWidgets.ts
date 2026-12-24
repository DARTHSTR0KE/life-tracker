import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef } from 'react';
import { now } from '../data/base';
import { db } from '../data/db';
import { useActiveFocus, useAllSteps, useCalendarEvents, useCalendarSkips, useCurrentBook, useEventPlans, useHabitDay, useLastPagesAt, useNow, usePlans, useRunningSession, useSettings, useSpecialDays, useTasks, useTodayKey, useTargets } from '../data/hooks';
import { ruleOf } from '../data/settings';
import { partnerName } from '../rules/partner';
import { applyWidgetActions } from '../data/widgetActions';
import { buildWidgetSnapshot } from '../rules/widgets';
import { clearWidgetActions, pendingWidgetActions, saveWidgetSnapshot } from '../platform/widgets';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { widgetPalette } from '../theme/widgetPalette';
import { useEvening } from './useEvening';
import { useFeedback } from './feedback';

/**
 * Keeps the home-screen widgets in step with the app (Android only): a new snapshot whenever
 * the data changes (and every 15 minutes), and the widgets' Done taps applied on open and resume.
 */
export function useWidgets() {
  const report = useFeedback((s) => s.report);
  const busy = useRef(false);

  // Widget taps: applied through the repositories (rules engine + ledger), then cleared.
  useEffect(() => {
    const apply = async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        const actions = await pendingWidgetActions();
        if (!actions.length) return;
        const { handled, outcome } = await applyWidgetActions(actions);
        await clearWidgetActions(handled);
        if (outcome.xp || outcome.pts || outcome.unlocked.length) report(outcome);
      } finally {
        busy.current = false;
      }
    };
    void apply();
    const onVisible = () => document.visibilityState === 'visible' && void apply();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [report]);

  const settings = useSettings();
  const day = useTodayKey();
  const row = useHabitDay(day);
  const targets = useTargets(day);
  const tasks = useTasks();
  const steps = useAllSteps();
  const book = useCurrentBook();
  const focus = useActiveFocus();
  const running = useRunningSession();
  const lastPagesAt = useLastPagesAt(day);
  const game = useLiveQuery(() => db.games.where('status').equals('playing').filter((g) => !g.deleted_at).first(), []);
  const theme = useThemeStore((s) => s.theme);
  const v = useVocab();
  const tick = useNow(15 * 60_000);
  const specialDays = useSpecialDays();
  const plans = usePlans();
  const events = useEventPlans();
  const calendar = useCalendarEvents();
  const calendarSkip = useCalendarSkips();
  const evening = useEvening();

  const snapshot = useMemo(
    () =>
      buildWidgetSnapshot({
        theme,
        palette: widgetPalette(theme),
        v,
        now: now(),
        day,
        rolloverMin: ruleOf(settings),
        targets,
        quietHours: settings.quietHours,
        myDay: settings.myDay,
        goodnightDay: settings.goodnightDay,
        nowPin: settings.nowPin,
        habits: row ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 },
        tasks,
        steps,
        book: book ?? null,
        game: game ?? null,
        focus: focus ?? null,
        gameRunning: !!running,
        lastPagesAt,
        specialDays,
        plans,
        events,
        calendar,
        calendarSkip,
        evening,
        hideTitles: settings.calendar.hideTitles,
        ended: settings.liveEnded,
        partner: partnerName(settings.partnerName),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme, v, day, settings, targets, row, tasks, steps, book, game, focus, running, lastPagesAt, tick, specialDays, plans, events, calendar, calendarSkip, evening],
  );

  // Debounced: a burst of edits redraws the widgets once.
  useEffect(() => {
    const id = setTimeout(() => void saveWidgetSnapshot(snapshot), 800);
    return () => clearTimeout(id);
  }, [snapshot]);
}

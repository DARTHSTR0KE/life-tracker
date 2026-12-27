import { useEffect, useMemo, useRef } from 'react';
import { now } from '../data/base';
import { useActiveFocus, useAllSteps, useCalendarEvents, useCalendarSkips, useHabitDay, useLastPagesAt, useNow, usePlans, useRunningSession, useSettings, useSpecialDays, useTasks, useTodayKey, useTargets } from '../data/hooks';
import { clockOf, ruleOf } from '../data/settings';
import { partnerName } from '../rules/partner';
import { useHidden } from '../data/onlyMine';
import { applyWidgetActions } from '../data/widgetActions';
import { buildWidgetSnapshot } from '../rules/widgets';
import { clearWidgetActions, onWidgetAction, pendingWidgetActions, saveWidgetSnapshot } from '../platform/widgets';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { widgetPalette } from '../theme/widgetPalette';
import { useEvening } from './useEvening';
import { useNotes } from './useNotes';
import { useRemote } from './useRemote';
import { clockScene } from '../rules/remote';
import { useDay } from './useDay';
import { useLastFun } from './usePictureNow';
import { useFeedback } from './feedback';

/** What the day says about its picture. */
function useDaySays() {
  const { unplanned, route, settings, passed, plans, calendar, clock } = useDay();
  return { running: clock, gone: passed, mine: plans, events: calendar, unplanned, allDone: route.done.length > 0 && route.left === 0, lunch: settings.myDay ? settings.lunch : null };
}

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
    // An answer on a notification or the watch while the app is still in memory: done at once.
    const off = onWidgetAction(() => void apply());
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      off();
    };
  }, [report]);

  const settings = useSettings();
  const day = useTodayKey();
  const row = useHabitDay(day);
  const targets = useTargets(day);
  const tasks = useTasks();
  const steps = useAllSteps();
  const focus = useActiveFocus();
  const running = useRunningSession();
  const lastPagesAt = useLastPagesAt(day);
  const { unplanned, allDone, lunch, gone, mine, events, running: timer } = useDaySays();
  const lastFun = useLastFun();
  const theme = useThemeStore((s) => s.theme);
  const v = useVocab();
  const tick = useNow(15 * 60_000);
  const specialDays = useSpecialDays();
  const plans = usePlans();
  const calendar = useCalendarEvents();
  const calendarSkip = useCalendarSkips();
  const evening = useEvening();
  const onlyMine = useHidden();
  const { notes, asks, clock } = useNotes();
  const remote = useRemote();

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
        light: settings.light,
        lunch,
        unplanned,
        allDone,
        lastFun,
        focus: focus ?? null,
        gameRunning: !!running,
        clock: clockScene(timer, plans, partnerName(settings.partnerName)),
        lastPagesAt,
        specialDays,
        // The one that goes on longer than it says is already in the day's own.
        plans: plans.map((p) => mine.find((x) => x.id === p.id) ?? p),
        events,
        gone,
        calendar,
        calendarSkip,
        evening,
        notes,
        watchWorld: settings.watch.world,
        watchAsks: asks,
        watchClock: clock,
        round: clockOf(settings),
        remote,
        hideTitles: settings.calendar.hideTitles,
        ended: settings.liveEnded,
        partner: partnerName(settings.partnerName),
        onlyMine,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme, v, day, settings, targets, row, tasks, steps, unplanned, allDone, lunch, lastFun, focus, running, lastPagesAt, tick, specialDays, plans, mine, gone, events, calendar, calendarSkip, evening, notes, asks, clock, onlyMine, remote, timer],
  );

  // Debounced: a burst of edits redraws the widgets once.
  useEffect(() => {
    const id = setTimeout(() => void saveWidgetSnapshot(snapshot), 800);
    return () => clearTimeout(id);
  }, [snapshot]);
}

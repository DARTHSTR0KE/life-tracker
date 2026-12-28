// Everything the phone's widgets, reminders and watch need, as one snapshot. The phone keeps it for itself
// (useWidgets.ts); the laptop makes the same one for a phone whose app is closed (LiveBridge.tsx).
import { useCallback } from 'react';
import { now } from '../data/base';
import { useActiveFocus, useAllSteps, useCalendarEvents, useCalendarSkips, useEventFacts, useHabitDay, useLastPagesAt, useNow, usePlans, useRunningSession, useSettings, useSpecialDays, useTasks, useTodayKey, useTargets } from '../data/hooks';
import { useHidden } from '../data/onlyMine';
import { clockOf, ruleOf } from '../data/settings';
import { wasThere } from '../rules/meetings';
import { partnerName } from '../rules/partner';
import { clockScene } from '../rules/remote';
import { buildWidgetSnapshot, type WidgetSnapshot } from '../rules/widgets';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { widgetPalette } from '../theme/widgetPalette';
import { useDay } from './useDay';
import { useEvening } from './useEvening';
import { useNotes } from './useNotes';
import { useLastFun } from './usePictureNow';
import { useRemote } from './useRemote';

/** What the day says about its picture. */
function useDaySays() {
  const { unplanned, route, lunchAt, passed, plans, calendar, clock } = useDay();
  return { running: clock, gone: passed, mine: plans, events: calendar, unplanned, allDone: route.done.length > 0 && route.left === 0, lunch: lunchAt };
}

/**
 * How to make the snapshot, not the snapshot itself. One change comes in as many small answers from the
 * database, each with a redraw: made every time, it kept the phone busy for seconds after every start.
 * Whoever wants it waits until all is quiet, and makes it once.
 */
export function useSnapshot(): () => WidgetSnapshot {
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
  const facts = useEventFacts();
  const calendarSkip = useCalendarSkips();
  const evening = useEvening(false);
  const onlyMine = useHidden();
  const notesNow = useNotes();
  const remoteNow = useRemote();

  return useCallback(
    () => {
      const { notes, asks, clock } = notesNow();
      return buildWidgetSnapshot({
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
        there: (e) => wasThere(e, facts),
        evening,
        notes,
        watchWorld: settings.watch.world,
        watchAsks: asks,
        watchClock: clock,
        round: clockOf(settings),
        remote: remoteNow(),
        hideTitles: settings.calendar.hideTitles,
        ended: settings.liveEnded,
        partner: partnerName(settings.partnerName),
        onlyMine,
        clockCard: settings.remind.clock,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme, v, day, settings, targets, row, tasks, steps, unplanned, allDone, lunch, lastFun, focus, running, lastPagesAt, tick, specialDays, plans, mine, gone, events, calendar, calendarSkip, facts, evening, notesNow, onlyMine, remoteNow, timer],
  );
}

import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef } from 'react';
import { linesFor, momentLines } from '../content/messages';
import { now } from '../data/base';
import { db } from '../data/db';
import { useActiveFocus, useAllSteps, useBalances, useCurrentBook, useHabitDay, useNow, useSettings, useSpecialDays, useStreakInfo, useTasks, useTodayKey } from '../data/hooks';
import { partnerName } from '../rules/partner';
import { applyWidgetActions } from '../data/widgetActions';
import { buildWidgetSnapshot } from '../rules/widgets';
import { clearWidgetActions, pendingWidgetActions, saveWidgetSnapshot } from '../platform/widgets';
import { LAYOUT } from '../theme/layout';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { widgetPalette } from '../theme/widgetPalette';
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
  const tasks = useTasks();
  const steps = useAllSteps();
  const { streak } = useStreakInfo(day);
  const { xp, pts } = useBalances();
  const book = useCurrentBook();
  const focus = useActiveFocus();
  const game = useLiveQuery(() => db.games.where('status').equals('playing').filter((g) => !g.deleted_at).first(), []);
  const records = useLiveQuery(async () => (await db.habit_days.toArray()).filter((d) => d.status !== 'open').map((d) => ({ day: d.day, status: d.status })), [], []);
  const theme = useThemeStore((s) => s.theme);
  const v = useVocab();
  const tick = useNow(15 * 60_000);
  const specialDays = useSpecialDays();

  const snapshot = useMemo(
    () =>
      buildWidgetSnapshot({
        theme,
        look: LAYOUT[theme].look,
        palette: widgetPalette(theme),
        v,
        now: now(),
        day,
        targets: settings.targets,
        quietHours: settings.quietHours,
        nowPin: settings.nowPin,
        habits: row ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 },
        streak,
        xp,
        pts,
        tasks,
        steps,
        book: book ?? null,
        game: game ?? null,
        records,
        focus: focus ? { id: focus.id, started_at: focus.started_at, planned_min: focus.planned_min, title: focus.title } : null,
        special: { days: specialDays, partner: partnerName(settings.partnerName) },
        lines: { morning: linesFor(theme, 'morning'), nudge: linesFor(theme, 'nudge'), full: linesFor(theme, 'full_day'), quiet: momentLines(theme, 'quiet') },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme, v, day, settings, row, streak, xp, pts, tasks, steps, book, game, records, focus, tick, specialDays],
  );

  // Debounced: a burst of edits redraws the widgets once.
  useEffect(() => {
    const id = setTimeout(() => void saveWidgetSnapshot(snapshot), 800);
    return () => clearTimeout(id);
  }, [snapshot]);
}

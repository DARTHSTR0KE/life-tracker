import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { linesFor } from '../content/messages';
import { getSettings, now, today } from '../data/base';
import { db } from '../data/db';
import { applyHealthSteps } from '../data/habitsRepo';
import { useAllSteps, useHabitDay, useNow, useSettings, useSpecialDays, useStreakInfo, useTasks, useTodayKey } from '../data/hooks';
import { RULES } from '../rules/config';
import { readingDue, stepsRange } from '../rules/health';
import { habitCompletion } from '../rules/habits';
import { planDay, planReminders } from '../rules/notify';
import { flagsFor, movieNightPause, titleOn } from '../rules/specialDays';
import { partnerName } from '../rules/partner';
import { PANEL_HABIT_ORDER, pinnedTask, tasksInNextOrder } from '../rules/panel';
import { firstOpenStep } from '../rules/steps';
import { backgroundReading, healthStatus, readTodaySteps, requestHealthAccess, scheduleBackgroundSteps } from '../platform/health';
import { isAndroid, routeFromDeepLink } from '../platform/native';
import { pausedUntil } from '../platform/nudgeLog';
import { useStepsCheck } from '../platform/stepsCheck';
import { notificationPermission, onNotificationTap, requestNotificationPermission, reschedule } from '../platform/notifications';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { useFeedback } from './feedback';
import { useWidgets } from './useWidgets';

/**
 * The Android app's glue (Capacitor). Renders nothing; does nothing outside Android.
 * - Deep links (`lifetracker://capture`, …) and notification taps open the right screen.
 * - The hardware back button goes back, or leaves the app from Today.
 * - Steps from Health Connect: on open, on resume and every 15 min while open; a background job
 *   reads them every 15 min too, and its reading is applied on the next open or resume.
 * - The local notification schedule (src/rules/notify.ts) is rebuilt whenever its inputs change.
 * - First run: asks once for notifications, then for Steps in Health Connect.
 */
export function NativeBridge() {
  if (!isAndroid()) return null;
  return <AndroidBridge />;
}

/** The later of two pauses (ms), or null. */
const maxPause = (a: number | null, b: number | null) => (a == null ? b : b == null ? a : Math.max(a, b));

const FIRST_RUN_KEY = 'lt-android-permissions-asked';

/** Special days (Phase 7) plug in here; until then there are none to remind about. */

function AndroidBridge() {
  const navigate = useNavigate();
  useAppLinks(navigate);
  useFirstRunPermissions();
  useHealthSteps();
  useNotificationSchedule();
  useWidgets();
  return null;
}

function useAppLinks(navigate: (to: string) => void) {
  useEffect(() => {
    const offs: (() => void)[] = [];
    let cancelled = false;
    const go = (url: string) => {
      const route = routeFromDeepLink(url);
      if (route) navigate(route);
    };
    void import('@capacitor/app').then(async ({ App }) => {
      const launch = await App.getLaunchUrl();
      if (launch?.url && !cancelled) go(launch.url);
      const a = await App.addListener('appUrlOpen', (e) => go(e.url));
      const b = await App.addListener('backButton', (e) => {
        const atHome = location.hash === '' || location.hash === '#/' || location.hash === '#';
        if (e.canGoBack && !atHome) history.back();
        else void App.minimizeApp();
      });
      if (cancelled) {
        void a.remove();
        void b.remove();
      } else offs.push(() => void a.remove(), () => void b.remove());
    });
    offs.push(onNotificationTap((route) => navigate(route)));
    return () => {
      cancelled = true;
      offs.forEach((off) => off());
    };
  }, [navigate]);
}

function useFirstRunPermissions() {
  useEffect(() => {
    try {
      if (localStorage.getItem(FIRST_RUN_KEY)) return;
      localStorage.setItem(FIRST_RUN_KEY, '1');
    } catch {
      return;
    }
    void (async () => {
      if ((await notificationPermission()) === 'prompt') await requestNotificationPermission();
      const h = await healthStatus();
      if (h.kind === 'denied') await requestHealthAccess();
    })();
  }, []);
}

function useHealthSteps() {
  const report = useFeedback((s) => s.report);
  const record = useStepsCheck((s) => s.record);
  const lastRead = useRef<number | null>(null);
  const busy = useRef(false);
  const tick = useNow(60_000);

  const read = async (force: boolean) => {
    if (busy.current) return;
    const t = now();
    if (!force && !readingDue(lastRead.current, t.getTime())) return;
    busy.current = true;
    try {
      const status = await healthStatus();
      if (status.kind !== 'granted') {
        record(t, status.kind, null);
        return;
      }
      const { rolloverMin } = await getSettings();
      const day = await today();
      await scheduleBackgroundSteps(rolloverMin, RULES.health.refreshMin);
      // A reading the background job took while the app was closed (applied first, never lowers).
      const bg = await backgroundReading(stepsRange(day, t).start.getTime());
      if (bg) report(await applyHealthSteps(bg.steps, new Date(bg.readAt)));
      const reading = await readTodaySteps(day, t);
      record(t, status.kind, reading);
      if (reading.steps !== null) {
        report(await applyHealthSteps(reading.steps, t));
        lastRead.current = t.getTime();
      }
    } finally {
      busy.current = false;
    }
  };

  // On open, and every minute check whether 15 minutes have passed.
  useEffect(() => {
    void read(lastRead.current === null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  // On resume (the WebView becomes visible again): read straight away.
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && void read(true);
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

function useNotificationSchedule() {
  const settings = useSettings();
  const day = useTodayKey();
  const row = useHabitDay(day);
  const tasks = useTasks();
  const steps = useAllSteps();
  const { streak } = useStreakInfo(day);
  const gameRunning = useLiveQuery(async () => (await db.game_sessions.filter((s) => !s.deleted_at && !s.ended_at).count()) > 0, [], false);
  const theme = useThemeStore((s) => s.theme);
  const v = useVocab();
  // Rebuild at least every 15 minutes (so past nudges drop off and "paused" ends).
  const tick = useNow(15 * 60_000);
  const specialDays = useSpecialDays();

  const plan = useMemo(() => {
    const t = now().getTime();
    const partner = partnerName(settings.partnerName);
    const habits = row ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 };
    const done = habitCompletion(habits, settings.targets);
    const nextHabitId = PANEL_HABIT_ORDER.find((h) => !done[h]);
    const pinned = pinnedTask(settings.nowPin, tasks);
    const topWork = pinned?.list === 'work' ? pinned : tasksInNextOrder(tasks, 'work')[0];
    const topWorkTitle = topWork ? (firstOpenStep(steps, topWork.id)?.title ?? topWork.title) : null;
    const nudges = linesFor(theme, 'nudge');
    const mornings = linesFor(theme, 'morning');
    const late = linesFor(theme, 'late');
    const dayNo = Number(day.replace(/-/g, ''));
    const fill = (s: string) => s.replace(/\{streak\}/g, String(streak));
    const daily = planDay({
      now: t,
      day,
      rolloverMin: settings.rolloverMin,
      style: settings.nudgeStyle,
      workHours: settings.workHours,
      quiet: settings.quietHours,
      pausedUntil: maxPause(pausedUntil(), movieNightPause(specialDays, t)),
      quietDay: flagsFor(specialDays, day).dateDay,
      habitsDone: Object.values(done).filter(Boolean).length,
      topWorkTask: topWorkTitle,
      nextHabit: nextHabitId ? v.habitShort[nextHabitId] : null,
      gameRunning,
      text: {
        appName: v.characterName,
        morning: fill(mornings[dayNo % Math.max(1, mornings.length)] ?? ''),
        nudge: (i) => fill(nudges[(dayNo + i) % Math.max(1, nudges.length)] ?? '{task}'),
        bedtime: late[dayNo % Math.max(1, late.length)] ?? '',
      },
    });
    const reminders = planReminders({
      now: t,
      days: specialDays,
      quiet: settings.quietHours,
      pausedUntil: movieNightPause(specialDays, t),
      text: {
        partnerName: partner,
        when: (d) => (d === 0 ? 'Today.' : d === 1 ? 'Tomorrow.' : `In ${d} days.`),
        title: (d, date) => titleOn(d, date, partner),
      },
    });
    return [...daily, ...reminders].sort((a, b) => a.at - b.at);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, day, row, tasks, steps, streak, gameRunning, theme, v, tick, specialDays]);

  // Debounced: a burst of edits rebuilds the schedule once.
  useEffect(() => {
    const id = setTimeout(() => void reschedule(plan).catch(() => undefined), 1500);
    return () => clearTimeout(id);
  }, [plan]);
}

import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { linesFor } from '../content/messages';
import { getSettings, now, today } from '../data/base';
import { refreshCalendar } from '../data/calendarSync';
import { db } from '../data/db';
import { applyHealthSteps } from '../data/habitsRepo';
import { useAllSteps, useHabitDay, useLastNight, useNow, usePlans, useSettings, useSpecialDays, useStreakInfo, useTasks, useTodayKey, useTargets } from '../data/hooks';
import { RULES } from '../rules/config';
import { habitCompletion, type HabitTargets } from '../rules/habits';
import { planDay, planLeaving, planReminders } from '../rules/notify';
import { noNudgeSpans } from '../rules/planTime';
import { lastNight } from '../rules/myDay';
import { flagsFor, movieNightPause, titleOn } from '../rules/specialDays';
import { partnerName } from '../rules/partner';
import { PANEL_HABIT_ORDER, pinnedTask, tasksInNextOrder } from '../rules/panel';
import { firstOpenStep } from '../rules/steps';
import { backgroundReading, healthStatus, readTodaySteps, scheduleBackgroundSteps } from '../platform/health';
import { onCalendarChanged } from '../platform/calendar';
import { isAndroid } from '../platform/native';
import { useSync } from '../data/sync/syncStore';
import { pausedUntil } from '../platform/nudgeLog';
import { useStepsCheck } from '../platform/stepsCheck';
import { createStepsReader } from '../platform/stepsReader';
import { reschedule } from '../platform/notifications';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { useEvening } from './useEvening';
import { useFeedback } from './feedback';
import { useAppLinks } from './useAppLinks';
import { useFirstRunPermissions } from './useFirstRunPermissions';
import { useSleep } from './useSleep';
import { useWidgets } from './useWidgets';
import { bedtimeAt, ruleOf, workOf } from '../data/settings';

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


function AndroidBridge() {
  const navigate = useNavigate();
  useAppLinks(navigate);
  useFirstRunPermissions();
  useHealthSteps();
  useSleep();
  useNotificationSchedule();
  useWidgets();
  usePhoneCalendar();
  return null;
}

/** The phone's calendars: read on open, on resume, every 15 minutes, when they change, and when a plan or its settings do. */
function usePhoneCalendar() {
  const tick = useNow(15 * 60_000);
  const plans = usePlans();
  const { calendar } = useSettings();
  const email = useSync((s) => s.email);
  const wanted = JSON.stringify(calendar);
  useEffect(() => {
    // A burst of edits is one read.
    const id = setTimeout(() => void refreshCalendar(), 1200);
    return () => clearTimeout(id);
  }, [tick, plans, wanted, email]);
  useEffect(() => {
    const seen = () => document.visibilityState === 'visible' && void refreshCalendar();
    document.addEventListener('visibilitychange', seen);
    const off = onCalendarChanged(() => void refreshCalendar());
    return () => {
      document.removeEventListener('visibilitychange', seen);
      off();
    };
  }, []);
}

function useHealthSteps() {
  const report = useFeedback((s) => s.report);
  const record = useStepsCheck((s) => s.record);
  const tick = useNow(60_000);
  const reader = useMemo(
    () =>
      createStepsReader({
        now,
        status: healthStatus,
        rolloverMin: async () => ruleOf(await getSettings()),
        day: today,
        night: async () => {
          const s = await getSettings();
          return lastNight(now(), ruleOf(s), s.myDay);
        },
        schedule: (rule) => scheduleBackgroundSteps(rule, RULES.health.refreshMin),
        background: backgroundReading,
        read: readTodaySteps,
        apply: applyHealthSteps,
        report: (o) => report(o),
        record: (t, kind, r) => record(t, kind, r),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const read = (force: boolean) => reader.read(force);

  // On open, and every minute check whether 15 minutes have passed.
  useEffect(() => {
    void read(reader.lastRead === null);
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
  const targets = useTargets(day);
  const night = useLastNight();
  const nightRow = useHabitDay(night ?? '');
  const nightTargets = useTargets(night ?? day);
  const tasks = useTasks();
  const steps = useAllSteps();
  const { streak } = useStreakInfo(day);
  const gameRunning = useLiveQuery(async () => (await db.game_sessions.filter((s) => !s.deleted_at && !s.ended_at).count()) > 0, [], false);
  const theme = useThemeStore((s) => s.theme);
  const v = useVocab();
  // Rebuild at least every 15 minutes (so past nudges drop off and "paused" ends).
  const tick = useNow(15 * 60_000);
  const specialDays = useSpecialDays();
  const plans = usePlans();
  const evening = useEvening();

  const plan = useMemo(() => {
    const t = now().getTime();
    const partner = partnerName(settings.partnerName);
    const habitsOf = (r: typeof row, targets: HabitTargets) => {
      const done = habitCompletion(r ?? { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 }, targets);
      const next = PANEL_HABIT_ORDER.find((h) => !done[h]);
      return { habitsDone: Object.values(done).filter(Boolean).length, nextHabit: next ? v.habitShort[next] : null };
    };
    const pinned = pinnedTask(settings.nowPin, tasks);
    const topWork = pinned?.list === 'work' ? pinned : tasksInNextOrder(tasks, 'work', day)[0];
    const topWorkTitle = topWork ? (firstOpenStep(steps, topWork.id)?.title ?? topWork.title) : null;
    const nudges = linesFor(theme, 'nudge');
    const mornings = linesFor(theme, 'morning');
    const late = linesFor(theme, 'late');
    const dayNo = Number(day.replace(/-/g, ''));
    const fill = (s: string) => s.replace(/\{streak\}/g, String(streak));
    const daily = planDay({
      now: t,
      day,
      rolloverMin: ruleOf(settings),
      style: settings.nudgeStyle,
      workHours: workOf(settings),
      bedtime: settings.remind.bedtime ? bedtimeAt(settings) : null,
      quiet: settings.quietHours,
      pausedUntil: maxPause(pausedUntil(), movieNightPause(specialDays, t)),
      quietDay: flagsFor(specialDays, day).dateDay,
      noNudge: noNudgeSpans(plans, t, ruleOf(settings)),
      evening,
      night: night ? { day: night, quietDay: flagsFor(specialDays, night).dateDay, ...habitsOf(nightRow, nightTargets) } : null,
      ...habitsOf(row, targets),
      topWorkTask: topWorkTitle,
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
      days: settings.remind.special ? specialDays : [],
      quiet: settings.quietHours,
      pausedUntil: movieNightPause(specialDays, t),
      text: {
        partnerName: partner,
        when: (d) => (d === 0 ? 'Today.' : d === 1 ? 'Tomorrow.' : `In ${d} days.`),
        title: (d, date) => titleOn(d, date, partner),
      },
    });
    const leaving = settings.remind.plans ? planLeaving(plans, t, ruleOf(settings)) : [];
    return [...daily, ...reminders, ...leaving].sort((a, b) => a.at - b.at);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, day, row, targets, night, nightRow, nightTargets, tasks, steps, streak, gameRunning, theme, v, tick, specialDays, plans, evening]);

  // Debounced: a burst of edits rebuilds the schedule once.
  useEffect(() => {
    const id = setTimeout(() => void reschedule(plan).catch(() => undefined), 1500);
    return () => clearTimeout(id);
  }, [plan]);
}

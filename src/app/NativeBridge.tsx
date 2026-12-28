import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSettings, now, today } from '../data/base';
import { refreshCalendar } from '../data/calendarSync';
import { applyHealthSteps } from '../data/habitsRepo';
import { useNow, usePlans, useSettings } from '../data/hooks';
import { RULES } from '../rules/config';
import { lastNight } from '../rules/myDay';
import { backgroundReading, healthStatus, readTodaySteps, scheduleBackgroundSteps } from '../platform/health';
import { onCalendarChanged } from '../platform/calendar';
import { isAndroid } from '../platform/native';
import { useSync } from '../data/sync/syncStore';
import { useStepsCheck } from '../platform/stepsCheck';
import { createStepsReader } from '../platform/stepsReader';
import { dropOldNotifications } from '../platform/notifications';
import { useFeedback } from './feedback';
import { useAppLinks } from './useAppLinks';
import { useLivePhone } from './useLivePhone';
import { useReachOnce } from './settings/reach';
import { useFirstRunPermissions } from './useFirstRunPermissions';
import { useSleep } from './useSleep';
import { useWidgets } from './useWidgets';
import { ruleOf } from '../data/settings';

/**
 * The Android app's glue (Capacitor). Renders nothing; does nothing outside Android.
 * - Deep links (`lifetracker://capture`, …), also from widgets and notifications, open the right screen.
 * - The hardware back button goes back, or leaves the app from Today.
 * - Steps from Health Connect: on open, on resume and every 15 min while open; a background job
 *   reads them every 15 min too, and its reading is applied on the next open or resume.
 * - The notifications ahead (useNotes.ts) go to the phone with the widget snapshot; it rings by itself.
 * - First run: asks once for notifications, then for Steps in Health Connect.
 */
export function NativeBridge() {
  if (!isAndroid()) return null;
  return <AndroidBridge />;
}


function AndroidBridge() {
  const navigate = useNavigate();
  useAppLinks(navigate);
  useFirstRunPermissions();
  useReachOnce();
  useHealthSteps();
  useSleep();
  useEffect(() => void dropOldNotifications().catch(() => undefined), []);
  useWidgets();
  useLivePhone();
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

// What is going on right now, for the scenes: what Ro is doing, day or night, which secrets are out.
import { useEffect, useMemo, useState } from 'react';
import type { Plan, SpecialDay } from '../data/db';
import { useActiveFocus, useEventPlans, useLastPagesAt, useNow, usePlans, useRunningSession, useSecrets, useSettings, useSpecialDays, useStreakInfo, useTasks, useTodayKey } from '../data/hooks';
import { dayFrom, dayKey, istClock, minuteOfDay } from '../rules/day';
import { clearedBySix, todayTasks } from '../rules/route';
import type { PlanMoment } from '../rules/planTime';
import { isNightOutside, liveDay, nowScene, outForSecret, type Activity } from '../rules/scene';
import { briefcaseSpot, hatOfWeek, secretsOut } from '../rules/secrets';
import { weekStart } from '../rules/time';
import { useThemeStore } from '../theme/themeStore';
import { ruleOf } from '../data/settings';

export interface World {
  activity: Activity;
  live: SpecialDay | null;
  night: boolean;
  out: ReadonlySet<string>;
  hat: number;
  spot: number;
  /** The plan that has the scene, when the activity is 'plan'. */
  plan: PlanMoment<Plan> | null;
}

/** He hangs upside down this long after a task finished on its last day. */
const HANG_MIN = 10;
/** The spider comes down after this long without a touch. */
const SPIDER_MS = 12_000;

export function useWorld(): World {
  const theme = useThemeStore((s) => s.theme);
  const settings = useSettings();
  const now = useNow(30_000);
  const day = useTodayKey();
  const specialDays = useSpecialDays();
  // A calendar event has the scene only while it is on.
  const [own, events] = [usePlans(), useEventPlans()];
  const plans = useMemo(() => (events.length ? [...own, ...events] : own), [own, events]);
  const focus = useActiveFocus();
  const game = useRunningSession();
  const tasks = useTasks();
  const { streak, best, doneCount } = useStreakInfo(day);
  const lastPagesAt = useLastPagesAt(day);
  const found = useSecrets();
  const paused = usePaused(theme === 'skyline');

  const { hour, minute } = istClock(now);
  const clockMin = hour * 60 + minute;
  const scene = nowScene({ now, plans, rolloverMin: ruleOf(settings), specialDays, goodnightDay: settings.goodnightDay, quiet: settings.quietHours, myDay: settings.myDay, focusRunning: !!focus, gameRunning: !!game, lastPagesAt });
  const live = liveDay(specialDays, now, ruleOf(settings), settings.myDay);

  const codes = useMemo(() => {
    const done = tasks.filter((t) => t.status === 'done' && t.completed_at && dayKey(t.completed_at, ruleOf(settings)) === day).sort((a, b) => a.completed_at!.localeCompare(b.completed_at!));
    const last = done.at(-1);
    const week = weekStart(day);
    const out = secretsOut({
      theme,
      day,
      weekStart: week,
      clockMin,
      clearedBySix: clearedBySix(todayTasks(tasks, day).length, done.map((t) => { const c = istClock(t.completed_at!); return minuteOfDay(c.hour * 60 + c.minute, dayFrom(day, ruleOf(settings))); })),
      doneOnLastDay: !!last && last.due_date === day && now.getTime() - Date.parse(last.completed_at!) < HANG_MIN * 60_000,
      bestToday: doneCount >= 3 && streak >= 3 && streak >= best,
      dateDay: specialDays.some((d) => d.kind === 'date_day' && d.date === day),
      hardestFirst: done[0]?.quadrant === 1,
    });
    return [...out].join(' ');
  }, [tasks, day, theme, clockMin, streak, best, doneCount, specialDays, settings, now]);

  // Same set, same object: the scene is only redrawn when something in it changes.
  const out = useMemo(() => new Set([...codes.split(' ').filter(Boolean), ...(paused ? ['thread_spider'] : [])]), [codes, paused]);
  const week = weekStart(day);
  return { activity: outForSecret(scene, out, found) ? 'walk' : scene.activity, live, night: isNightOutside(clockMin), out, hat: hatOfWeek(week), spot: briefcaseSpot(week), plan: scene.plan as World['plan'] };
}

/** True once nothing was touched for a while; stays so until you leave the screen. */
function usePaused(on: boolean): boolean {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!on || paused) return;
    let id = setTimeout(() => setPaused(true), SPIDER_MS);
    const again = () => {
      clearTimeout(id);
      id = setTimeout(() => setPaused(true), SPIDER_MS);
    };
    window.addEventListener('pointerdown', again);
    return () => {
      clearTimeout(id);
      window.removeEventListener('pointerdown', again);
    };
  }, [on, paused]);
  return on && paused;
}

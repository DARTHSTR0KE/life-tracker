// Everything about today that Today, the laptop, the floating panel and Focus share.
import { useMemo } from 'react';
import { useActiveFocus, useAllSteps, useNow, usePlans, useSettings, useSpecialDays, useTasks, useTodayKey } from '../data/hooks';
import { ruleOf, hoursOf } from '../data/settings';
import { dayFrom, dayKey, istClock, minuteOfDay } from '../rules/day';
import { isWorkDay, wrapUpNow } from '../rules/myDay';
import { plansOn } from '../rules/plans';
import { aboutTime, dayRoute, minToHm, minutesLeft, wrapUpTime, type RouteEvent } from '../rules/route';
import { onDate, titleOn } from '../rules/specialDays';
import { orderedSteps } from '../rules/steps';
import { partnerName } from '../rules/partner';

export function useDay() {
  const day = useTodayKey();
  const now = useNow(30_000);
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const tasks = useTasks();
  const steps = useAllSteps();
  const plans = usePlans();
  const specialDays = useSpecialDays();
  const focus = useActiveFocus();
  const { hour, minute } = istClock(now);
  const clockMin = hour * 60 + minute;
  const rule = ruleOf(settings);
  const from = dayFrom(day, rule);
  const hours = hoursOf(settings);

  const special = useMemo(() => {
    const on = onDate(specialDays, day);
    return {
      dateDay: on.find((d) => d.kind === 'date_day') ?? null,
      movie: on.find((d) => d.kind === 'movie_night') ?? null,
      others: on.filter((d) => d.kind !== 'date_day' && d.kind !== 'movie_night'),
    };
  }, [specialDays, day]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const route = useMemo(() => {
    const { dateDay, movie } = special;
    const events: RouteEvent[] = [
      // A date day is its plan; without one, the day itself.
      ...(dateDay ? (dateDay.plan.length ? dateDay.plan.map((p) => ({ id: `${dateDay.id}:${p.id}`, kind: 'date' as const, title: p.place ? `${p.title}, ${p.place}` : p.title, time: p.time })) : [{ id: dateDay.id, kind: 'date' as const, title: titleOn(dateDay, day, partner), time: dateDay.time }]) : []),
      ...(movie ? [{ id: movie.id, kind: 'movie' as const, title: movie.film ? `Movie night, ${movie.film}` : movie.apart ? 'Movie night, apart' : 'Movie night', time: movie.time }] : []),
      ...plansOn(plans, day).map((p) => ({ id: p.id, kind: 'plan' as const, title: p.place ? `${p.title}, ${p.place}` : p.title, time: p.start_date === day ? p.time : null })),
    ];
    const doneToday = tasks.filter((t) => t.status === 'done' && t.completed_at && dayKey(t.completed_at, rule) === day).sort((a, b) => a.completed_at!.localeCompare(b.completed_at!));
    // On a date day work is out of sight: the route is the date (docs/SPEC.md "Special days").
    return dayRoute({ tasks: dateDay ? [] : tasks, steps, events, today: day, nowId: dateDay ? null : (focus?.task_id ?? settings.nowPin?.taskId ?? null), doneToday, nowMin: Math.floor(clockMin / 5) * 5, from });
  }, [Math.floor(clockMin / 5), tasks, steps, plans, special, day, partner, focus?.task_id, settings.nowPin?.taskId, rule]);

  const nowSteps = route.now ? orderedSteps(steps, route.now.id) : [];
  const step = nowSteps.find((s) => !s.done) ?? null;
  const running = focus && route.now && focus.task_id === route.now.id ? focus : null;
  const until = useMemo(() => {
    if (!route.now) return null;
    if (running) return clockOf(Date.parse(running.started_at) + running.planned_min * 60_000);
    if (route.now.plan_day !== day || !route.now.plan_time) return null;
    const len = route.now.estimate_min ?? minutesLeft(route.now, steps);
    const end = len ? minuteOfDay(route.now.plan_time, from) + len : 0;
    return end > minuteOfDay(clockMin, from) ? minToHm(end) : null;
  }, [route.now, running, steps, day, clockMin, from]);

  return {
    day,
    now,
    clockMin,
    /** The clock counted from the day's midnight: 00:30 is 1470 while it is still tonight. */
    dayMin: minuteOfDay(clockMin, from),
    /** When this day started, in minutes after midnight. */
    from,
    hours,
    /** No work today (weekends). */
    off: !!settings.myDay && !isWorkDay(day, hours),
    wrapUp: settings.myDay ? wrapUpNow(now, hours, rule) : wrapUpTime(clockMin, from),
    settings,
    partner,
    tasks,
    steps,
    route,
    ...special,
    focus,
    /** The Now task: its steps, the open one, its timer and when it ends. */
    nowSteps,
    step,
    running,
    until,
    left: route.left,
    summary: special.dateDay ? 'Work can wait today' : route.left ? [`${route.left} left`, aboutTime(route.leftMin)].filter(Boolean).join(', ') : route.done.length ? 'All done for today' : 'Nothing planned yet',
  };
}
export type Day = ReturnType<typeof useDay>;

const clockOf = (ms: number) => {
  const c = istClock(ms);
  return minToHm(c.hour * 60 + c.minute);
};

const LONG = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const parts = (day: string) => Object.fromEntries(LONG.formatToParts(new Date(`${day}T12:00:00Z`)).map((p) => [p.type, p.value]));
/** "Tuesday 22" */
export const shortDay = (day: string): string => `${parts(day).weekday} ${parts(day).day}`;
/** "Tuesday 22 December" */
export const fullDay = (day: string): string => `${shortDay(day)} ${parts(day).month}`;
/** "Sunday, 17:00" within the week, else as it is. */
export const shortWhen = (day: string, inDays: number, whole: string): string => (inDays > 1 && inDays < 7 ? whole.replace(fullDay(day), parts(day).weekday) : whole);
/** "22" and "Dec" */
export const dayAndMonth = (day: string): [string, string] => [String(Number(day.slice(8))), parts(day).month.slice(0, 3)];

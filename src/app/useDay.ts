// Everything about today that Today, the laptop, the floating panel and Focus share.
import { usePlanned } from './mentor/offer';
import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { factOf } from '../data/factsRepo';
import { longerOf } from '../data/noteActions';
import { useClock } from './useClock';
import { useActiveFocus, useAllSteps, useEventFacts, useEventPlans, useHelps, useLastNight, useLastStart, useLunches, useNow, usePlans, useSettings, useSpecialDays, useTasks, useTodayKey } from '../data/hooks';
import { useHidden } from '../data/onlyMine';
import { ruleOf, hoursOf, waitingOf } from '../data/settings';
import { addDays, dayFrom, dayKey, istClock, minuteOfDay, type DayRule } from '../rules/day';
import { dayPart, isWorkDay, lateUntil, wrapUpNow } from '../rules/myDay';
import { dayRoute, minToHm, minutesLeft, todayTasks, wrapUpTime, hmToMin, type RouteEvent, type RouteStop } from '../rules/route';
import type { Plan, SpecialDay, Task } from '../data/db';
import { kindOf } from '../rules/planKinds';
import { dayOff, goesOn, planMoment, plansOfDay, planSpan, shortName } from '../rules/planTime';
import { dayLineOf } from './plans/planText';
import { calendarNote } from '../rules/calendar';
import { countWords, isMeeting, wasThere } from '../rules/meetings';
import { ownHour } from '../rules/ownHour';
import { onDate, titleOn } from '../rules/specialDays';
import { orderedSteps } from '../rules/steps';
import { leftovers } from '../rules/tasks';
import { partnerName } from '../rules/partner';
import { isLunch, liveDay } from '../rules/scene';
import { doingNow, LUNCH } from '../rules/doing';

/** He has lunch on his day already, as a task, a plan or an event. */
const lunchToday = (tasks: readonly Task[], plans: readonly { title: string; start_date: string }[], day: string): boolean =>
  tasks.some((t) => t.plan_day === day && isLunch(t.title)) || plans.some((p) => p.start_date === day && isLunch(p.title));

export function useDay() {
  const day = useTodayKey();
  const now = useNow(30_000);
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const tasks = useTasks();
  const steps = useAllSteps();
  const passed = usePassed(settings.passed, day);
  const hidden = useHidden();
  const [allPlans, allEvents] = [usePlans(), useEventPlans()];
  const longer = useLongerToday(day);
  const plans = useMemo(() => allPlans.filter((p) => !passed.has(p.id)).map((p) => goesOn(p, longer)), [allPlans, passed, longer]);
  const specialDays = useSpecialDays();
  const helps = useHelps();
  const said = useEventFacts();
  const focus = useActiveFocus();
  const clock = useClock(now);
  const { hour, minute } = istClock(now);
  const clockMin = hour * 60 + minute;
  const rule = ruleOf(settings);
  const from = dayFrom(day, rule);
  const hours = hoursOf(settings);
  const night = useLastNight();
  const late = lateUntil(settings.myDay);

  const special = useMemo(() => {
    const on = onDate(specialDays, day);
    return {
      dateDay: on.find((d) => d.kind === 'date_day') ?? null,
      movie: on.find((d) => d.kind === 'movie_night') ?? null,
      others: on.filter((d) => d.kind !== 'date_day' && d.kind !== 'movie_night'),
    };
  }, [specialDays, day]);

  // The plan that has the day, and whether the tasks can wait for it.
  const moment = planMoment(plans, now, rule);
  const away = !special.dateDay && !!dayOff(plans, now, rule);
  const card = moment && moment.phase !== 'away' ? moment : null;
  // "One hour nobody gets" stands in his calendar on work days, where nothing else has the day.
  const mine = helps.hour && !special.dateDay && !away && (!settings.myDay || isWorkDay(day, hours)) ? helps.hour : null;
  const calendar = useMemo(() => [...allEvents, ...(mine ? [ownHour(day, mine)] : [])].filter((e) => !passed.has(e.id)).map((e) => goesOn(e, longer)), [allEvents, passed, longer, mine, day]);
  /** What he is done with: said with a button, or a meeting with its tick. */
  const over = useMemo(() => new Set([...passed, ...calendar.filter((p) => wasThere(p.cal, said)).map((p) => p.id)]), [passed, calendar, said]);
  const lunchAt = useLunches();
  /** Only once he has said his hours. */
  const wantsLunch = !!settings.myDay && !passed.has(LUNCH) && !lunchToday(tasks, [...plans, ...calendar], day);
  const lunch = wantsLunch ? lunchAt(day) : null;
  // The task that waits for him comes before anything new.
  const waits = waitingOf(settings, night ? [day, night] : [day]);
  const waiting = waits ? (tasks.find((t) => t.id === waits.taskId && t.status === 'open') ?? null) : null;
  const cardId = card?.plan.id ?? null;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const route = useMemo(() => {
    const { dateDay, movie } = special;
    const events = [...eventsOn({ day, dateDay, movie, plans, calendar, partner, rule, cardId, late, hidden, said }), ...(lunch && !dateDay && !away ? [{ id: LUNCH, kind: 'lunch' as const, title: 'Lunch', time: lunch.at }] : [])];
    const doneToday = tasks.filter((t) => t.status === 'done' && t.completed_at && dayKey(t.completed_at, rule) === day).sort((a, b) => a.completed_at!.localeCompare(b.completed_at!));
    // On a date day work is out of sight: the route is the date (docs/SPEC.md "Special days"). In the
    // night before it, what he planned for tonight is still there.
    const tonight = night ? tasks.filter((t) => t.plan_day === day && t.plan_time && hmToMin(t.plan_time) < late) : [];
    return dayRoute({ tasks: dateDay ? tonight : away ? tasks.filter((t) => t.id === focus?.task_id) : tasks, steps, events, today: day, nowId: dateDay && !night ? null : (focus?.task_id ?? waiting?.id ?? (away ? null : settings.nowPin?.taskId) ?? null), doneToday, nowMin: Math.floor(clockMin / 5) * 5, from });
  }, [Math.floor(clockMin / 5), tasks, steps, plans, calendar, special, day, partner, focus?.task_id, settings.nowPin?.taskId, rule, cardId, away, night, late, lunch, said, waiting?.id]);
  // Tonight still, by his hours: what has a time after midnight, on the next date. It is not part of
  // today's numbers, and once it is midnight it is simply on the list.
  const afterMidnight = useMemo((): RouteStop<Task>[] => {
    if (!late || night) return [];
    const next = addDays(day, 1);
    const on = onDate(specialDays, next);
    const dateDay = on.find((d) => d.kind === 'date_day') ?? null;
    const events = eventsOn({ day: next, dateDay, movie: on.find((d) => d.kind === 'movie_night') ?? null, plans, calendar, partner, rule, cardId, late: 0, hidden, said });
    const mine = tasks.filter((t) => t.status === 'open' && t.plan_day === next && t.plan_time);
    return [...events.map((e) => ({ ...e, task: null })), ...mine.map((t) => ({ id: t.id, kind: 'task' as const, title: t.title, time: t.plan_time!, task: t }))]
      .filter((s) => s.time && hmToMin(s.time) < late)
      .map((s) => ({ ...s, late: true }))
      .sort((a, b) => a.time!.localeCompare(b.time!));
  }, [late, night, day, specialDays, plans, calendar, tasks, partner, rule, cardId, said]);
  // On a trip, at a wedding or comic con the tasks stay in sight, below.
  const aside = away ? todayTasks(tasks, day).filter((t) => t.id !== focus?.task_id) : [];

  // From earlier days: apart, and out of sight on a date day.
  const before = useMemo(() => (special.dateDay ? [] : leftovers(tasks, day).filter((t) => t.id !== route.now?.id)), [tasks, day, special.dateDay, route.now?.id]);

  const live = liveDay(specialDays, now, rule, settings.myDay);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const doing = useMemo(
    () =>
      doingNow({
        now: now.getTime(), day, from, dayMin: minuteOfDay(clockMin, from), lunch: special.dateDay || away ? null : lunch, plans, calendar: calendar.filter((p) => !over.has(p.id)), rule,
        live: live ? { id: live.id, kind: live.kind === 'date_day' ? 'date' : 'movie', title: titleOn(live, day, partner), from: Date.parse(live.started_at!), to: null } : null,
      }),
    [clockMin, day, from, special.dateDay, away, lunch, plans, calendar, over, rule, live, partner],
  );
  /** A work day in its hours, and nothing was chosen, started or finished yet. */
  const planned = usePlanned((s) => s.day);
  const started = useLastStart();
  const unplanned = planned !== day && !(started && dayKey(started, rule) === day) && !!settings.myDay && dayPart(now, hours) === 'work' && !special.dateDay && !away && !focus && !settings.focusPaused && !settings.nowPin && !route.done.length && !tasks.some((t) => t.plan_day === day && t.plan_time) && tasks.some((t) => t.status === 'open');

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

  const [sleep, wake] = [hmToMin(hours.sleep), hmToMin(hours.wake)];
  return {
    day,
    now,
    clockMin,
    /** What a typed time can mean: from now until he sleeps, else from when he wakes. */
    up: { now: clockMin, to: sleep > clockMin ? sleep : sleep + 1440, wake },
    /** Yesterday, between midnight and his sleep time, else null. */
    night,
    /** The day his evening belongs to: yesterday until he sleeps. */
    evening: night ?? day,
    /** Later tonight, with the next date. */
    afterMidnight,
    /** The clock counted from the day's midnight: 00:30 is 1470 while it is still tonight. */
    dayMin: minuteOfDay(clockMin, from),
    /** When this day started, in minutes after midnight. */
    from,
    hours,
    lunch,
    lunchAt,
    /** His plans and calendar events, without what he is done with today. */
    plans,
    calendar,
    passed: over,
    /** No work today (weekends). */
    off: !!settings.myDay && !isWorkDay(day, hours),
    wrapUp: settings.myDay ? wrapUpNow(now, hours, settings.closeAt) : wrapUpTime(clockMin, from),
    settings,
    /** What the ideas he tries change (rules/tries.ts). */
    helps,
    partner,
    tasks,
    steps,
    route,
    /** The plan's card on Today; `moment` is also set while he is away. */
    card,
    moment,
    waits: aside,
    /** The one he left for another, with what its clock has left and where he was. */
    waiting: waiting && waits ? { ...waits, task: waiting } : null,
    /** A trip, a wedding: the tasks can wait. */
    away,
    /** He took lunch off today. */
    lunchOff: wantsLunch && !lunch && !!settings.lunch,
    /** Minutes of tonight that are on the next date. */
    late,
    /** What is on that is no task: lunch, a plan, a call. */
    doing,
    unplanned,
    /** "From before". */
    before,
    ...special,
    focus,
    /** What runs, a task or anything else, with its name. */
    clock,
    /** The Now task: its steps, the open one, its timer and when it ends. */
    nowSteps,
    step,
    running,
    until,
    /** "11 to do, 6 meetings". */
    count: { todo: route.left, meetings: route.meetings },
    summary: special.dateDay ? 'Work can wait today' : (moment && dayLineOf(moment, day, rule)) ? dayLineOf(moment, day, rule)! : away ? 'The rest can wait' : route.now && !route.left && !route.meetings ? 'One thing from before' : (countWords({ todo: route.left, meetings: route.meetings }, route.done.length + route.met.length > 0) ?? 'Nothing planned yet'),
  };
}
export type Day = ReturnType<typeof useDay>;

/** "30 more min" on a note, the watch or the laptop: what is on goes on until then. */
function useLongerToday(day: string) {
  const said = useLiveQuery(() => factOf(day, 'longer'), [day], null);
  return useMemo(() => longerOf(said), [said]);
}

const NOTHING_PASSED: ReadonlySet<string> = new Set();
/** What he pressed Done on today: lunch, plans, events. */
function usePassed(passed: { day: string; ids: string[] } | null, day: string): ReadonlySet<string> {
  const ids = passed?.day === day ? passed.ids.join(' ') : '';
  return useMemo(() => (ids ? new Set(ids.split(' ')) : NOTHING_PASSED), [ids]);
}

/** Everything of a date that is not a task. */
/** What a film night is called in his day; `hidden`: "Only my own things". */
export const filmTitle = (m: Pick<SpecialDay, 'title' | 'film' | 'apart'>, hidden: boolean): string =>
  hidden ? [m.title, m.film].filter(Boolean).join(', ') : m.film ? `Movie night, ${m.film}` : m.apart ? 'Movie night, apart' : 'Movie night';

function eventsOn(i: { day: string; dateDay: SpecialDay | null; movie: SpecialDay | null; plans: readonly Plan[]; calendar: ReturnType<typeof useEventPlans>; partner: string; rule: DayRule; cardId: string | null; late: number; hidden: boolean; said: ReadonlySet<string> }): RouteEvent[] {
  const { day, dateDay, movie, rule } = i;
  return [
    // A date day is its plan; without one, the day itself.
    ...(dateDay ? (dateDay.plan.length ? dateDay.plan.map((p) => ({ id: `${dateDay.id}:${p.id}`, kind: 'date' as const, title: p.place ? `${p.title}, ${p.place}` : p.title, time: p.time, late: !!p.time && hmToMin(p.time) < i.late })) : [{ id: dateDay.id, kind: 'date' as const, title: titleOn(dateDay, day, i.partner), time: dateDay.time }]) : []),
    ...(movie ? [{ id: movie.id, kind: 'movie' as const, title: filmTitle(movie, i.hidden), time: movie.time }] : []),
    ...plansOfDay(i.plans, day, rule).flatMap((p) => {
      const s = planSpan(p, rule);
      // In between, a trip is only the line under the date; on its last day it is the way home.
      if (kindOf(p) === 'trip' && s.first < day) return s.last === day && p.end_time ? [{ id: p.id, kind: 'plan' as const, title: `Home from ${shortName(p)}`, time: p.end_time }] : [];
      return p.id === i.cardId ? [] : [{ id: p.id, kind: 'plan' as const, title: p.place ? `${p.title}, ${p.place}` : p.title, time: s.first === day ? p.time : null }];
    }),
    // From the phone's calendar: they have no box and earn nothing.
    ...plansOfDay(i.calendar, day, rule).map((p) => ({ id: p.id, kind: 'event' as const, title: p.title, time: planSpan(p, rule).first === day ? p.time : null, note: calendarNote(p.cal), cal: true, ...(isMeeting(p.cal) && planSpan(p, rule).first === day ? { meeting: true, met: wasThere(p.cal, i.said) } : {}) })),
  ];
}

const clockOf = (ms: number) => {
  const c = istClock(ms);
  return minToHm(c.hour * 60 + c.minute);
};

const LONG = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const parts = (day: string) => Object.fromEntries(LONG.formatToParts(new Date(`${day}T12:00:00Z`)).map((p) => [p.type, p.value]));
/** "Tuesday 22" */
export const shortDay = (day: string): string => `${parts(day).weekday} ${parts(day).day}`;
/** "Thu 24 Dec" */
export const briefDay = (day: string): string => `${parts(day).weekday.slice(0, 3)} ${parts(day).day} ${parts(day).month.slice(0, 3)}`;
/** "Tuesday 22 December" */
export const fullDay = (day: string): string => `${shortDay(day)} ${parts(day).month}`;

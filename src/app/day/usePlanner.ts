// His day as the planner shows it (rules/planner.ts), and what he does to it: saved at once, with one Undo.
import { useCallback, useMemo, useRef, useState } from 'react';
import type { Task } from '../../data/db';
import { useEventFacts, useFocusSessions } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { savePlan, toTomorrow } from '../../data/plannerRepo';
import { ruleOf, stopOf } from '../../data/settings';
import { takeUp } from '../../data/tasksRepo';
import { clockOf } from '../../data/settings';
import { addDays, dayStart, istClock } from '../../rules/day';
import { LUNCH_MIN } from '../../rules/scene';
import { real } from '../../rules/mentor';
import { mentorTask, pastOfTasks } from '../../rules/mentorDay';
import { isMeeting, wasThere } from '../../rules/meetings';
import { kindOf, USUAL_LENGTH } from '../../rules/planKinds';
import { manyDays, plansOfDay, planSpan, type TimedPlan } from '../../rules/planTime';
import { changesOf, planDay, type DayPlanned, type PlanFixed, type PlanGroup, type PlannerTask, type PlanTask } from '../../rules/planner';
import { hmToMin, minutesLeft, taskView, todayTasks } from '../../rules/route';
import { titleOn } from '../../rules/specialDays';
import { isLeftover, sortBoxTasks } from '../../rules/tasks';
import { useFeedback } from '../feedback';
import { beforeLabel, dueLabel, whenBack } from '../taskLabels';
import { filmTitle, type Day } from '../useDay';
import { useHidden } from '../../data/onlyMine';
import { time12 } from '../../rules/clock12';

const MIN = 60_000;
/** A film night, and one stop of a date day that has no end. */
const FILM = 180;
const STOP = 60;
/** A trip or a whole day out is one block of this length: when it begins is what counts. */
const LONG = 60;

/** The planner's picture of the day. */
export function usePlanned(d: Day): DayPlanned {
  const sessions = useFocusSessions();
  const said = useEventFacts();
  const hidden = useHidden();
  return useMemo(() => {
    const { day, tasks, steps, settings } = d;
    const rule = ruleOf(settings);
    const zero = dayStart(day, 0).getTime();
    const minOf = (ms: number) => Math.round((ms - zero) / MIN);
    const past = pastOfTasks(tasks, sessions, d.now.getTime());
    const open = tasks.filter((t) => t.status !== 'done' && !isLeftover(t, day));
    const byView = (v: PlanGroup) => sortBoxTasks(open.filter((t) => taskView(t, day) === v));
    const tomorrow = addDays(day, 1);
    // On a date day work is out of sight; what he planned for the night before it is still there.
    const calm = !!d.dateDay;
    const today = calm ? d.route.later.flatMap((s) => (s.task && s.time ? [s.task] : [])) : todayTasks(tasks, day);
    const late = d.afterMidnight.flatMap((s) => (s.task ? [s.task] : []));
    const lateIds = new Set(late.map((t) => t.id));
    const row = (t: PlannerTask) => t as Task;
    const span = (p: TimedPlan & { id: string }): { from: number; len: number; way?: number } => {
      const s = planSpan(p, rule);
      const whole = manyDays(p) || (!p.end_time && USUAL_LENGTH[kindOf(p)] === null);
      const from = Math.max(0, minOf(s.from));
      const way = Math.round((s.from - s.leave) / MIN);
      return { from, len: Math.max(5, whole ? LONG : minOf(s.to) - from), ...(way > 0 && !p.left_at ? { way } : {}) };
    };
    // Today's, and those tonight that already have the next date.
    const near = <T extends TimedPlan & { id: string }>(ps: readonly T[]) => {
      const seen = new Set<string>();
      return [...plansOfDay(ps, day, rule), ...(d.late && !d.night ? plansOfDay(ps, tomorrow, rule).filter((p) => p.time && hmToMin(p.time) < d.late) : [])].filter((p) => !seen.has(p.id) && !!seen.add(p.id));
    };
    const startsHere = (p: TimedPlan) => !!p.time && planSpan(p, rule).to > dayStart(day, 0).getTime() && planSpan(p, rule).first >= day;
    const [plans, calendar] = [near(d.plans), near(d.calendar)];
    const dayBegins = d.dateDay?.time ?? d.dateDay?.plan.map((x) => x.time).filter(Boolean).sort()[0];
    const events: (Omit<PlanFixed, 'look'> & { way?: number })[] = [
      ...plans.filter(startsHere).map((p) => ({ id: p.id, title: p.title, ...span(p) })),
      ...calendar.filter(startsHere).map((p) => ({ id: p.id, title: p.title, ...span(p), ...(isMeeting(p.cal) ? { tick: wasThere(p.cal, said) ? ('met' as const) : ('open' as const) } : {}) })),
      ...(d.dateDay?.plan ?? []).filter((x) => x.time).map((x) => ({ id: `${d.dateDay!.id}:${x.id}`, title: x.title, from: hmToMin(x.time!), len: STOP, ...(x.time === dayBegins && d.dateDay!.travel_min ? { way: d.dateDay!.travel_min } : {}) })),
      ...(d.dateDay && !d.dateDay.plan.length && d.dateDay.time ? [{ id: d.dateDay.id, title: titleOn(d.dateDay, day, d.partner), from: hmToMin(d.dateDay.time), len: STOP, ...(d.dateDay.travel_min ? { way: d.dateDay.travel_min } : {}) }] : []),
      ...(d.movie?.time ? [{ id: d.movie.id, title: filmTitle(d.movie, hidden), from: hmToMin(d.movie.time), len: FILM }] : []),
    ];
    const done = d.route.done.map((t) => {
      const c = istClock(t.completed_at!);
      const len = Math.min(Math.max(5, t.actual_min || t.estimate_min || 15), c.hour * 60 + c.minute);
      return { id: t.id, title: t.title, from: c.hour * 60 + c.minute - len, len };
    });
    const runs = d.focus?.task_id ? { id: d.focus.task_id, title: d.focus.title, from: Math.max(0, minOf(Date.parse(d.focus.started_at))), to: minOf(Date.parse(d.focus.started_at)) + d.focus.planned_min } : null;
    return planDay({
      day, now: d.clockMin, sleep: hmToMin(d.hours.sleep) || 1440, wake: hmToMin(d.hours.wake), stop: stopOf(settings),
      today, late,
      week: calm ? [] : byView('week').filter((t) => !lateIds.has(t.id)),
      someday: calm ? [] : byView('someday'),
      events,
      allDay: [...plans, ...calendar].filter((p) => !startsHere(p)).map((p) => ({ id: p.id, title: p.title })),
      done, lunch: d.dateDay ? null : d.lunch, lunchOff: d.lunchOff && !d.dateDay ? LUNCH_MIN : null, runs,
      waits: d.waiting,
      // What has begun by the clock takes its whole length, as its card counts it.
      lenOf: (t) => (row(t).plan_day === day && row(t).plan_time && hmToMin(row(t).plan_time!) <= d.clockMin && row(t).estimate_min) || minutesLeft(row(t), steps),
      countOf: (t) => real(mentorTask(row(t), { today: day, steps, slips: [], order: 0, more: d.helps.more }), past),
      smallOf: (t, group) => {
        const x = row(t);
        if (x.hold_at && Date.parse(x.hold_at) > d.now.getTime()) return `Comes back at ${whenBack(x.hold_at, day)}`;
        if (group === 'week' && x.plan_day) return `${dueLabel(x.plan_day, day)}${x.plan_time ? `, ${time12(x.plan_time)}` : ''}`;
        return x.due_date && (group !== 'today' || x.due_date <= day) ? (x.due_date <= day ? 'Due today' : beforeLabel(x.due_date, day)) : '';
      },
    });
  }, [d, sessions, said, hidden]);
}

/** Saves what he changed. What he sees is there at once; it is written behind it, one after the other. */
export function usePlanner(d: Day) {
  const saved = usePlanned(d);
  const report = useFeedback((s) => s.report);
  const [held, setHeld] = useState<{ tasks: PlanTask[] } | null>(null);
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const plan = useMemo(() => (held ? { ...saved, tasks: held.tasks } : saved), [saved, held]);
  const { day } = saved;
  const behind = useCallback(async (work: () => Promise<void>, shown: { tasks: PlanTask[] }) => {
    setHeld(shown);
    line.current = line.current.then(work, work);
    await line.current;
    // The rows are read again a moment after they are written.
    setTimeout(() => setHeld((h) => (h === shown ? null : h)), 150);
  }, []);
  const change = useCallback((next: PlanTask[], say: string) => {
    const changes = changesOf(plan.tasks, next, day);
    if (!changes.tasks.length && changes.lunch === undefined) return;
    void behind(async () => {
      const undo = await savePlan(changes, day);
      if (say) report(NOTHING, { undo, text: say });
    }, { tasks: next });
  }, [plan.tasks, day, behind, report]);
  const tomorrow = useCallback((ids: readonly string[]) => void behind(async () => {
    const undo = await toTomorrow(ids, day);
    report(NOTHING, { undo, text: `${ids.length} moved to tomorrow` });
  }, { tasks: plan.tasks.filter((t) => !ids.includes(t.id)) }), [plan.tasks, day, behind, report]);
  return { plan, change, tomorrow };
}

/** "Take it up now", from anywhere, with Undo: what is on waits for him. */
export function useTakeUp(d: Day) {
  const report = useFeedback((s) => s.report);
  return useCallback(async (id: string) => {
    const t = d.tasks.find((x) => x.id === id);
    if (!t || d.focus?.task_id === id) return;
    const was = d.focus?.task_id ? d.focus.title : null;
    const undo = await takeUp(t, clockOf(d.settings));
    report(NOTHING, { undo, text: was ? `${t.title} is on. The other one waits` : `${t.title} is on` });
  }, [d.tasks, d.focus, d.settings, report]);
}

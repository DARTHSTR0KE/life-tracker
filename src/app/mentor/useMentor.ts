// His day as the mentor sees it: the tasks that ask for today, how much time there is, what it holds.
import { useMemo } from 'react';
import { useFocusSessions, useSlips } from '../../data/hooks';
import { clockOf, ruleOf } from '../../data/settings';
import { addDays, dayStart } from '../../rules/day';
import { holdTimes, isSmall, lead, room, type HoldTime, type MTask } from '../../rules/mentor';
import { isForToday, mentorDay, mentorTask, pastOfTasks } from '../../rules/mentorDay';
import { isWorkDay, shift } from '../../rules/myDay';
import { nextTime } from '../../rules/slips';
import { useThemeStore } from '../../theme/themeStore';
import { useDay } from '../useDay';
import { say12, time12 } from '../../rules/clock12';

export function useMentor() {
  const d = useDay();
  const world = useThemeStore((s) => s.theme);
  const sessions = useFocusSessions();
  const slips = useSlips();
  return useMemo(() => {
    const now = d.dayMin;
    const task = (t: (typeof d.tasks)[number], order = 0) => mentorTask(t, { today: d.day, steps: d.steps, slips, order, more: d.helps.more });
    const tasks = d.tasks.filter((t) => isForToday(t, d.day)).map(task);
    const day = mentorDay({ day: d.day, from: d.from, clockMin: d.clockMin, hours: d.hours, hasHours: !!d.settings.myDay, share: Math.min(d.settings.planPart, d.helps.planPart ?? 100) / 100, after: d.helps.afterEvent, lunch: d.lunch, events: [...d.plans, ...d.calendar], rule: ruleOf(d.settings) });
    const zero = dayStart(d.day, 0).getTime();
    /** The next morning, on the work day after this one: when it starts and what day that is. */
    const next = addDays(d.evening, 1);
    const startOf = (key: string) => (!d.settings.myDay || isWorkDay(key, d.hours) ? d.hours.work.start : shift(d.hours.wake, 60));
    const momentOf = (h: Pick<HoldTime, 'key' | 'at'>): Date => (h.key === 'tomorrow' ? new Date(dayStart(next, 0).getTime() + (Number(startOf(next).slice(0, 2)) * 60 + Number(startOf(next).slice(3))) * 60_000) : new Date(zero + h.at * 60_000));
    /** The day after this one; for work, the next work day. */
    const nextDay = (list: string) => {
      let key = next;
      if (d.settings.myDay && list === 'work' && d.hours.workDays.length) while (!isWorkDay(key, d.hours)) key = addDays(key, 1);
      return key;
    };
    const share = room(day, Math.max(now, day.start));
    const past = pastOfTasks(d.tasks, sessions, d.now.getTime());
    // The big ones that are done already: with "Two big things a day" they count.
    const bigDone = d.route.done.filter((t) => !isSmall({ ...task(t), est: t.estimate_min ?? 0 }, past)).length;
    const { helps } = d;
    const options = {
      maxBig: Math.max(0, helps.maxBig - (helps.maxBig < 3 ? bigDone : 0)),
      first: bigDone ? null : helps.first,
      smallFirst: !!helps.afterEvent && day.events.some((e) => now >= e.to && now < e.to + helps.afterEvent!),
    };
    return {
      d,
      world,
      now,
      day,
      tasks,
      task,
      past,
      /** Which one first, with everything he tries at the moment. `skip`: what he waved away; `not`: the one he is on. */
      lead: (skip: readonly string[] = [], not?: string) => lead(not ? tasks.filter((t: MTask) => t.id !== not) : tasks, share.plan, past, skip, options),
      /** "Two big things a day", and both are done: a third one is asked about first. */
      enoughBig: options.maxBig === 0,
      free: share.free,
      cap: share.plan,
      gaps: share.gaps,
      /** What it holds for him, the soonest first. */
      held: d.tasks.filter((t) => t.status === 'open' && t.hold_at).sort((a, b) => a.hold_at!.localeCompare(b.hold_at!)),
      holdTimes: holdTimes(now, day).map((h) => ({ ...h, moment: momentOf(h), clock: h.key === 'tomorrow' ? time12(startOf(next)) : say12(h.at) })),
      /** What the last slip of a task changes about its next start. */
      nextTime: (id: string) => nextTime(slips.filter((s) => s.task_id === id)),
      slips,
      nextDay,
      /** The short clock, in minutes. */
      clock: clockOf(d.settings),
    };
  }, [d, world, sessions, slips]);
}
export type Mentor = ReturnType<typeof useMentor>;

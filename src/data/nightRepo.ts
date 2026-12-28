// Closing a day: a time for what is left, what slipped is written down, and good night. The page
// "Close the day" and the moon on the watch (docs/FEATURE-WATCH-INPUT.md § 10) do the same.
import { gapsOn, type BusyInput } from '../rules/busy';
import { eventPlan, withoutPlans, withoutTasks } from '../rules/calendar';
import { addDays, dayKey, istClock } from '../rules/day';
import { order, real } from '../rules/mentor';
import { mentorTask, pastOfTasks } from '../rules/mentorDay';
import { eveningOf, isWorkDay } from '../rules/myDay';
import { namelessPlan } from '../rules/planKinds';
import { dayOff } from '../rules/planTime';
import { minutesLeft, todayTasks } from '../rules/route';
import { onDate } from '../rules/specialDays';
import { lunches } from '../rules/lunch';
import { forMe, seriesOf } from '../rules/meetings';
import { helpsOf } from '../rules/tries';
import { getSettings, now, updateSettings } from './base';
import { db, type Slip, type Task } from './db';
import { dropFact, factOf, noteAsleep, setFact, setHeart } from './factsRepo';
import { takeBack } from './mentorRepo';
import { hoursOf, ruleOf, workOf } from './settings';
import { closeDay, eveningSlip, mayAskWhy } from './slipsRepo';
import { planTask } from './tasksRepo';

export interface Moved {
  title: string;
  day: string;
  time: string | null;
}
const alive = <T extends { deleted_at?: string | null }>(r: T) => !r.deleted_at;

/** A time for what is left: the first free gaps of tomorrow, the most important first; work waits for a work day. */
export async function giveTimes(left: readonly Task[], eve: string, at: Date = now()): Promise<Moved[]> {
  const [settings, tasks, steps, plans, events, specialDays, tries, slips, sessions] = await Promise.all([
    getSettings(), db.tasks.filter(alive).toArray(), db.task_steps.filter(alive).toArray(), db.plans.filter(alive).toArray(), db.calendar_events.toArray(), db.special_days.filter(alive).toArray(), db.tries.toArray(), db.slips.filter(alive).toArray(), db.focus_sessions.filter(alive).toArray(),
  ]);
  const [hours, rule, helps] = [hoursOf(settings), ruleOf(settings), helpsOf(tries)];
  const today = dayKey(at, rule);
  const { hour, minute } = istClock(at);
  const said = new Set((await db.day_facts.where('kind').startsWith('notme:').toArray()).filter(alive).map((f) => f.kind as string));
  const shown = forMe(withoutTasks(withoutPlans(events.filter((e) => settings.calendar.show[e.calendar] !== false), plans), tasks), said, settings.notMine);
  const busy: BusyInput = { rule, hours, hasHours: !!settings.myDay, lunch: lunches(settings.myDay ? settings.lunch : null, Object.fromEntries((await db.day_facts.where('kind').equals('lunch').toArray()).filter(alive).map((f) => [f.day, f.value]))), hour: helps.hour, tasks, steps, plans: plans.map(namelessPlan), calendar: shown.map((e) => eventPlan(e, settings.calendar.scene, settings.travel[seriesOf(e)])), specialDays };
  const dayOf = (t: Task) => {
    let key = addDays(eve, 1);
    if (settings.myDay && t.list === 'work' && hours.workDays.length) while (!isWorkDay(key, hours)) key = addDays(key, 1);
    return key;
  };
  const past = pastOfTasks(tasks, sessions, at.getTime());
  const mine = (t: Task) => mentorTask(t, { today, steps, slips, order: 0, more: helps.more });
  const rows = order(left.map(mine), past).map((x) => left.find((t) => t.id === x.id)!);
  const moved: Moved[] = [];
  for (const day of [...new Set(rows.map(dayOf))]) {
    const of = rows.filter((t) => dayOf(t) === day);
    const times = gapsOn(busy, workOf(settings), day, of.map((t) => (minutesLeft(t, steps) ? real(mine(t), past) : null)), day === today ? hour * 60 + minute : 0);
    for (const [i, t] of of.entries()) {
      await planTask(t.id, day, times[i]);
      await takeBack(t.id);
      moved.push({ title: t.title, day, time: times[i] });
    }
  }
  return moved;
}

/** Everything that slipped is written down. The biggest of it comes back, when he may be asked about it. */
export async function slipToAsk(eve: string, since: string): Promise<Slip | null> {
  await closeDay(eve);
  const slip = await eveningSlip(eve, since);
  return slip && (await mayAskWhy(eve, true)) ? slip : null;
}

/** "Good night": he is asleep from now on, for all his devices. */
export async function sayGoodnight(eve: string, at: Date = now()): Promise<void> {
  await noteAsleep(at, 'goodnight');
  await updateSettings({ goodnightDay: eve });
}

/**
 * The moon on the watch: the same without the page. The one question about what slipped waits for the
 * morning, once (`slipOfNight`).
 */
export async function closeFromWatch(at: Date, heart: boolean): Promise<void> {
  const settings = await getSettings();
  const rule = ruleOf(settings);
  const eve = eveningOf(at, rule, settings.myDay);
  if (heart) await setHeart(eve, true);
  if (settings.goodnightDay === eve) return;
  const since = now().toISOString();
  const [tasks, plans, specialDays] = await Promise.all([db.tasks.filter(alive).toArray(), db.plans.filter(alive).toArray(), db.special_days.filter(alive).toArray()]);
  // On a day for both of them, or away, work was out of sight, and it stays so.
  const away = onDate(specialDays, eve).some((d) => d.kind === 'date_day') || !!dayOff(plans.map(namelessPlan), at, rule);
  const held = (t: Task) => !!t.hold_at && dayKey(t.hold_at) > eve && Date.parse(t.hold_at) > at.getTime();
  if (!away) await giveTimes(todayTasks(tasks, eve).filter((t) => !held(t)), eve, at);
  const slip = await slipToAsk(eve, since);
  if (slip) await setFact(eve, 'ask_later', slip.id);
  await sayGoodnight(eve, at);
}

/** What the watch left for the morning: the slip to ask about, until he looked at it or the day is over. */
export async function slipOfNight(day: string): Promise<Slip | null> {
  const id = await factOf(addDays(day, -1), 'ask_later');
  const slip = id ? await db.slips.get(id) : undefined;
  return slip && !slip.deleted_at && !slip.reason ? slip : null;
}
export const askedInMorning = (day: string): Promise<void> => dropFact(addDays(day, -1), 'ask_later');

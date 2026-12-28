// Saving "Add a plan": a day out for both and a movie night are special days, the rest are plans. When
// he changes who goes, the plan moves to the other table with everything on it.
import { isSpecial, leaveFor, type What } from '../rules/outing';
import { FRIENDS, PARTNER, type GoingBy, type PlanKind } from '../rules/planKinds';
import { sortPlan } from '../rules/specialDays';
import type { ReminderSpec } from '../rules/notify';
import type { Who } from '../rules/who';
import { getSettings, updateSettings } from './base';
import { db, type Plan, type PlanStop, type SpecialDay } from './db';
import { addPlan, deletePlan, restorePlan, updatePlan } from './plansRepo';
import { isHidden } from './onlyMine';
import { addSpecialDay, deleteSpecialDay, restoreSpecialDay, savePlan, updateSpecialDay } from './specialDaysRepo';

export interface OutingDraft {
  what: What;
  title: string;
  who: Who;
  /** A friend's name he typed, or null. */
  name: string | null;
  day: string;
  time: string | null;
  endDay: string | null;
  endTime: string | null;
  place: string | null;
  film: string | null;
  apart: boolean;
  /** Minutes on the way. */
  travel: number | null;
  /** Trips: when he leaves the house. */
  leave: string | null;
  goingBy: GoingBy | null;
  weekly: boolean;
  tickets: boolean | null;
  stops: PlanStop[];
  bag: Plan['bag'];
  calendar: string | null;
  /** Null: the usual ones (special days). */
  reminders: ReminderSpec[] | null;
}
export interface Saved {
  id: string;
  table: 'plan' | 'day';
}
const KIND: Record<What, PlanKind> = { cinema: 'movie', movie_night: 'other', dinner: 'dinner', day_out: 'day_out', trip: 'trip', show: 'show', wedding: 'wedding', comic_con: 'comic_con', friends: 'friends', gym: 'gym', other: 'other' };

export const kindFor = (what: What): PlanKind => KIND[what];
const withName = (d: OutingDraft) => (d.who === 'both' ? PARTNER : d.who === 'friends' ? d.name || FRIENDS : null);

export function planFields(d: OutingDraft) {
  const start = d.time ?? d.stops.find((s) => s.time)?.time ?? null;
  return {
    title: d.title, start_date: d.day, end_date: d.endDay, time: d.time, end_time: d.endTime, place: d.place, kind: KIND[d.what], going_by: d.goingBy,
    // Kept as a time too: the widgets, the watch and older apps read that.
    leave_at: d.travel && start ? leaveFor(start, d.travel) : d.leave,
    with_name: withName(d), who: d.who, repeat_weekly: d.weekly, bag: d.bag, calendar: d.calendar, travel_min: d.travel, stops: d.stops, tickets: d.tickets,
  };
}

export async function saveOuting(said: OutingDraft, old?: Saved & { calendarEvent?: string | null }, calendarEvent: string | null = null): Promise<Saved> {
  const d = { ...said, stops: sortPlan(said.stops) };
  const { whoFor } = await getSettings();
  // While only his own things show, "With others" is not what he usually says.
  if (whoFor[d.what] !== d.who && !isHidden()) await updateSettings({ whoFor: { ...whoFor, [d.what]: d.who } });
  const table = isSpecial(d.what, d.who) ? 'day' : 'plan';
  const same = old?.table === table;
  let id: string;
  if (table === 'plan') {
    if (same) await updatePlan((id = old.id), planFields(d));
    else {
      id = (await addPlan({ ...planFields(d), calendar_event: calendarEvent })).id;
    }
  } else {
    const kind: SpecialDay['kind'] = d.what === 'movie_night' ? 'movie_night' : 'date_day';
    const fields = { kind, title: d.title, time: d.time, with_name: d.who === 'friends' ? d.name || FRIENDS : null, film: d.film, reminders: d.reminders, apart: d.apart && d.who === 'both', who: d.who, travel_min: d.travel };
    if (same) {
      const cur = await db.special_days.get((id = old.id));
      // Hidden, the page didn't ask on which sofa.
      const apart = isHidden() && d.who === 'both' ? !!cur?.apart : fields.apart;
      await updateSpecialDay(id, { ...fields, apart, film: d.film?.trim() || null, ...(cur && !cur.repeat_yearly && cur.date !== d.day ? { date: d.day } : {}) });
      await savePlan(id, d.stops);
    } else id = (await addSpecialDay({ ...fields, date: d.day, plan: d.stops })).id;
  }
  if (old && !same) await (old.table === 'plan' ? deletePlan(old.id) : deleteSpecialDay(old.id));
  return { id, table };
}

/** Deletes it; returns Undo. */
export async function deleteOuting({ id, table }: Saved): Promise<() => Promise<void>> {
  if (table === 'plan') {
    await deletePlan(id);
    return () => restorePlan(id);
  }
  await deleteSpecialDay(id);
  return () => restoreSpecialDay(id);
}

export async function saveStops({ id, table }: Saved, stops: PlanStop[]): Promise<void> {
  if (table === 'day') return savePlan(id, stops);
  const p = await db.plans.get(id);
  if (!p) return;
  const sorted = sortPlan(stops);
  const start = p.time ?? sorted.find((s) => s.time)?.time;
  await updatePlan(id, { stops: sorted, ...(p.travel_min && start ? { leave_at: leaveFor(start, p.travel_min) } : {}) });
}
export async function tickStop(o: Saved & { stops: PlanStop[] }, stop: string): Promise<void> {
  await saveStops(o, o.stops.map((s) => (s.id === stop ? { ...s, done: !s.done } : s)));
}
export async function saveTravel({ id, table }: Saved, travel: number | null): Promise<void> {
  if (table === 'day') return updateSpecialDay(id, { travel_min: travel });
  const p = await db.plans.get(id);
  const start = p?.time ?? p?.stops?.find((s) => s.time)?.time;
  await updatePlan(id, { travel_min: travel, leave_at: travel && start ? leaveFor(start, travel) : null });
}
export const setTickets = (id: string, tickets: boolean) => updatePlan(id, { tickets });

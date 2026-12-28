// Plans (trips and events). Nothing here touches points, XP, streaks or the ledger.
import { newRow, now, touched } from './base';
import { db, type BagItem, type Plan } from './db';
import { hiddenName } from './onlyMine';
import { keepWords, plainPlan } from '../rules/onlyMine';

export type PlanFields = Pick<Plan, 'title' | 'start_date' | 'end_date' | 'time' | 'place' | 'kind' | 'going_by' | 'end_time' | 'leave_at' | 'with_name' | 'repeat_weekly' | 'bag' | 'calendar' | 'who' | 'travel_min' | 'stops' | 'tickets'>;
export type NewPlan = Pick<Plan, 'title' | 'start_date'> & Partial<PlanFields> & { calendar_event?: string | null };

/** Tidy the fields: an end before the start (or on it) means a one-day plan. */
function clean(p: NewPlan): PlanFields {
  const weekly = !!p.repeat_weekly;
  const end = !weekly && p.end_date && p.end_date > p.start_date ? p.end_date : null;
  return {
    title: p.title.trim() || 'Plan',
    start_date: p.start_date,
    end_date: end,
    time: p.time || null,
    place: p.place?.trim() || null,
    kind: p.kind ?? null,
    going_by: p.kind === 'trip' ? (p.going_by ?? null) : null,
    // A time to end at only means something after a start, or on the last day of a longer one.
    end_time: p.time || end ? p.end_time || null : null,
    leave_at: p.leave_at || null,
    with_name: p.with_name?.trim() || null,
    repeat_weekly: weekly,
    bag: p.bag ?? null,
    calendar: p.calendar ?? null,
    who: p.who ?? null,
    travel_min: p.travel_min || null,
    stops: p.stops?.length ? p.stops : null,
    tickets: p.tickets ?? null,
  };
}

export async function addPlan(p: NewPlan): Promise<Plan> {
  const row: Plan = { ...newRow(), ...clean(p), left_at: null, calendar_event: p.calendar_event ?? null };
  await db.plans.add(row);
  return row;
}

/** Changes a plan. What isn't given stays as it is. */
export async function updatePlan(id: string, p: Partial<NewPlan>): Promise<void> {
  const old = await db.plans.get(id);
  if (!old) return;
  const name = await hiddenName();
  const next = clean({ ...old, ...(name === null ? p : keepWords(old, plainPlan(old, name), p)) });
  // Another day or time: he isn't on his way any more.
  const moved = next.start_date !== old.start_date || next.time !== old.time;
  await db.plans.update(id, touched({ ...next, ...(moved ? { left_at: null } : {}) }));
}

export async function deletePlan(id: string): Promise<void> {
  await db.plans.update(id, touched({ deleted_at: now().toISOString() }));
}

/** Which calendar it is in, and its event there (calendarSync.ts). */
export async function linkPlan(id: string, link: Partial<Pick<Plan, 'calendar' | 'calendar_event'>>): Promise<void> {
  await db.plans.update(id, touched({ ...link }));
}

/** Undo for Delete. */
export async function restorePlan(id: string): Promise<void> {
  await db.plans.update(id, touched({ deleted_at: null }));
}

/** "On my way": the plan is on from now. */
export async function onMyWay(id: string): Promise<void> {
  await db.plans.update(id, touched({ left_at: now().toISOString() }));
}

// The bag list. It earns nothing.
async function changeBag(id: string, change: (bag: BagItem[]) => BagItem[]): Promise<void> {
  await db.transaction('rw', db.plans, async () => {
    const p = await db.plans.get(id);
    if (p) await db.plans.update(id, touched({ bag: change(p.bag ?? []) }));
  });
}
export const addToBag = (id: string, title: string) => {
  const t = title.replace(/\s+/g, ' ').trim().slice(0, 80);
  return t ? changeBag(id, (b) => [...b, { id: crypto.randomUUID(), title: t, done: false }]) : Promise.resolve();
};
/** "Same bag as last time", nothing in it yet. */
export const fillBag = (id: string, bag: BagItem[]) => changeBag(id, (b) => (b.length ? b : bag));
export const tickBag = (id: string, item: string) => changeBag(id, (b) => b.map((x) => (x.id === item ? { ...x, done: !x.done } : x)));
export const dropFromBag = (id: string, item: string) => changeBag(id, (b) => b.filter((x) => x.id !== item));

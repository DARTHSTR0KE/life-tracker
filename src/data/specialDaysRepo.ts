// Special days (Phase 7): add, edit, delete, the date-day plan, clearing the day, movie nights.
// Nothing here touches points, XP, streaks or the ledger (docs/RULES.md "Special days").
import seed from '../../seed/special-days.json';
import { clearedTo, defaultPlan, jobsDueOn, seedRows, sortPlan } from '../rules/specialDays';
import type { SpecialKind } from '../rules/notify';
import { lateUntil } from '../rules/myDay';
import { getSettings, newRow, now, seedRow, today, touched, updateSettings } from './base';
import { db, type PlanStop, type SpecialDay } from './db';
import { hiddenName } from './onlyMine';
import { keepWords, plainDays } from '../rules/onlyMine';
import { stableId } from './sync/ids';

const uuid = () => crypto.randomUUID();
export const specialDayId = (seedKey: string) => stableId('special_day', seedKey);

/**
 * Imports seed/special-days.json once, on first run, if there are no special days yet. Rows get
 * stable ids and the oldest timestamps, so a second device adds the same rows and any real edit
 * or delete (from either device) wins when they sync.
 */
export async function seedSpecialDays(): Promise<number> {
  return db.transaction('rw', [db.special_days, db.meta], async () => {
    if (await db.meta.get('specialDaysSeeded')) return 0;
    let added = 0;
    if ((await db.special_days.count()) === 0) {
      for (const { seedKey, ...fields } of seedRows(seed as Parameters<typeof seedRows>[0])) {
        await db.special_days.add({ ...seedRow(), id: specialDayId(seedKey), ...fields });
        added++;
      }
    }
    await db.meta.put({ key: 'specialDaysSeeded', value: now().toISOString() });
    return added;
  });
}

export interface NewSpecialDay {
  kind: SpecialKind;
  title: string;
  /** One-off date, or the first date of a yearly day. */
  date: string;
  repeat_yearly?: boolean;
  group?: SpecialDay['group'];
  since_year?: number | null;
  time?: string | null;
  with_name?: string | null;
  film?: string | null;
  reminders?: SpecialDay['reminders'];
  apart?: boolean;
  who?: SpecialDay['who'];
  travel_min?: number | null;
  /** Its stops; without them a date day starts with a few to change. */
  plan?: PlanStop[];
}

export async function addSpecialDay(input: NewSpecialDay): Promise<SpecialDay> {
  const yearly = input.repeat_yearly ?? (input.kind === 'birthday' || input.kind === 'anniversary');
  const row: SpecialDay = {
    ...newRow(),
    kind: input.kind,
    group: input.group ?? (input.kind === 'anniversary' ? 'anniversary' : input.kind === 'birthday' ? 'friend' : null),
    date: yearly ? null : input.date,
    month: yearly ? Number(input.date.slice(5, 7)) : null,
    day: yearly ? Number(input.date.slice(8, 10)) : null,
    since_year: input.since_year ?? null,
    repeat_yearly: yearly,
    all_day: input.kind !== 'movie_night',
    time: input.time ?? (input.kind === 'movie_night' ? '21:00' : null),
    title: input.title.trim(),
    with_name: input.with_name?.trim() || null,
    film: input.film?.trim() || null,
    reminders: input.reminders ?? null,
    plan: input.plan ?? (input.kind === 'date_day' ? defaultPlan(uuid) : []),
    plan_final: false,
    started_at: null,
    apart: input.apart ?? false,
    who: input.who ?? null,
    travel_min: input.travel_min || null,
  };
  await db.special_days.add(row);
  return row;
}

export type SpecialDayPatch = Partial<
  Pick<SpecialDay, 'kind' | 'title' | 'group' | 'since_year' | 'time' | 'with_name' | 'film' | 'reminders' | 'plan_final' | 'apart' | 'who' | 'travel_min'>
> & { date?: string; repeat_yearly?: boolean };

/** While only his own things show, what he saves unchanged keeps its words. */
async function itsWords<P extends object>(day: SpecialDay, patch: P): Promise<P> {
  const name = await hiddenName();
  return name === null ? patch : keepWords(day, plainDays([day], name)[0], patch);
}

export async function updateSpecialDay(id: string, patch: SpecialDayPatch): Promise<void> {
  const cur = await db.special_days.get(id);
  if (!cur) return;
  const { date, repeat_yearly, ...rest } = await itsWords(cur, patch);
  const next: Partial<SpecialDay> = { ...rest };
  if (typeof rest.title === 'string') next.title = rest.title.trim();
  const yearly = repeat_yearly ?? cur.repeat_yearly;
  const when = date ?? cur.date ?? null;
  if (date !== undefined || repeat_yearly !== undefined) {
    if (yearly) {
      next.repeat_yearly = true;
      next.date = null;
      if (when) {
        next.month = Number(when.slice(5, 7));
        next.day = Number(when.slice(8, 10));
      }
    } else {
      // A yearly day made one-off keeps its month/day on the given (or next) date.
      next.repeat_yearly = false;
      next.date = when;
      next.month = null;
      next.day = null;
    }
  }
  await db.special_days.update(id, touched(next));
}

export async function deleteSpecialDay(id: string): Promise<void> {
  await db.special_days.update(id, touched({ deleted_at: now().toISOString() }));
}

export async function restoreSpecialDay(id: string): Promise<void> {
  await db.special_days.update(id, touched({ deleted_at: null }));
}

// --- The date-day plan ----------------------------------------------------------------------

export async function savePlan(id: string, stops: PlanStop[]): Promise<void> {
  const cur = await db.special_days.get(id);
  const { plan } = cur ? await itsWords(cur, { plan: stops }) : { plan: stops };
  await db.special_days.update(id, touched({ plan: sortPlan(plan, lateUntil((await getSettings()).myDay)) }));
}

export async function addStop(id: string, stop: Omit<PlanStop, 'id'>): Promise<void> {
  const d = await db.special_days.get(id);
  if (d) await savePlan(id, [...d.plan, { ...stop, id: uuid() }]);
}

/** "Plan's final": the 21:00 "only if the plan isn't final" reminder no longer fires. */
export async function setPlanFinal(id: string, final: boolean): Promise<void> {
  await db.special_days.update(id, touched({ plan_final: final }));
}

/**
 * "Move all to Monday": the open jobs of the date move to the next day. A normal task
 * edit; no points change. Returns Undo.
 */
export async function clearTheDay(date: string): Promise<() => Promise<void>> {
  const to = clearedTo(date);
  const tasks = jobsDueOn(await db.tasks.toArray(), date);
  await db.transaction('rw', db.tasks, async () => {
    for (const t of tasks) await db.tasks.update(t.id, touched({ plan_day: t.plan_day ? to : null, due_date: t.due_date === date ? to : t.due_date }));
  });
  return () =>
    db.transaction('rw', db.tasks, async () => {
      for (const { id, plan_day, due_date } of tasks) await db.tasks.update(id, touched({ plan_day, due_date }));
    });
}

// --- Happening now ---

/** The date day or movie night starts now, on every device. A movie night pauses reminders for 3 hours. */
export async function startLive(id: string, at: Date = now()): Promise<void> {
  await db.special_days.update(id, touched({ started_at: at.toISOString() }));
  await updateSettings({ liveEnded: null });
}

export async function endLive(id: string): Promise<void> {
  await db.special_days.update(id, touched({ started_at: null }));
  // So the watch doesn't start it again from its planned time.
  await updateSettings({ liveEnded: { id, day: await today() } });
}

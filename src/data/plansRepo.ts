// Plans (trips and events). Nothing here touches points, XP, streaks or the ledger.
import { newRow, now, touched } from './base';
import { db, type Plan } from './db';

export interface NewPlan {
  title: string;
  start_date: string;
  end_date: string | null;
  time: string | null;
  place: string | null;
}

/** Tidy the fields: an end before the start (or on it) means a one-day plan. */
function clean(p: NewPlan): NewPlan {
  const end = p.end_date && p.end_date > p.start_date ? p.end_date : null;
  return { title: p.title.trim() || 'Plan', start_date: p.start_date, end_date: end, time: p.time || null, place: p.place?.trim() || null };
}

export async function addPlan(p: NewPlan): Promise<Plan> {
  const row: Plan = { ...newRow(), ...clean(p) };
  await db.plans.add(row);
  return row;
}

export async function updatePlan(id: string, p: NewPlan): Promise<void> {
  await db.plans.update(id, touched(clean(p)));
}

export async function deletePlan(id: string): Promise<void> {
  await db.plans.update(id, touched({ deleted_at: now().toISOString() }));
}

/** Undo for Delete. */
export async function restorePlan(id: string): Promise<void> {
  await db.plans.update(id, touched({ deleted_at: null }));
}

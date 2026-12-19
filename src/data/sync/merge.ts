import type { HabitDay } from '../db';
import { HABIT_FIELDS } from './tables';

type Stamped = { updated_at: string };

/** Last write wins by updated_at. Ties keep the incoming (server) row. */
export function newerWins<T extends Stamped>(local: T, incoming: T): T {
  return local.updated_at > incoming.updated_at ? local : incoming;
}

/**
 * Field-by-field merge of one day's habits. For each habit the side with the later change
 * (field_at) wins, so a tick on either device counts and an untick only wins if it is the later
 * change to that same habit. A settled day never goes back to open. Mirrors lt_habit_merge in
 * supabase/migrations.
 */
export function mergeHabitDay(stored: HabitDay, incoming: HabitDay): HabitDay {
  const fieldAt: NonNullable<HabitDay['field_at']> = { ...stored.field_at, ...incoming.field_at };
  const out: HabitDay = { ...incoming, field_at: fieldAt };
  for (const f of HABIT_FIELDS) {
    const storedAt = stored.field_at?.[f] ?? '';
    const incomingAt = incoming.field_at?.[f] ?? '';
    if (storedAt > incomingAt) {
      fieldAt[f] = storedAt;
      if (f === 'steps') {
        out.steps = stored.steps;
        out.steps_source = stored.steps_source;
        out.steps_synced_at = stored.steps_synced_at;
      } else if (f === 'pushups_done') out.pushups_done = stored.pushups_done;
      else if (f === 'plank_done') out.plank_done = stored.plank_done;
      else out.pages_read = stored.pages_read;
    }
  }
  if (incoming.status === 'open' && stored.status !== 'open') out.status = stored.status;
  else if (stored.status !== 'open' && incoming.updated_at < stored.updated_at) out.status = stored.status;
  out.created_at = stored.created_at < incoming.created_at ? stored.created_at : incoming.created_at;
  out.updated_at = stored.updated_at > incoming.updated_at ? stored.updated_at : incoming.updated_at;
  if (out.updated_at === stored.updated_at) out.deleted_at = stored.deleted_at;
  return out;
}

/** Do two versions of a day hold the same habit data? */
export function sameHabitDay(a: HabitDay, b: HabitDay): boolean {
  return (
    a.status === b.status &&
    HABIT_FIELDS.every((f) => a[f] === b[f] && (a.field_at?.[f] ?? '') === (b.field_at?.[f] ?? ''))
  );
}

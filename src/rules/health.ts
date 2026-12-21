import { RULES } from './config';
import { addDays, dayStart } from './day';

/**
 * Steps from Health Connect (Samsung Health writes the Galaxy Watch steps there). Pure helpers;
 * the platform adapter is src/platform/health.ts.
 */

/**
 * The time range to add steps over for an app day: from midnight (India time) of that date
 * until now, and never past the next midnight. This is the same day Samsung Health counts,
 * whatever day start is chosen in Settings.
 */
export function stepsRange(day: string, now: Date | number): { start: Date; end: Date } {
  const start = dayStart(day, 0);
  const next = dayStart(addDays(day, 1), 0);
  const t = typeof now === 'number' ? now : now.getTime();
  const end = new Date(Math.min(t, next.getTime()));
  return { start, end: end > start ? end : new Date(start.getTime() + 1) };
}

/**
 * What today's steps should become after a Health Connect reading, or null to leave them.
 * - A reading never lowers a Health Connect value (a late or partial read can't take steps away).
 * - A manual entry is an override: it stays until the watch reaches it, then the watch takes over.
 */
export function stepsAfterReading(
  row: { steps: number; steps_source: 'health_connect' | 'manual' },
  reading: number,
): number | null {
  const value = Math.max(0, Math.round(reading));
  if (!Number.isFinite(value)) return null;
  if (value <= row.steps) return null;
  return value;
}

/** Due for another read? (every 15 min while the app is open; always when never read). */
export function readingDue(lastReadAt: number | null, now: number, everyMin: number = RULES.health.refreshMin): boolean {
  return lastReadAt === null || now - lastReadAt >= everyMin * 60_000;
}

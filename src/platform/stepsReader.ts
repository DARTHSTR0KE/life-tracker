import { readingDue, stepsRange } from '../rules/health';
import type { DayRule } from '../rules/day';
import type { HealthStatus, StepsReading } from './health';
import { HEALTH_TIMEOUT_MS, withTimeout } from './timeout';

/** What the steps reader needs (injected, so it runs in tests without a phone). */
export interface StepsReaderDeps<O> {
  now(): Date;
  status(): Promise<HealthStatus>;
  rolloverMin(): Promise<DayRule>;
  day(): Promise<string>;
  /** Yesterday, while he is still up after midnight: its last steps may not have been read yet. */
  night(): Promise<string | null>;
  schedule(rule: DayRule): Promise<void>;
  /** The background job's reading for the steps range starting at startMs, if any. */
  background(startMs: number): Promise<{ steps: number; readAt: number } | null>;
  read(day: string, at: Date): Promise<StepsReading>;
  apply(steps: number, at: Date, day: string): Promise<O>;
  report(outcome: O): void;
  record(at: Date, status: HealthStatus['kind'], reading: StepsReading | null): void;
}

/**
 * Reads today's steps from Health Connect: on open, on resume (force) and every 15 minutes.
 * One read at a time, and each read has a time limit: one stuck Health Connect call used to keep
 * the "busy" flag set for good, so no later read ever ran.
 */
export function createStepsReader<O>(deps: StepsReaderDeps<O>, timeoutMs = HEALTH_TIMEOUT_MS) {
  let busy = false;
  let lastRead: number | null = null;

  const once = async (t: Date) => {
    const status = await deps.status();
    if (status.kind !== 'granted') {
      deps.record(t, status.kind, null);
      return;
    }
    const rule = await deps.rolloverMin();
    const day = await deps.day();
    await deps.schedule(rule);
    // A reading the background job took while the app was closed (applied first, never lowers).
    const bg = await deps.background(stepsRange(day, t).start.getTime());
    if (bg) deps.report(await deps.apply(bg.steps, new Date(bg.readAt), day));
    const night = await deps.night();
    if (night) {
      const last = await deps.read(night, t);
      if (last.steps !== null) deps.report(await deps.apply(last.steps, t, night));
    }
    const reading = await deps.read(day, t);
    deps.record(t, status.kind, reading);
    if (reading.steps !== null) {
      deps.report(await deps.apply(reading.steps, t, day));
      lastRead = t.getTime();
    }
  };

  return {
    get lastRead() {
      return lastRead;
    },
    async read(force: boolean): Promise<void> {
      if (busy) return;
      const t = deps.now();
      if (!force && !readingDue(lastRead, t.getTime())) return;
      busy = true;
      try {
        await withTimeout(once(t), timeoutMs, 'steps read');
      } catch (e) {
        deps.record(t, 'granted', { steps: null, noRecords: false, start: null, end: null, error: e instanceof Error ? e.message : String(e) });
      } finally {
        busy = false;
      }
    },
  };
}

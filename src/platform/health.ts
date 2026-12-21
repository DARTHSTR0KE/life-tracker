import { registerPlugin } from '@capacitor/core';
import { stepsRange } from '../rules/health';
import { isAndroid } from './native';

/**
 * Steps from Health Connect on Android (Samsung Health writes the Galaxy Watch steps there).
 * Foreground reads use @capgo/capacitor-health; the background part (the 15-minute WorkManager
 * job and its permission) is our own small plugin `StepsBackground` in android/app/src/main/java.
 * Every call is a no-op in the browser and the Windows app.
 */

export type HealthStatus =
  | { kind: 'unsupported' } // browser / Windows
  | { kind: 'unavailable'; reason?: string } // Health Connect missing or too old
  | { kind: 'denied' }
  | { kind: 'granted'; background: boolean };

interface StepsBackgroundPlugin {
  /** Is the background read permission granted? */
  status(): Promise<{ background: boolean; available: boolean }>;
  /** Ask for "read in the background" (Android 14+). Resolves with the new state. */
  requestBackground(): Promise<{ background: boolean }>;
  /** Start (or keep) the 15-minute WorkManager job that reads steps. */
  schedule(options: { rolloverMin: number; everyMin: number }): Promise<void>;
  /** The newest reading the background job stored: steps since `startMs`, read at `readAt` (ms), and its last error. */
  lastReading(): Promise<{ steps: number | null; startMs: number | null; readAt: number | null; error?: string | null; errorAt?: number | null }>;
  /** One direct Health Connect aggregate between two moments (for the Steps check). */
  readNow(options: { startMs: number; endMs: number }): Promise<{ steps: number | null; error: string | null }>;
}

const StepsBackground = registerPlugin<StepsBackgroundPlugin>('StepsBackground');

async function health() {
  return (await import('@capgo/capacitor-health')).Health;
}

const STEPS = { read: ['steps' as const] };

export async function healthStatus(): Promise<HealthStatus> {
  if (!isAndroid()) return { kind: 'unsupported' };
  try {
    const h = await health();
    const avail = await h.isAvailable();
    if (!avail.available) return { kind: 'unavailable', reason: avail.reason };
    const auth = await h.checkAuthorization(STEPS);
    if (!auth.readAuthorized.includes('steps')) return { kind: 'denied' };
    const bg = await StepsBackground.status().catch(() => ({ background: false }));
    return { kind: 'granted', background: bg.background };
  } catch (e) {
    return { kind: 'unavailable', reason: e instanceof Error ? e.message : String(e) };
  }
}

/** Ask for Steps (read only), then for background reads. Returns the new status. */
export async function requestHealthAccess(): Promise<HealthStatus> {
  if (!isAndroid()) return { kind: 'unsupported' };
  try {
    const h = await health();
    const res = await h.requestAuthorization(STEPS);
    if (res.readAuthorized.includes('steps')) await StepsBackground.requestBackground().catch(() => undefined);
  } catch {
    /* status below says what happened */
  }
  return healthStatus();
}

/** One Health Connect reading of today's steps, with what went wrong if it failed. */
export interface StepsReading {
  steps: number | null;
  start: string;
  end: string;
  error: string | null;
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Today's steps from midnight (India time) until now, as Samsung Health counts them. */
export async function readTodaySteps(day: string, now: Date): Promise<StepsReading> {
  const { start, end } = stepsRange(day, now);
  const out = { start: start.toISOString(), end: end.toISOString() };
  if (!isAndroid()) return { ...out, steps: null, error: 'Only on the Android app' };
  try {
    const h = await health();
    // A one-day bucket starting at midnight covers the whole range in one sum; Health Connect
    // removes the overlap between the phone and the watch.
    const res = await h.queryAggregated({ dataType: 'steps', startDate: out.start, endDate: out.end, bucket: 'day', aggregation: 'sum' });
    const steps = res.samples.reduce((sum, s) => sum + (s.values?.sum ?? s.value ?? 0), 0);
    return { ...out, steps, error: null };
  } catch (e) {
    return { ...out, steps: null, error: message(e) };
  }
}

/** The same range read straight through our own plugin (one aggregate), to compare in the Steps check. */
export async function readTodayStepsDirect(day: string, now: Date): Promise<{ steps: number | null; error: string | null }> {
  if (!isAndroid()) return { steps: null, error: 'Only on the Android app' };
  const { start, end } = stepsRange(day, now);
  try {
    return await StepsBackground.readNow({ startMs: start.getTime(), endMs: end.getTime() });
  } catch (e) {
    return { steps: null, error: message(e) };
  }
}

export interface BackgroundReading {
  steps: number | null;
  startMs: number | null;
  readAt: number | null;
  error: string | null;
  errorAt: number | null;
}

/** Everything the background job last stored (for the Steps check). */
export async function backgroundState(): Promise<BackgroundReading | null> {
  if (!isAndroid()) return null;
  try {
    const r = await StepsBackground.lastReading();
    return { steps: r.steps, startMs: r.startMs, readAt: r.readAt, error: r.error ?? null, errorAt: r.errorAt ?? null };
  } catch (e) {
    return { steps: null, startMs: null, readAt: null, error: message(e), errorAt: null };
  }
}

/** The background job's last reading, if it covers the steps range that starts at `startMs`. */
export async function backgroundReading(startMs: number): Promise<{ steps: number; readAt: number } | null> {
  const r = await backgroundState();
  if (!r || r.steps === null || r.readAt === null || r.startMs !== startMs) return null;
  return { steps: r.steps, readAt: r.readAt };
}

export async function scheduleBackgroundSteps(rolloverMin: number, everyMin: number): Promise<void> {
  if (!isAndroid()) return;
  await StepsBackground.schedule({ rolloverMin, everyMin }).catch(() => undefined);
}

export async function openHealthConnectSettings(): Promise<void> {
  if (!isAndroid()) return;
  try {
    await (await health()).openHealthConnectSettings();
  } catch {
    /* Health Connect not installed: nothing to open */
  }
}

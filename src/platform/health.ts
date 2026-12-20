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
  /** The newest reading the background job stored: steps since `startMs`, read at `readAt` (ms). */
  lastReading(): Promise<{ steps: number | null; startMs: number | null; readAt: number | null }>;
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

/** Today's steps from the app day's 04:00 rollover until now, or null when they can't be read. */
export async function readTodaySteps(day: string, now: Date, rolloverMin: number): Promise<number | null> {
  if (!isAndroid()) return null;
  try {
    const h = await health();
    const { start, end } = stepsRange(day, now, rolloverMin);
    // A one-day bucket starting at the rollover covers the whole range in one sum; Health Connect
    // removes the overlap between the phone and the watch.
    const res = await h.queryAggregated({ dataType: 'steps', startDate: start.toISOString(), endDate: end.toISOString(), bucket: 'day', aggregation: 'sum' });
    return res.samples.reduce((sum, s) => sum + (s.values.sum ?? s.value ?? 0), 0);
  } catch {
    return null;
  }
}

/** The background job's last reading, if it is for the app day that starts at `dayStartMs`. */
export async function backgroundReading(dayStartMs: number): Promise<{ steps: number; readAt: number } | null> {
  if (!isAndroid()) return null;
  try {
    const r = await StepsBackground.lastReading();
    if (r.steps === null || r.readAt === null || r.startMs !== dayStartMs) return null;
    return { steps: r.steps, readAt: r.readAt };
  } catch {
    return null;
  }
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

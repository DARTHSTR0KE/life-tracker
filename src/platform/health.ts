import { registerPlugin } from '@capacitor/core';
import { stepsRange } from '../rules/health';
import { isAndroid } from './native';
import { HEALTH_TIMEOUT_MS, withTimeout } from './timeout';
import { dayStartNow, type DayRule } from '../rules/day';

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
  schedule(options: { rolloverMin: number; nextMin: number; nextAt: number; everyMin: number }): Promise<void>;
  /** The newest reading the background job stored: steps since `startMs`, read at `readAt` (ms), and its last error. */
  lastReading(): Promise<{ steps: number | null; noRecords?: boolean; startMs: number | null; readAt: number | null; error?: string | null; errorAt?: number | null }>;
  /** One direct Health Connect aggregate between two moments. noRecords: Health Connect has no step records there. */
  readNow(options: { startMs: number; endMs: number }): Promise<{ steps: number | null; noRecords?: boolean; error: string | null }>;
  /** Which apps wrote step records between two moments, and when each one's newest record ended. */
  sources(options: { startMs: number; endMs: number }): Promise<{ sources: { app: string; records: number; lastEnd: number }[]; error: string | null }>;
}

const StepsBackground = registerPlugin<StepsBackgroundPlugin>('StepsBackground');

/**
 * The module, never the plugin itself: a Capacitor plugin is a Proxy that answers every name, so
 * `await plugin` (or returning one from an async function) calls plugin.then() and never ends.
 */
const health = () => import('@capgo/capacitor-health');

const STEPS = { read: ['steps' as const] };

export async function healthStatus(): Promise<HealthStatus> {
  if (!isAndroid()) return { kind: 'unsupported' };
  try {
    const { Health } = await health();
    const avail = await withTimeout(Health.isAvailable(), HEALTH_TIMEOUT_MS, 'Health Connect check');
    if (!avail.available) return { kind: 'unavailable', reason: avail.reason };
    const auth = await withTimeout(Health.checkAuthorization(STEPS), HEALTH_TIMEOUT_MS, 'permission check');
    if (!auth.readAuthorized.includes('steps')) return { kind: 'denied' };
    const bg = await withTimeout(StepsBackground.status(), HEALTH_TIMEOUT_MS, 'background check').catch(() => ({ background: false }));
    return { kind: 'granted', background: bg.background };
  } catch (e) {
    return { kind: 'unavailable', reason: e instanceof Error ? e.message : String(e) };
  }
}

/** Ask for Steps (read only), then for background reads. Returns the new status. */
export async function requestHealthAccess(): Promise<HealthStatus> {
  if (!isAndroid()) return { kind: 'unsupported' };
  try {
    const { Health } = await health();
    const res = await Health.requestAuthorization(STEPS);
    if (res.readAuthorized.includes('steps')) await StepsBackground.requestBackground().catch(() => undefined);
  } catch {
    /* status below says what happened */
  }
  return healthStatus();
}

/**
 * One Health Connect reading of today's steps, with what went wrong if it failed.
 * steps null + noRecords: Health Connect has no step records for today at all (Samsung Health
 * isn't sharing them), which is not the same as walking 0 steps.
 */
export interface StepsReading {
  steps: number | null;
  noRecords: boolean;
  /** The range that was read (ISO), or null when the read never got that far. */
  start: string | null;
  end: string | null;
  error: string | null;
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Today's steps from midnight (India time) until now, as Samsung Health counts them. */
export async function readTodaySteps(day: string, now: Date): Promise<StepsReading> {
  const { start, end } = stepsRange(day, now);
  const out = { start: start.toISOString(), end: end.toISOString(), noRecords: false };
  if (!isAndroid()) return { ...out, steps: null, error: 'Only on the Android app' };
  try {
    const { Health } = await health();
    // A one-day bucket starting at midnight covers the whole range in one sum; Health Connect
    // removes the overlap between the phone and the watch.
    const res = await withTimeout(
      Health.queryAggregated({ dataType: 'steps', startDate: out.start, endDate: out.end, bucket: 'day', aggregation: 'sum' }),
      HEALTH_TIMEOUT_MS,
      'steps read',
    );
    const steps = res.samples.reduce((sum, s) => sum + (s.values?.sum ?? s.value ?? 0), 0);
    if (steps > 0) return { ...out, steps, error: null };
    // 0 or no buckets: ask Health Connect directly whether there are any records at all.
    const direct = await withTimeout(StepsBackground.readNow({ startMs: start.getTime(), endMs: end.getTime() }), HEALTH_TIMEOUT_MS, 'records check').catch(
      () => null,
    );
    if (direct?.noRecords || (!direct && res.samples.length === 0)) return { ...out, steps: null, noRecords: true, error: null };
    return { ...out, steps: direct?.steps ?? steps, error: null };
  } catch (e) {
    return { ...out, steps: null, error: message(e) };
  }
}

/** The same range read straight through our own plugin (one aggregate), to compare in the Steps check. */
export async function readTodayStepsDirect(day: string, now: Date): Promise<{ steps: number | null; noRecords: boolean; error: string | null }> {
  if (!isAndroid()) return { steps: null, noRecords: false, error: 'Only on the Android app' };
  const { start, end } = stepsRange(day, now);
  try {
    const r = await withTimeout(StepsBackground.readNow({ startMs: start.getTime(), endMs: end.getTime() }), HEALTH_TIMEOUT_MS, 'direct read');
    return { steps: r.steps, noRecords: !!r.noRecords, error: r.error };
  } catch (e) {
    return { steps: null, noRecords: false, error: message(e) };
  }
}

export interface StepSource {
  /** The app's package name, e.g. com.sec.android.app.shealth for Samsung Health. */
  app: string;
  records: number;
  /** When its newest step record today ended (ms). */
  lastEnd: number;
}

/** Which apps wrote step records today and when each one's newest record ended (Steps check). */
export async function stepSources(day: string, now: Date): Promise<{ sources: StepSource[]; error: string | null }> {
  if (!isAndroid()) return { sources: [], error: 'Only on the Android app' };
  const { start, end } = stepsRange(day, now);
  try {
    return await withTimeout(StepsBackground.sources({ startMs: start.getTime(), endMs: end.getTime() }), HEALTH_TIMEOUT_MS, 'sources');
  } catch (e) {
    return { sources: [], error: message(e) };
  }
}

/** A friendlier name for the apps that usually write steps. */
export function appName(pkg: string): string {
  const known: Record<string, string> = {
    'com.sec.android.app.shealth': 'Samsung Health',
    'com.google.android.apps.fitness': 'Google Fit',
    'com.google.android.apps.healthdata': 'Health Connect',
    'com.lifetracker.app': 'Life Tracker',
  };
  return known[pkg] ?? pkg;
}

export interface BackgroundReading {
  steps: number | null;
  /** The background job found no step records for today. */
  noRecords: boolean;
  startMs: number | null;
  readAt: number | null;
  error: string | null;
  errorAt: number | null;
}

/** Everything the background job last stored (for the Steps check). */
export async function backgroundState(): Promise<BackgroundReading | null> {
  if (!isAndroid()) return null;
  try {
    const r = await withTimeout(StepsBackground.lastReading(), HEALTH_TIMEOUT_MS, 'background reading');
    return { steps: r.steps, noRecords: !!r.noRecords, startMs: r.startMs, readAt: r.readAt, error: r.error ?? null, errorAt: r.errorAt ?? null };
  } catch (e) {
    return { steps: null, noRecords: false, startMs: null, readAt: null, error: message(e), errorAt: null };
  }
}

/** The background job's last reading, if it covers the steps range that starts at `startMs`. */
export async function backgroundReading(startMs: number): Promise<{ steps: number; readAt: number } | null> {
  const r = await backgroundState();
  if (!r || r.steps === null || r.readAt === null || r.startMs !== startMs) return null;
  return { steps: r.steps, readAt: r.readAt };
}

export async function scheduleBackgroundSteps(rule: DayRule, everyMin: number): Promise<void> {
  if (!isAndroid()) return;
  // The start that holds now, and the one that takes over (a change waits for the day to end).
  await withTimeout(StepsBackground.schedule({ ...dayStartNow(rule, Date.now()), everyMin }), HEALTH_TIMEOUT_MS, 'schedule').catch(() => undefined);
}

export async function openHealthConnectSettings(): Promise<void> {
  if (!isAndroid()) return;
  try {
    const { Health } = await health();
    await Health.openHealthConnectSettings();
  } catch {
    /* Health Connect not installed: nothing to open */
  }
}

const SLEEP = { read: ['sleep' as const] };

/** Ask to read when he slept. Only from Settings, never at the start. True when it is allowed. */
export async function requestSleepAccess(): Promise<boolean> {
  if (!isAndroid()) return false;
  try {
    const { Health } = await health();
    return (await Health.requestAuthorization(SLEEP)).readAuthorized.includes('sleep');
  } catch {
    return false;
  }
}

/** The sleeps his watch recorded between two moments (ms). None when it isn't allowed or can't be read. */
export async function sleepSessions(from: Date, to: Date): Promise<{ start: number; end: number }[]> {
  if (!isAndroid()) return [];
  try {
    const { Health } = await health();
    const auth = await withTimeout(Health.checkAuthorization(SLEEP), HEALTH_TIMEOUT_MS, 'permission check');
    if (!auth.readAuthorized.includes('sleep')) return [];
    const r = await withTimeout(Health.readSamples({ dataType: 'sleep', startDate: from.toISOString(), endDate: to.toISOString(), limit: 50 }), HEALTH_TIMEOUT_MS, 'sleep read');
    return r.samples.map((s) => ({ start: Date.parse(s.startDate), end: Date.parse(s.endDate) })).filter((s) => s.end > s.start);
  } catch {
    return [];
  }
}

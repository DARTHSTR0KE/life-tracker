import { RULES } from './config';

const MIN = 60_000;
const DAY_MS = 24 * 60 * MIN;

function toMs(ts: Date | number | string): number {
  return ts instanceof Date ? ts.getTime() : typeof ts === 'string' ? Date.parse(ts) : ts;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function keyFromUtcMs(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function utcMsFromKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/** The app day ('YYYY-MM-DD') a moment belongs to. Days run from rollover to rollover in India time. */
export function dayKey(ts: Date | number | string, rolloverMin: number = RULES.defaultRolloverMin): string {
  return keyFromUtcMs(toMs(ts) + (RULES.istOffsetMin - rolloverMin) * MIN);
}

/** The moment an app day starts (its rollover in India time). */
export function dayStart(key: string, rolloverMin: number = RULES.defaultRolloverMin): Date {
  return new Date(utcMsFromKey(key) + (rolloverMin - RULES.istOffsetMin) * MIN);
}

export function addDays(key: string, n: number): string {
  return keyFromUtcMs(utcMsFromKey(key) + n * DAY_MS);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((utcMsFromKey(b) - utcMsFromKey(a)) / DAY_MS);
}

/** Minutes since the given app day started. */
export function minutesIntoDay(ts: Date | number | string, key: string, rolloverMin: number = RULES.defaultRolloverMin): number {
  return Math.floor((toMs(ts) - dayStart(key, rolloverMin).getTime()) / MIN);
}

/** Wall-clock time in India. */
export function istClock(ts: Date | number | string): { hour: number; minute: number } {
  const d = new Date(toMs(ts) + RULES.istOffsetMin * MIN);
  return { hour: d.getUTCHours(), minute: d.getUTCMinutes() };
}

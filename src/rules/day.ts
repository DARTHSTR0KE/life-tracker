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

/**
 * When a new day starts. A plain number: minutes after midnight, always. With `past`: other starts
 * that held until a moment (ms), oldest first, so a change never moves what was already done.
 */
export type DayRule = number | { min: number; past: readonly RolloverPast[] };
export interface RolloverPast {
  min: number;
  until: number;
}
const pastOf = (r: DayRule) => (typeof r === 'number' ? [] : r.past);
const minOf = (r: DayRule) => (typeof r === 'number' ? r : r.min);
/** The start that holds at a moment. */
export const rolloverAt = (rule: DayRule, ms: number): number => pastOf(rule).find((p) => ms < p.until)?.min ?? minOf(rule);

/** The start that holds now and, when a change is waiting, the next one and from when (ms). */
export function dayStartNow(rule: DayRule, now: number): { rolloverMin: number; nextMin: number; nextAt: number } {
  const p = pastOf(rule).find((x) => now < x.until);
  return p ? { rolloverMin: p.min, nextMin: minOf(rule), nextAt: p.until } : { rolloverMin: minOf(rule), nextMin: minOf(rule), nextAt: 0 };
}

const keyWith = (ms: number, min: number) => keyFromUtcMs(ms + (RULES.istOffsetMin - min) * MIN);

/** The app day ('YYYY-MM-DD') a moment belongs to. Days run from rollover to rollover in India time. */
export function dayKey(ts: Date | number | string, rule: DayRule = RULES.defaultRolloverMin): string {
  const ms = toMs(ts);
  return keyWith(ms, rolloverAt(rule, ms));
}

/** The moment an app day starts (its rollover in India time). */
export function dayStart(key: string, rule: DayRule = RULES.defaultRolloverMin): Date {
  const at = (min: number) => utcMsFromKey(key) + (min - RULES.istOffsetMin) * MIN;
  const then = pastOf(rule).find((p) => at(p.min) <= p.until);
  return new Date(at(then?.min ?? minOf(rule)));
}

/** Starts older than this are forgotten: nothing looks that far back by the clock. */
const KEEP_PAST = 6;

/**
 * Change when a new day starts. The day that is running keeps its name: the new start only holds
 * from the first moment both agree on the day (at 00:30, going from 00:00 to 03:00, that is
 * 03:00). So no day is reopened, skipped or closed early.
 */
export function changeRollover(rule: DayRule, min: number, now: number): DayRule {
  const was = rolloverAt(rule, now);
  const past = pastOf(rule).filter((p) => p.until <= now);
  // Undone before it began.
  if (was === min) return past.length ? { min, past } : min;
  let until = now;
  while (keyWith(until, was) !== keyWith(until, min)) until = (Math.floor(until / MIN) + 1) * MIN;
  return { min, past: [...past, { min: was, until }].slice(-KEEP_PAST) };
}

/** 'HH:MM' as minutes. */
const hm = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** Minutes after midnight a day starts at. */
export const dayFrom = (key: string, rule: DayRule = RULES.defaultRolloverMin): number => (((Math.round(dayStart(key, rule).getTime() / MIN) + RULES.istOffsetMin) % 1440) + 1440) % 1440;
/**
 * A clock time counted from the day's midnight: before the day's start it is the night after, so
 * 00:30 is 1470 when days start at 03:00. The one way to compare or sort clock times.
 */
export function minuteOfDay(time: string | number, from: number): number {
  const m = typeof time === 'number' ? time : hm(time);
  return m < from ? m + 1440 : m;
}
/** The moment a clock time comes round in an app day. */
export function timeInDay(key: string, time: string, rule: DayRule = RULES.defaultRolloverMin): number {
  const from = dayFrom(key, rule);
  return dayStart(key, rule).getTime() + (minuteOfDay(time, from) - from) * MIN;
}

export function addDays(key: string, n: number): string {
  return keyFromUtcMs(utcMsFromKey(key) + n * DAY_MS);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((utcMsFromKey(b) - utcMsFromKey(a)) / DAY_MS);
}

/** Minutes since the given app day started. */
export function minutesIntoDay(ts: Date | number | string, key: string, rule: DayRule = RULES.defaultRolloverMin): number {
  return Math.floor((toMs(ts) - dayStart(key, rule).getTime()) / MIN);
}

/** Wall-clock time in India. */
export function istClock(ts: Date | number | string): { hour: number; minute: number } {
  const d = new Date(toMs(ts) + RULES.istOffsetMin * MIN);
  return { hour: d.getUTCHours(), minute: d.getUTCMinutes() };
}

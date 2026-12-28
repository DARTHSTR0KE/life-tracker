// What the watch says back (docs/FEATURE-WATCH-INPUT.md § 11): one answer for every tap that counts,
// with the name the watch gave it. Written in android/wear (Remote.kt).
import type { ClockKey } from './remote';
import { quickAddBox, parseQuickAdd } from './quickAdd';
import type { Quadrant } from './config';
import type { DayRule } from './day';

export type RemoteAnswer =
  /** A clock begins. `from`: a moment later than the tap can't be; earlier: "Film starting?", or on after a pause. */
  | { a: 'start'; k: ClockKey; run: string; id: string; t?: string; from: number; min?: number | null; limit?: number | null }
  | { a: 'pause'; k: ClockKey; run: string }
  /** When he wants to stop; null: no more. */
  | { a: 'limit'; run: string; at: number | null }
  /** forgot: nobody said when; it is his usual length, and the phone asks in the morning. */
  | { a: 'stop'; k: ClockKey; run: string; to: number; forgot?: boolean }
  | { a: 'done'; id: string }
  /** said: he spoke it. set: he chose the day himself. ev: the calendar entry it is made from. */
  | { a: 'task'; id: string; t: string; day: string | null; time?: string | null; min?: number | null; said?: boolean; set?: boolean; ev?: string }
  | { a: 'pages'; id: string; page: number }
  | { a: 'count'; n: number }
  | { a: 'plank'; s: number }
  /** How a film was: no to five hearts. */
  | { a: 'rate'; run: string; t: string; from: number; min: number; n: number }
  | { a: 'moment'; id: string; at: number; w?: string }
  | { a: 'hold'; id: string; at: number }
  | { a: 'night'; heart?: boolean };
/** i: the answer's own name, so one that arrives twice counts once. */
export type RemoteSaid = RemoteAnswer & { i: string };

const NUMBERS: Record<RemoteAnswer['a'], readonly string[]> = { start: ['from'], pause: [], limit: [], stop: ['to'], done: [], task: [], pages: ['page'], count: ['n'], plank: ['s'], rate: ['from', 'min', 'n'], moment: ['at'], hold: ['at'], night: [] };
const WORDS: Record<RemoteAnswer['a'], readonly string[]> = { start: ['k', 'run', 'id'], pause: ['k', 'run'], limit: ['run'], stop: ['k', 'run'], done: ['id'], task: ['id', 't'], pages: ['id'], count: [], plank: [], rate: ['run', 't'], moment: ['id'], hold: ['id'], night: [] };

/** Null for anything this app doesn't know: a newer watch, a broken line. */
export function readRemote(json: string): RemoteSaid | null {
  try {
    const o = JSON.parse(json) as Record<string, unknown> | null;
    if (!o || typeof o.i !== 'string' || typeof o.a !== 'string' || !(o.a in NUMBERS)) return null;
    const a = o.a as RemoteAnswer['a'];
    if (NUMBERS[a].some((k) => typeof o[k] !== 'number' || !Number.isFinite(o[k])) || WORDS[a].some((k) => typeof o[k] !== 'string')) return null;
    return o as unknown as RemoteSaid;
  } catch {
    return null;
  }
}

/** What he said to the watch, as a task: the day he chose there, else the one in his words. No day: null, it goes to To sort. */
export function saidTask(a: Extract<RemoteAnswer, { a: 'task' }>, at: Date, rule: DayRule, today: string): { title: string; day: string; time: string | null; min: number | null; box: Quadrant } | null {
  const q = a.said ? parseQuickAdd(a.t, at, rule) : { title: a.t.trim(), day: a.day, time: a.time ?? null, minutes: a.min ?? null };
  const day = a.said && !a.set ? (q.day ?? a.day) : a.day;
  if (!day || !q.title) return null;
  // Another day than he said: the time he said with it went with it.
  const time = q.time && (!q.day || q.day === day) ? q.time : null;
  return { title: q.title, day, time, min: q.minutes, box: quickAddBox({ title: q.title, day, time, minutes: q.minutes }, today) };
}

/** One day's list in day_facts: what is there, with this one in it once. */
export function withOne<T extends { id: string }>(value: string | null, one: T): string {
  const list = listOf<T>(value);
  const was = list.find((x) => x.id === one.id);
  return JSON.stringify(was ? list.map((x) => (x === was ? { ...was, ...one } : x)) : [...list, one]);
}
export function listOf<T>(value: string | null | undefined): T[] {
  try {
    const list: unknown = JSON.parse(value || '[]');
    return Array.isArray(list) ? (list as T[]) : [];
  } catch {
    return [];
  }
}
/** "Keep this": a minute with Ar, with what he said about it, or not. */
export interface Moment {
  id: string;
  at: number;
  w?: string;
}
/** A film he stopped on the watch, with the hearts he gave it. */
export interface FilmSeen {
  id: string;
  t: string;
  from: number;
  min: number;
  n: number;
}
/** A clock nobody stopped: what it was, and the length it got. */
export interface Forgot {
  id: string;
  k: ClockKey;
  /** The game or book. */
  of: string;
  t: string;
  min: number;
}

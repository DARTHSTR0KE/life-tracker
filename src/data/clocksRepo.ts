// One clock at a time, whatever it is for and wherever it was started (docs/FEATURE-WATCH-INPUT.md § 11):
// a task, a game, a book, and from the watch a film or a walk. The one that starts later wins, and the
// one before ends there, also when the app hears of it hours after.
import { addPlayHours, removePlayHours } from '../rules/media';
import { stoppedMinutes } from '../rules/time';
import { getSettings, now, touched, updateSettings } from './base';
import { db, type FocusSession, type GameSession } from './db';
import type { Settings } from './settings';

export type ClockKind = 'work' | 'game' | 'read' | 'out';
interface Clock {
  kind: ClockKind;
  /** Its row; for a book, a film or a walk what the watch called it, or when it began. */
  id: string;
  from: number;
  /** null: it runs. */
  to: number | null;
}
const MIN = 60_000;
const readingId = (r: NonNullable<Settings['reading']>): string => r.run ?? r.started_at;

/** Every clock that runs, and the ones that ended less than a day before `at`. */
async function clocks(at: number): Promise<Clock[]> {
  const since = new Date(at - 24 * 60 * MIN).toISOString();
  const [focus, games, { reading, outing }] = await Promise.all([
    db.focus_sessions.filter((f) => !f.deleted_at && (f.actual_min === null || f.started_at >= since)).toArray(),
    db.game_sessions.filter((s) => !s.deleted_at && (!s.ended_at || s.started_at >= since)).toArray(),
    getSettings(),
  ]);
  return [
    ...focus.map((f): Clock => ({ kind: 'work', id: f.id, from: Date.parse(f.started_at), to: f.actual_min === null ? null : Date.parse(f.started_at) + f.actual_min * MIN })),
    ...games.map((s): Clock => ({ kind: 'game', id: s.id, from: Date.parse(s.started_at), to: s.ended_at ? Date.parse(s.ended_at) : null })),
    ...(reading ? [{ kind: 'read' as const, id: readingId(reading), from: Date.parse(reading.started_at), to: null }] : []),
    ...(outing ? [{ kind: 'out' as const, id: outing.run, from: Date.parse(outing.started_at), to: null }] : []),
  ];
}

async function endWork(f: FocusSession, at: Date): Promise<void> {
  const actual = stoppedMinutes(f, at);
  await db.focus_sessions.update(f.id, touched({ actual_min: actual }));
  const t = f.task_id ? await db.tasks.get(f.task_id) : undefined;
  if (t) await db.tasks.update(t.id, touched({ actual_min: Math.max(0, (t.actual_min ?? 0) - (f.actual_min ?? 0) + actual) }));
}
async function endGame(s: GameSession, at: Date): Promise<void> {
  const minutes = Math.max(0, Math.round((at.getTime() - Date.parse(s.started_at)) / MIN));
  await db.game_sessions.update(s.id, touched({ ended_at: at.toISOString(), minutes }));
  const g = await db.games.get(s.game_id);
  if (g && minutes !== (s.minutes ?? 0)) await db.games.update(g.id, touched({ hours_logged: addPlayHours(removePlayHours(g.hours_logged, s.minutes ?? 0), minutes) }));
}

/** Ends one clock at a moment. One that ended before that stays as it is; one that ended later is made shorter. */
export async function endClock(kind: ClockKind, id: string, at: Date): Promise<void> {
  const t = at.getTime();
  if (kind === 'work')
    return db.transaction('rw', db.focus_sessions, db.tasks, async () => {
      const f = await db.focus_sessions.get(id);
      if (f && !f.deleted_at && (f.actual_min === null || Date.parse(f.started_at) + f.actual_min * MIN > t + MIN)) await endWork(f, at);
    });
  if (kind === 'game')
    return db.transaction('rw', db.game_sessions, db.games, async () => {
      const s = await db.game_sessions.get(id);
      if (s && !s.deleted_at && (!s.ended_at || Date.parse(s.ended_at) > t)) await endGame(s, at);
    });
  const { reading, outing } = await getSettings();
  if (kind === 'read' && reading && readingId(reading) === id) await updateSettings({ reading: null });
  if (kind === 'out' && outing?.run === id) await updateSettings({ outing: null });
}

/**
 * A clock starts at `at`: whatever ran at that moment ends there. Something that was started later wins
 * over this one: then that moment comes back, and this clock is over at it.
 */
export async function takeTurn(at: Date, own?: string): Promise<Date | null> {
  const t = at.getTime();
  let next = Infinity;
  for (const c of await clocks(t)) {
    if (c.id === own) continue;
    if (c.from > t) next = Math.min(next, c.from);
    else if (c.to === null || c.to > t + MIN) await endClock(c.kind, c.id, at);
  }
  return next < Infinity && next <= now().getTime() ? new Date(next) : null;
}

/** "Read": its clock, for `min` minutes, or up until he stops (`min` null). */
export async function startReadClock(book: string, min: number | null, at: Date = now(), run?: string): Promise<void> {
  if (await takeTurn(at, run)) return;
  await updateSettings({ reading: { book, started_at: at.toISOString(), min, ...(run ? { run } : {}) } });
}
export const stopReadClock = (): Promise<void> => updateSettings({ reading: null });

import { grantOnce } from '../rules/ledger';
import { RULES } from '../rules/config';
import { addedSessionTimes, addPlayHours, aimHours, type Aim, gameFinishAward, hoursToBeat, isQuickPlay, removePlayHours, sessionMinutes } from '../rules/media';
import { checkAchievements } from './achievementsRepo';
import { appendLedger, getSettings, newRow, now, today, touched, updateSettings } from './base';
import { endClock, takeTurn } from './clocksRepo';
import { db, type Game, type GameSession } from './db';
import { NOTHING, type Outcome } from './outcome';
import { byAdded } from '../rules/order';

export interface NewGame {
  title: string;
  igdb_id?: number | null;
  cover_url?: string | null;
  platform?: string;
  /** HowLongToBeat main story, when the lookup found it. */
  hltb_main_hours?: number | null;
  plus_hours?: number | null;
  all_hours?: number | null;
  /** The user's own estimate, used when HowLongToBeat has nothing. */
  est_hours?: number | null;
}

const live = <T extends { deleted_at: string | null }>(r: T) => !r.deleted_at;
const hours = (n: number | null | undefined) => (n && n > 0 ? Math.round(n * 2) / 2 : null);


/** The games marked Playing (up to RULES.game.maxPlaying), oldest first. */
export async function playingGames(): Promise<Game[]> {
  return (await db.games.where('status').equals('playing').filter(live).toArray()).sort(byAdded);
}

/** The hours of what he plays it for, else his own number (0: unknown). What is left and the finish date go by it. */
export const gameHours = (g: Pick<Game, 'hltb_main_hours' | 'plus_hours' | 'all_hours' | 'est_hours' | 'aim'>): number => aimHours(g) ?? g.est_hours ?? 0;
/** What finishing it is paid by: the story, whatever he plays it for (docs/RULES.md "Games"). */
export const paidHours = (g: Pick<Game, 'hltb_main_hours' | 'est_hours'>): number => hoursToBeat(g.hltb_main_hours, g.est_hours);

/** Add a game. It is Playing while fewer than 3 are, otherwise it joins Up next. */
export async function addGame(input: NewGame): Promise<Game> {
  return db.transaction('rw', db.games, async () => {
    const playing = (await playingGames()).length >= RULES.game.maxPlaying;
    const game: Game = {
      ...newRow(),
      igdb_id: input.igdb_id ?? null,
      title: input.title.trim(),
      cover_url: input.cover_url ?? null,
      platform: input.platform?.trim() || 'PS5',
      hltb_main_hours: hours(input.hltb_main_hours),
      est_hours: hours(input.est_hours),
      status: playing ? 'backlog' : 'playing',
      hours_logged: 0,
      finished_at: null,
      plus_hours: hours(input.plus_hours),
      all_hours: hours(input.all_hours),
      aim: null,
      mood: null,
      pace: null,
    };
    await db.games.add(game);
    return game;
  });
}

/**
 * Mark a game Playing. Up to 3 can be; the others stay as they are. Returns false (and changes
 * nothing) when 3 are already Playing: move one back to Up next first.
 */
export async function startPlaying(id: string): Promise<boolean> {
  return db.transaction('rw', db.games, async () => {
    const others = (await playingGames()).filter((g) => g.id !== id);
    if (others.length >= RULES.game.maxPlaying) return false;
    await db.games.update(id, touched({ status: 'playing' as const }));
    return true;
  });
}

/** Back to Up next, keeping its hours (stops its timer if it is running). */
export async function moveToUpNext(id: string): Promise<void> {
  await db.transaction('rw', db.games, db.game_sessions, async () => {
    const open = await runningSession();
    if (open?.game_id === id) await endSession(open);
    await db.games.update(id, touched({ status: 'backlog' as const }));
  });
}

/** Change the hours-to-beat by hand (HowLongToBeat failed, or the estimate was off). */
export async function setGameHours(id: string, estimate: number | null): Promise<void> {
  await db.games.update(id, touched({ est_hours: hours(estimate) }));
}

/** HowLongToBeat answered after the game was added. */
export async function setLengths(id: string, l: Pick<Game, 'plus_hours' | 'all_hours'> & { hltb_main_hours: number }): Promise<void> {
  await db.games.update(id, touched({ hltb_main_hours: hours(l.hltb_main_hours), plus_hours: hours(l.plus_hours), all_hours: hours(l.all_hours) }));
}
/** What he plays it for. */
export const setAim = async (id: string, aim: Aim): Promise<void> => void (await db.games.update(id, touched({ aim })));

export async function removeGame(id: string): Promise<void> {
  await db.transaction('rw', db.games, db.game_sessions, async () => {
    const ts = now().toISOString();
    await db.games.update(id, touched({ deleted_at: ts }));
    const open = await db.game_sessions.filter((s) => s.game_id === id && !s.ended_at && live(s)).toArray();
    for (const s of open) await db.game_sessions.update(s.id, touched({ deleted_at: ts }));
  });
}

/**
 * +30 min / +1 h: a play session for today, like "Add time" (Undo: deletePlayTime). Play time fills
 * the bar only: no points (RULES: don't reward more gaming).
 */
export async function logPlay(id: string, minutes: number): Promise<GameSession | null> {
  return (await db.games.get(id)) ? addPlayTime(id, minutes, await today(), true) : null;
}

export async function runningSession(): Promise<GameSession | undefined> {
  return db.game_sessions.filter((s) => live(s) && !s.ended_at).first();
}

/**
 * Start the session timer (one clock at a time). Feeds the bedtime nudge and Night owl reformed. `at`, `id`:
 * when it began, for one that was started on the watch, and what it is called there.
 */
export async function startSession(gameId: string, at: Date = now(), id?: string): Promise<GameSession> {
  const open = id ? await db.game_sessions.get(id) : await runningSession();
  if (open && (id || open.game_id === gameId)) return open;
  const end = await takeTurn(at, id);
  const s: GameSession = { ...newRow(), ...(id ? { id } : {}), game_id: gameId, started_at: at.toISOString(), ended_at: null, minutes: null };
  await db.game_sessions.add(s);
  if (end) await endClock('game', s.id, end);
  return s;
}

async function endSession(s: GameSession, ended = now().toISOString()): Promise<number> {
  const minutes = sessionMinutes(s.started_at, ended);
  await db.game_sessions.update(s.id, touched({ ended_at: ended, minutes }));
  const g = await db.games.get(s.game_id);
  if (g && minutes > 0) await db.games.update(g.id, touched({ hours_logged: addPlayHours(g.hours_logged, minutes) }));
  return minutes;
}

/** Stop the timer: its minutes are added to the game's hours. Returns the minutes counted. */
export async function stopSession(): Promise<number> {
  return db.transaction('rw', db.game_sessions, db.games, async () => {
    const open = await runningSession();
    return open ? endSession(open) : 0;
  });
}

/**
 * Play, and a question once his time is over (`minutes`; 0: none). A game from Up next goes on the
 * go with it. False when three are on the go already.
 */
export async function play(gameId: string, minutes: number): Promise<boolean> {
  if (!(await startPlaying(gameId))) return false;
  const s = await startSession(gameId);
  await updateSettings({ playMin: minutes, playLimit: minutes ? { session: s.id, at: new Date(now().getTime() + minutes * 60_000).toISOString() } : null });
  return true;
}
/** "20 more minutes", from now. */
export async function playOn(minutes: number): Promise<void> {
  const s = await runningSession();
  if (s) await updateSettings({ playLimit: { session: s.id, at: new Date(now().getTime() + minutes * 60_000).toISOString() } });
}
/** He forgot the timer: it ran only until his limit. */
export async function stoppedOnTime(): Promise<number> {
  const { playLimit } = await getSettings();
  return db.transaction('rw', db.game_sessions, db.games, async () => {
    const s = await runningSession();
    return s ? endSession(s, playLimit?.session === s.id ? playLimit.at : undefined) : 0;
  });
}

/** Undo of removing one. */
export async function restoreGame(id: string): Promise<void> {
  await db.games.update(id, touched({ deleted_at: null }));
}

/**
 * "Add time": play you didn't time, on today or an earlier day. Saved as a session (so it can be
 * edited and undone) and added to the game's hours. Like timed play it pays no points, and it
 * never touches a day's habits or streak.
 */
export async function addPlayTime(gameId: string, minutes: number, day: string, quick = false): Promise<GameSession> {
  return db.transaction('rw', db.game_sessions, db.games, async () => {
    const t = addedSessionTimes(day, minutes, quick);
    const s: GameSession = { ...newRow(), game_id: gameId, ...t };
    await db.game_sessions.add(s);
    const g = await db.games.get(gameId);
    if (g) await db.games.update(g.id, touched({ hours_logged: addPlayHours(g.hours_logged, t.minutes) }));
    return s;
  });
}

/** Change a finished session's length and day; the game's hours move by the difference. */
export async function editPlayTime(sessionId: string, minutes: number, day: string): Promise<void> {
  await db.transaction('rw', db.game_sessions, db.games, async () => {
    const s = await db.game_sessions.get(sessionId);
    if (!s || s.deleted_at || !s.ended_at) return;
    const t = addedSessionTimes(day, minutes, isQuickPlay(s.started_at));
    await db.game_sessions.update(s.id, touched(t));
    const g = await db.games.get(s.game_id);
    if (g) await db.games.update(g.id, touched({ hours_logged: addPlayHours(removePlayHours(g.hours_logged, s.minutes ?? 0), t.minutes) }));
  });
}

/** Remove a session (also Undo for Add time); its minutes come off the game's hours. */
export async function deletePlayTime(sessionId: string): Promise<void> {
  await db.transaction('rw', db.game_sessions, db.games, async () => {
    const s = await db.game_sessions.get(sessionId);
    if (!s || s.deleted_at || !s.ended_at) return;
    await db.game_sessions.update(s.id, touched({ deleted_at: now().toISOString() }));
    const g = await db.games.get(s.game_id);
    if (g) await db.games.update(g.id, touched({ hours_logged: removePlayHours(g.hours_logged, s.minutes ?? 0) }));
  });
}

/** Finished: hours-to-beat × 40 points (300–2,500), once per game, then badge checks. */
export async function finishGame(id: string): Promise<Outcome> {
  return db.transaction('rw', [db.games, db.game_sessions, db.ledger, db.inventory, db.achievements, db.habit_days, db.profiles, db.tasks, db.books], async () => {
    const g = await db.games.get(id);
    if (!g || g.status === 'finished' || g.deleted_at) return NOTHING;
    const open = await runningSession();
    if (open?.game_id === id) await endSession(open);
    const ts = now().toISOString();
    await db.games.update(id, touched({ status: 'finished' as const, finished_at: ts }));
    const day = await today();
    const existing = await db.ledger.where('kind').equals('game_finished').toArray();
    const delta = await appendLedger([grantOnce(gameFinishAward(id, paidHours(g), day), existing, ts)]);
    const ach = await checkAchievements();
    return { pts: delta.pts + ach.pts, unlocked: ach.unlocked };
  });
}

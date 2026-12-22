import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { ensureSeeded, pointsBalance, setClock } from './base';
import { addGame, addPlayTime, deletePlayTime, editPlayTime, moveToUpNext, playingGames, currentGame, finishGame, logPlay, removeGame, restoreHours, runningSession, setGameHours, setHltbHours, startPlaying, startSession, stopSession } from './gamesRepo';
import { checkAchievements } from './achievementsRepo';
import { lateSessionDay } from '../rules/media';

// 20:00 IST on 18 Dec 2026
let current = new Date('2026-12-18T14:30:00Z');
setClock(() => current);
const at = (iso: string) => {
  current = new Date(iso);
};

beforeEach(async () => {
  at('2026-12-18T14:30:00Z');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});

describe('games', () => {
  it('up to 3 games are Playing at once; starting one keeps the others playing', async () => {
    const a = await addGame({ title: ' Harbour Lights ', igdb_id: 1, cover_url: 'https://x/c.jpg', hltb_main_hours: 24.6 });
    at('2026-12-18T14:31:00Z');
    const b = await addGame({ title: 'Second', est_hours: 12 });
    at('2026-12-18T14:32:00Z');
    const c = await addGame({ title: 'Third', est_hours: 12 });
    at('2026-12-18T14:33:00Z');
    const d = await addGame({ title: 'Fourth', est_hours: 12 });
    expect(a).toMatchObject({ status: 'playing', title: 'Harbour Lights', platform: 'PS5', hltb_main_hours: 24.5 });
    expect([b.status, c.status, d.status]).toEqual(['playing', 'playing', 'backlog']);
    // A fourth can't start until one goes back to Up next; nothing is moved behind your back.
    expect(await startPlaying(d.id)).toBe(false);
    expect((await playingGames()).map((g) => g.title)).toEqual(['Harbour Lights', 'Second', 'Third']);
    await moveToUpNext(b.id);
    expect(await startPlaying(d.id)).toBe(true);
    expect((await db.games.get(a.id))?.status).toBe('playing');
    expect((await db.games.get(b.id))?.status).toBe('backlog');
    expect((await currentGame())?.id).toBe(a.id);
  });

  it('each game has its own timer and total; only one timer runs, and starting one stops and saves the other', async () => {
    const a = await addGame({ title: 'A', est_hours: 10 });
    const b = await addGame({ title: 'B', est_hours: 10 });
    await startSession(a.id);
    at('2026-12-18T15:30:00Z'); // +1 h
    await startSession(b.id);
    expect((await db.games.get(a.id))?.hours_logged).toBe(1);
    expect((await runningSession())?.game_id).toBe(b.id);
    at('2026-12-18T16:00:00Z');
    await stopSession();
    expect((await db.games.get(b.id))?.hours_logged).toBe(0.5);
    expect((await db.games.get(a.id))?.status).toBe('playing');
  });

  it('Add time saves a session on the day picked, can be edited and undone, and pays nothing', async () => {
    const g = await addGame({ title: 'A', est_hours: 10 });
    const before = await db.ledger.count();
    const s = await addPlayTime(g.id, 90, '2026-12-17'); // yesterday
    expect((await db.games.get(g.id))?.hours_logged).toBe(1.5);
    const row = await db.game_sessions.get(s.id);
    expect(row?.minutes).toBe(90);
    expect(row?.started_at.slice(0, 10)).toBe('2026-12-17');
    // Never counts as a late night.
    expect(lateSessionDay(row!.started_at, row!.ended_at)).toBeNull();
    await editPlayTime(s.id, 30, '2026-12-16');
    expect((await db.games.get(g.id))?.hours_logged).toBe(0.5);
    expect((await db.game_sessions.get(s.id))?.started_at.slice(0, 10)).toBe('2026-12-16');
    await deletePlayTime(s.id);
    expect((await db.games.get(g.id))?.hours_logged).toBe(0);
    expect(await pointsBalance()).toBe(0);
    expect(await db.ledger.count()).toBe(before);
    expect((await db.habit_days.toArray()).map((d) => d.day)).not.toContain('2026-12-17');
  });

  it('+30 min and +1 h fill the bar but give no points; undo restores the hours', async () => {
    const g = await addGame({ title: 'A', est_hours: 10 });
    await logPlay(g.id, 30);
    await logPlay(g.id, 60);
    expect((await db.games.get(g.id))?.hours_logged).toBe(1.5);
    expect(await pointsBalance()).toBe(0);
    await restoreHours(g.id, 0.5);
    expect((await db.games.get(g.id))?.hours_logged).toBe(0.5);
  });

  it('the session timer adds its minutes to the game when stopped', async () => {
    const g = await addGame({ title: 'A', est_hours: 10 });
    await startSession(g.id);
    expect(await runningSession()).toBeTruthy();
    at('2026-12-18T16:00:00Z'); // 90 minutes later
    expect(await stopSession()).toBe(90);
    expect(await runningSession()).toBeUndefined();
    expect((await db.games.get(g.id))?.hours_logged).toBe(1.5);
    expect(await stopSession()).toBe(0);
  });

  it('starting a timer on another game stops the first one', async () => {
    const a = await addGame({ title: 'A' });
    const b = await addGame({ title: 'B' });
    await startSession(a.id);
    at('2026-12-18T15:00:00Z');
    await startSession(b.id);
    expect((await runningSession())?.game_id).toBe(b.id);
    expect((await db.games.get(a.id))?.hours_logged).toBe(0.5);
  });

  it('finishing pays hours-to-beat × 40 (HowLongToBeat first), once', async () => {
    const g = await addGame({ title: 'A', hltb_main_hours: 25, est_hours: 60 });
    const out = await finishGame(g.id);
    expect(out).toMatchObject({ pts: 1000, xp: 1000, moment: 'win' });
    expect(await finishGame(g.id)).toMatchObject({ pts: 0 });
    expect(await pointsBalance()).toBe(1000);
    const row = (await db.ledger.where('kind').equals('game_finished').toArray())[0];
    expect(row).toMatchObject({ ref_type: 'game', ref_id: g.id, day: '2026-12-18' });
  });

  it('without HowLongToBeat the typed estimate is used; unknown hours pay the minimum', async () => {
    const a = await addGame({ title: 'A' });
    await setGameHours(a.id, 60);
    expect((await finishGame(a.id)).pts).toBe(2400);
    const b = await addGame({ title: 'B' });
    expect((await finishGame(b.id)).pts).toBe(300);
    const c = await addGame({ title: 'C', est_hours: 10 });
    await setHltbHours(c.id, 100);
    expect((await finishGame(c.id)).pts).toBe(2500);
  });

  it('finishing while the timer runs stops it first', async () => {
    const g = await addGame({ title: 'A', est_hours: 10 });
    await startSession(g.id);
    at('2026-12-18T15:30:00Z');
    await finishGame(g.id);
    expect(await runningSession()).toBeUndefined();
    expect((await db.games.get(g.id))).toMatchObject({ status: 'finished', hours_logged: 1 });
  });

  it('removing a game drops its running timer', async () => {
    const g = await addGame({ title: 'A' });
    await startSession(g.id);
    await removeGame(g.id);
    expect(await runningSession()).toBeUndefined();
    expect(await currentGame()).toBeUndefined();
  });

  it('five finished games unlock Garage full', async () => {
    for (let i = 0; i < 5; i++) await finishGame((await addGame({ title: `G${i}`, est_hours: 10 })).id);
    const codes = (await db.achievements.toArray()).map((a) => a.code);
    expect(codes).toContain('game_finisher');
    expect((await checkAchievements()).unlocked).toEqual([]);
  });

  it('a session that runs past midnight is a late night for Night owl reformed', async () => {
    const g = await addGame({ title: 'A' });
    at('2026-12-18T18:00:00Z'); // 23:30 IST
    await startSession(g.id);
    at('2026-12-18T19:00:00Z'); // 00:30 IST
    await stopSession();
    const s = (await db.game_sessions.toArray())[0];
    expect(s.minutes).toBe(60);
    const { lateSessionDay } = await import('../rules/media');
    expect(lateSessionDay(s.started_at, s.ended_at)).toBe('2026-12-18');
  });
});

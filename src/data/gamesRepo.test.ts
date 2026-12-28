import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { ensureSeeded, pointsBalance, setClock, updateSettings } from './base';
import { addGame, addPlayTime, deletePlayTime, editPlayTime, gameHours, moveToUpNext, playingGames, finishGame, logPlay, removeGame, runningSession, setAim, setGameHours, setLengths, startPlaying, startSession, stopSession } from './gamesRepo';
import { checkAchievements, computeStats } from './achievementsRepo';
import { getOrCreateDay } from './habitsRepo';
import { dayKey } from '../rules/day';
import { MY_DAY } from '../rules/myDay';
import { lateSessionDay } from '../rules/media';

// 20:00 IST on 18 Dec 2026
let current = new Date('2026-12-18T14:30:00Z');
setClock(() => current);
const at = (iso: string) => {
  current = new Date(iso);
};

/** Every saved play session: its day and minutes, oldest first. */
const savedPlay = async () =>
  (await db.game_sessions.filter((s) => !s.deleted_at).toArray())
    .sort((a, b) => a.started_at.localeCompare(b.started_at) || a.minutes! - b.minutes!)
    .map((s) => [dayKey(s.started_at, 0), s.minutes]);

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
    expect((await playingGames())[0].id).toBe(a.id);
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

  it('+30 min and +1 h raise the total once, save today as their day and give no points; undo puts both back', async () => {
    const g = await addGame({ title: 'A', est_hours: 10 });
    const before = await db.ledger.count();
    const half = await logPlay(g.id, 30);
    const hour = await logPlay(g.id, 60);
    expect((await db.games.get(g.id))?.hours_logged).toBe(1.5);
    expect(await savedPlay()).toEqual([['2026-12-18', 30], ['2026-12-18', 60]]);
    await deletePlayTime(hour!.id);
    await deletePlayTime(hour!.id); // a second tap on Undo
    expect((await db.games.get(g.id))?.hours_logged).toBe(0.5);
    expect(await savedPlay()).toEqual([['2026-12-18', 30]]);
    await deletePlayTime(half!.id);
    expect((await db.games.get(g.id))?.hours_logged).toBe(0);
    expect(await savedPlay()).toEqual([]);
    expect(await pointsBalance()).toBe(0);
    expect(await db.ledger.count()).toBe(before);
    expect(await logPlay('no-such-game', 60)).toBeNull();
    expect(await savedPlay()).toEqual([]);
  });

  it('+1 h just before and just after midnight is saved on the date on the phone', async () => {
    const g = await addGame({ title: 'A', est_hours: 10 });
    at('2026-12-31T18:29:00Z'); // 23:59 on the 31st
    await logPlay(g.id, 30);
    at('2026-12-31T18:31:00Z'); // 00:01 on 1 January
    await logPlay(g.id, 60);
    expect(await savedPlay()).toEqual([['2026-12-31', 30], ['2027-01-01', 60]]);
  });

  it('hours from before stay as they are and get no date', async () => {
    const g = await addGame({ title: 'A', est_hours: 40 });
    await db.games.update(g.id, { hours_logged: 12.5 });
    const s = await logPlay(g.id, 60);
    expect((await db.games.get(g.id))?.hours_logged).toBe(13.5);
    expect(await savedPlay()).toEqual([['2026-12-18', 60]]);
    await deletePlayTime(s!.id);
    expect((await db.games.get(g.id))?.hours_logged).toBe(12.5);
  });

  it('+1 h does not start, stop or change Night owl reformed; Add time does what it did', async () => {
    const g = await addGame({ title: 'A', est_hours: 10 });
    for (let d = 1; d <= 17; d++) await getOrCreateDay(`2026-12-${String(d).padStart(2, '0')}`);
    await db.habit_days.toCollection().modify({ status: 'done' });
    const s = await logPlay(g.id, 60);
    expect((await computeStats()).nightOwlRun).toBe(0);
    await editPlayTime(s!.id, 30, '2026-12-17'); // changed in the play log
    expect((await computeStats()).nightOwlRun).toBe(0);
    // Also when he is asleep at noon.
    await addPlayTime(g.id, 60, '2026-12-01');
    expect((await computeStats()).nightOwlRun).toBe(17);
    await updateSettings({ myDay: { ...MY_DAY, wake: '14:00', sleep: '06:00' } });
    await logPlay(g.id, 60);
    expect((await computeStats()).nightOwlRun).toBe(17);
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
    expect(out).toMatchObject({ pts: 1000 });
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
    await setLengths(c.id, { hltb_main_hours: 100, plus_hours: null, all_hours: null });
    expect((await finishGame(c.id)).pts).toBe(2500);
    // Playing for everything makes it longer, not worth more.
    const e = await addGame({ title: 'E' });
    await setLengths(e.id, { hltb_main_hours: 10, plus_hours: 20, all_hours: 60 });
    await setAim(e.id, 'all');
    expect(gameHours((await db.games.get(e.id))!)).toBe(60);
    expect((await finishGame(e.id)).pts).toBe(400);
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
    expect(await playingGames()).toEqual([]);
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

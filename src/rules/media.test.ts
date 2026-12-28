import { describe, expect, it } from 'vitest';
import { gameFinishDay, bookFinishAward, bookFinishDay, aimHours, gameFinishPoints, hoursToBeat, pagesGained, sessionMinutes, addPlayHours, lateSessionDay } from './media';

describe('books', () => {
  it('finishing a book gives +500 points', () => {
    const a = bookFinishAward('b1', '2026-12-17');
    expect(a.pts).toBe(500);
  });
  it('projects the finish day at 10 pages a day', () => {
    // 178 pages left → 18 reading days, the 18th is 17 days after today
    expect(bookFinishDay(142, 320, '2026-12-18')).toBe('2027-01-04');
    expect(bookFinishDay(310, 320, '2026-12-18')).toBe('2026-12-18');
    expect(bookFinishDay(320, 320, '2026-12-18')).toBe('2026-12-18');
    expect(bookFinishDay(0, null, '2026-12-18')).toBeNull();
  });
  it('counts only pages moved forward', () => {
    expect(pagesGained(142, 147)).toBe(5);
    expect(pagesGained(147, 120)).toBe(0);
  });
});

describe('games', () => {
  it('hours × 40 rounded to the nearest 50', () => {
    expect(gameFinishPoints(25)).toBe(1000);
    expect(gameFinishPoints(31)).toBe(1250); // 1240 → 1250
    expect(gameFinishPoints(30.5)).toBe(1200); // 1220 → 1200
  });
  it('minimum 300, maximum 2,500', () => {
    expect(gameFinishPoints(2)).toBe(300);
    expect(gameFinishPoints(120)).toBe(2500);
  });
  it('uses HowLongToBeat main story, else the estimate', () => {
    expect(hoursToBeat(22, 30)).toBe(22);
    expect(hoursToBeat(null, 30)).toBe(30);
  });
});

describe('what he plays for', () => {
  const g = { hltb_main_hours: 22, plus_hours: 40, all_hours: 95, aim: null };
  it('the story until he says otherwise; what nobody knows falls back', () => {
    expect([aimHours(g), aimHours({ ...g, aim: 'plus' }), aimHours({ ...g, aim: 'all' })]).toEqual([22, 40, 95]);
    expect(aimHours({ ...g, all_hours: null, aim: 'all' })).toBe(40);
    expect(aimHours({ hltb_main_hours: null, plus_hours: null, all_hours: 9, aim: 'plus' })).toBeNull();
  });
});

describe('when a game is through', () => {
  const played = (day: string, minutes: number) => ({ started_at: `${day}T14:00:00Z`, minutes });
  it('goes by the last two weeks', () => {
    // Seven hours in two weeks: half an hour a day.
    const two = [played('2026-12-20', 240), played('2026-12-25', 180), played('2026-12-01', 600)];
    expect(gameFinishDay(10, two, '2026-12-28')).toBe('2027-01-17');
    expect(gameFinishDay(0, two, '2026-12-28')).toBeNull();
    expect(gameFinishDay(400, two, '2026-12-28')).toBeNull();
    expect(gameFinishDay(10, [], '2026-12-28')).toBeNull();
  });
});

describe('play sessions', () => {
  it('counts whole minutes and caps a forgotten timer at 6 hours', () => {
    expect(sessionMinutes('2026-12-18T14:00:00Z', '2026-12-18T14:44:40Z')).toBe(45);
    expect(sessionMinutes('2026-12-18T14:00:00Z', '2026-12-18T13:00:00Z')).toBe(0);
    expect(sessionMinutes('2026-12-18T00:00:00Z', '2026-12-19T00:00:00Z')).toBe(360);
  });

  it('adds minutes to hours logged, to one decimal', () => {
    expect(addPlayHours(9, 30)).toBe(9.5);
    expect(addPlayHours(0, 20)).toBe(0.3);
    expect(addPlayHours(2, -10)).toBe(2);
  });

  // India time = UTC + 5:30.
  it('a session still going after midnight is late for that evening', () => {
    // 23:00 → 00:40 IST on the 18th/19th: late on the 18th.
    expect(lateSessionDay('2026-12-18T17:30:00Z', '2026-12-18T19:10:00Z')).toBe('2026-12-18');
    // Started 01:00 IST on the 19th: late on the 18th.
    expect(lateSessionDay('2026-12-18T19:30:00Z', '2026-12-18T20:30:00Z')).toBe('2026-12-18');
    // 21:00 → 23:50 IST: not late.
    expect(lateSessionDay('2026-12-18T15:30:00Z', '2026-12-18T18:20:00Z')).toBeNull();
    // Started 06:00 IST: morning play, not late.
    expect(lateSessionDay('2026-12-19T00:30:00Z', '2026-12-19T01:30:00Z')).toBeNull();
    // Still running from 22:00 IST: not late yet.
    expect(lateSessionDay('2026-12-18T16:30:00Z', null)).toBeNull();
  });
});

describe('a late game session with My day (asleep 2:00 to 9:00)', () => {
  const my = { wake: '09:00', sleep: '02:00' };
  const ist = (s: string) => new Date(`${s}:00+05:30`).toISOString();
  it.each([
    ['2026-12-22T23:00', '2026-12-23T01:30', null],
    ['2026-12-22T23:00', '2026-12-23T02:10', '2026-12-22'],
    ['2026-12-23T00:30', '2026-12-23T01:59', null],
    ['2026-12-23T03:00', '2026-12-23T04:00', '2026-12-22'],
    ['2026-12-23T09:00', '2026-12-23T10:00', null],
  ])('%s to %s: %s', (a, b, day) => expect(lateSessionDay(ist(a), ist(b), my)).toBe(day));
});

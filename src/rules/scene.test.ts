import { describe, expect, it } from 'vitest';
import { activityNow, isNightOutside, liveDay, nowScene, outForSecret, type LiveDay, type SceneInput } from './scene';
import { MY_DAY } from './myDay';

const at = (hm: string, day = '2026-12-22') => Date.parse(`${day}T${hm}:00+05:30`);
const iso = (hm: string, day?: string) => new Date(at(hm, day)).toISOString();
const day = (p: Partial<LiveDay>): LiveDay => ({ id: 'd', kind: 'date_day', date: '2026-12-22', started_at: null, ...p });
const base: SceneInput = { now: at('15:00'), specialDays: [], goodnightDay: null, quiet: { start: '22:30', end: '07:30' }, focusRunning: false, gameRunning: false, lastPagesAt: null };

describe('what Ro is doing', () => {
  it('walks when nothing else is going on', () => expect(activityNow(base)).toBe('walk'));
  it('works through the list, first match first', () => {
    const all: SceneInput = {
      ...base,
      now: at('23:00'),
      specialDays: [day({ id: 'm', kind: 'movie_night', started_at: iso('22:00') }), day({ started_at: iso('11:00') })],
      goodnightDay: '2026-12-22',
      focusRunning: true,
      gameRunning: true,
      lastPagesAt: iso('22:50'),
    };
    expect(activityNow(all)).toBe('date');
    expect(activityNow({ ...all, specialDays: [all.specialDays[0]] })).toBe('movie');
    expect(activityNow({ ...all, specialDays: [{ ...all.specialDays[0], apart: true }] })).toBe('movie_apart');
    expect(activityNow({ ...all, specialDays: [day({})] })).toBe('sleep');
    const evening = { ...all, now: at('21:00'), goodnightDay: null, lastPagesAt: iso('20:45'), specialDays: [day({})] };
    expect(activityNow(evening)).toBe('work');
    expect(activityNow({ ...evening, focusRunning: false })).toBe('game');
    expect(activityNow({ ...evening, focusRunning: false, gameRunning: false })).toBe('read');
    expect(activityNow({ ...evening, focusRunning: false, gameRunning: false, lastPagesAt: null })).toBe('ready');
  });
  it('sleeps in quiet hours, or once goodnight is said, until the next day', () => {
    expect(activityNow({ ...base, now: at('23:00') })).toBe('sleep');
    expect(activityNow({ ...base, now: at('07:29') })).toBe('sleep');
    expect(activityNow({ ...base, now: at('07:30') })).toBe('walk');
    expect(activityNow({ ...base, now: at('21:40'), goodnightDay: '2026-12-22' })).toBe('sleep');
    expect(activityNow({ ...base, now: at('09:00', '2026-12-23'), goodnightDay: '2026-12-22' })).toBe('walk');
  });
  it('reads for half an hour after pages are logged', () => {
    expect(activityNow({ ...base, lastPagesAt: iso('14:31') })).toBe('read');
    expect(activityNow({ ...base, lastPagesAt: iso('14:30') })).toBe('walk');
    expect(activityNow({ ...base, lastPagesAt: iso('15:10') })).toBe('walk');
  });
  it('a date day is live on its day only, a movie night for six hours, and neither once deleted', () => {
    const now = at('15:00');
    expect(liveDay([day({ started_at: iso('11:00') })], now)?.id).toBe('d');
    expect(liveDay([day({ started_at: iso('11:00', '2026-12-21') })], now)).toBeNull();
    expect(liveDay([day({ started_at: iso('11:00'), deleted_at: iso('12:00') })], now)).toBeNull();
    const film = day({ kind: 'movie_night', started_at: iso('22:00', '2026-12-21') });
    expect(liveDay([film], at('00:30'))?.id).toBe('d');
    expect(liveDay([film], at('04:00'))).toBeNull();
  });
  it('goes dark in the evening', () => {
    expect(isNightOutside(18 * 60 + 59)).toBe(false);
    expect(isNightOutside(19 * 60)).toBe(true);
    expect(isNightOutside(5 * 60)).toBe(true);
    expect(isNightOutside(6 * 60)).toBe(false);
  });
});

describe('with My day', () => {
  const at = (s: string) => Date.parse(`${s}:00+05:30`);
  const base = { rolloverMin: 180, specialDays: [], goodnightDay: null, quiet: { start: '00:00', end: '00:00' }, focusRunning: false, gameRunning: false, lastPagesAt: null, myDay: MY_DAY };
  it('at 00:30 he plays; from 2:00 he sleeps, quiet hours or not; Goodnight sends him to bed early', () => {
    expect(activityNow({ ...base, now: at('2026-12-23T00:30') })).toBe('game');
    expect(activityNow({ ...base, now: at('2026-12-23T02:00') })).toBe('sleep');
    expect(activityNow({ ...base, now: at('2026-12-23T00:30'), goodnightDay: '2026-12-22' })).toBe('sleep');
  });
  it('what really happens comes before the usual', () => {
    expect(activityNow({ ...base, now: at('2026-12-22T12:00') })).toBe('work');
    expect(activityNow({ ...base, now: at('2026-12-22T12:00'), gameRunning: true })).toBe('game');
    expect(activityNow({ ...base, now: at('2026-12-22T23:30'), focusRunning: true })).toBe('work');
    expect(activityNow({ ...base, now: at('2026-12-22T12:00'), lastPagesAt: new Date(at('2026-12-22T11:50')).toISOString() })).toBe('read');
  });
  it('in his free time he is outside while a street secret is there that was never found', () => {
    const none = new Set<string>();
    const egg = new Set(['painted_egg']);
    const sunday = nowScene({ ...base, now: at('2026-12-27T18:00') });
    expect(outForSecret(sunday, egg, none)).toBe(true);
    expect(outForSecret(sunday, egg, egg)).toBe(false);
    // The alligator is there all day, every day: he doesn't stay out for it.
    expect(outForSecret(sunday, new Set(['alligator_hat']), none)).toBe(false);
    expect(outForSecret(nowScene({ ...base, now: at('2026-12-22T18:00') }), egg, none)).toBe(false);
    expect(outForSecret(nowScene({ ...base, now: at('2026-12-27T18:00'), gameRunning: true }), egg, none)).toBe(false);
  });
});

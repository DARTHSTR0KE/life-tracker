import { lunches } from './lunch';
import { describe, expect, it } from 'vitest';
import { MY_DAY } from './myDay';
import { PICTURES } from './scene';
import { sunTimes } from './sun';
import { watchNow } from './watchNow';
import { pictureNumber } from './watchPictures';
import { sceneAt, type SceneAhead } from './widgetMoments';

const at = (s: string) => Date.parse(`${s}:00+05:30`);
const base = (now: string, over: Partial<SceneAhead> = {}): SceneAhead => ({
  now: at(now), rolloverMin: 0, myDay: MY_DAY, quiet: { start: '02:00', end: '09:00' }, goodnightDay: null, gameRunning: false, lastPagesAt: null,
  specialDays: [], plans: [], partner: 'Ar', focus: null, light: 'sun', ...over,
});
/** "work day" at a moment. */
const shown = (i: SceneAhead, s: string) => {
  const m = watchNow(i).list.filter((x) => x.from <= at(s)).at(-1)!;
  return `${PICTURES.find((p) => pictureNumber(p) === m.n)} ${m.night ? 'night' : 'day'}`;
};

describe('what the watch shows from now on', () => {
  const tuesday = '2026-12-22T10:24';
  it('is the phone’s picture and light, at any minute until 36 hours on', () => {
    const dinner = { id: 'p', title: 'Dinner', start_date: '2026-12-22', end_date: null, time: '20:30', kind: 'dinner', deleted_at: null } as never;
    const i = base(tuesday, { plans: [dinner], lunch: lunches('13:00'), focus: { title: 'Call the bank', ends: at('2026-12-22T10:50') } });
    const { list, to } = watchNow(i);
    expect(to).toBeGreaterThanOrEqual(i.now + 36 * 3_600_000);
    for (let t = i.now; t < to; t += 7 * 60_000) {
      const m = list.filter((x) => x.from <= t).at(-1)!;
      const { picture, light } = sceneAt(i, t);
      expect([m.n, m.night], new Date(t).toISOString()).toEqual([pictureNumber(picture), light === 'night']);
    }
    expect(shown(i, tuesday)).toBe('call day');
    expect(shown(i, '2026-12-22T10:50')).not.toBe('call day');
    expect(shown(i, '2026-12-22T13:10')).toBe('eat day');
  });
  it('a clock ends when it would, a game after three hours', () => {
    const work = base('2026-12-22T23:10', { focus: { title: 'Site copy', ends: at('2026-12-22T23:35') } });
    expect(shown(work, '2026-12-22T23:34')).toBe('work night');
    expect(shown(work, '2026-12-22T23:35')).toBe('home night');
    const game = base('2026-12-22T20:00', { gameRunning: true, stepsMissing: true });
    expect(shown(game, '2026-12-22T22:59')).toBe('game night');
    expect(shown(game, '2026-12-22T23:00')).toBe('steps night');
  });
  it('day and night come with the sun, or as he has set them', () => {
    const { set } = sunTimes('2026-12-22');
    const hm = (m: number) => `2026-12-22T${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    expect(shown(base(tuesday), hm(set - 1))).toMatch(/day$/);
    expect(shown(base(tuesday), hm(set))).toMatch(/night$/);
    expect(watchNow(base(tuesday, { light: 'day' })).list.every((m) => !m.night)).toBe(true);
    expect(watchNow(base(tuesday, { light: 'night' })).list.every((m) => m.night)).toBe(true);
  });
  it('ten minutes later the same day says the same, so the watch hears nothing new', () => {
    expect(watchNow(base('2026-12-22T10:34'))).toEqual(watchNow(base(tuesday)));
    expect(watchNow(base(tuesday)).list.length).toBeLessThan(30);
    expect(watchNow(base(tuesday)).list[0].from).toBe(0);
  });
  it('“Only my own things”: only him', () => {
    const film = { id: 'p', title: 'Film', start_date: '2026-12-22', end_date: null, time: '20:30', kind: 'movie', with_name: 'Ar', deleted_at: null } as never;
    expect(shown(base(tuesday, { plans: [film] }), '2026-12-22T21:00')).toBe('cinema_2 night');
    expect(shown(base(tuesday, { plans: [film], onlyMine: true }), '2026-12-22T21:00')).toBe('cinema_1 night');
  });
});

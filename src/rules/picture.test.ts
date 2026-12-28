import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MY_DAY } from './myDay';
import { FRIENDS, PARTNER, type PlanKind } from './planKinds';
import type { TimedPlan } from './planTime';
import { isCall, lightOf, NIGHT_ONLY, pictureNow, PICTURES, type PictureInput } from './scene';
import type { Who } from './who';

const at = (hm: string, day = '2026-12-24') => Date.parse(`${day}T${hm}:00+05:30`);
const iso = (hm: string, day?: string) => new Date(at(hm, day)).toISOString();
const base: PictureInput = { now: at('16:00'), specialDays: [], goodnightDay: null, quiet: { start: '22:30', end: '07:30' }, myDay: MY_DAY, focusOn: null, gameRunning: false, lastPagesAt: null, partner: 'Coony', lunch: { at: '13:30', min: 45 } };
const pic = (o: Partial<PictureInput> = {}, hm?: string, day?: string) => pictureNow({ ...base, ...o, ...(hm ? { now: at(hm, day) } : {}) });
const plan = (kind: PlanKind, who: Who, o: object = {}) => ({ id: 'p', title: 'X', start_date: '2026-12-24', end_date: null, time: '15:30', place: '', kind, who, deleted_at: null, ...o }) as unknown as TimedPlan & { who: Who };
const live = (kind: 'date_day' | 'movie_night', o: object = {}) => ({ id: 'd', kind, date: '2026-12-24', started_at: iso('15:00'), ...o });

it('every picture is there, in every world and light', () => {
  const list = JSON.parse(readFileSync('art/scenes.json', 'utf8')).scenes as Record<string, { light: string[] }>;
  for (const p of PICTURES) {
    expect(list[p]?.light, p).toEqual(NIGHT_ONLY.includes(p) ? ['night'] : ['day', 'night']);
    for (const w of ['vice', 'skyline', 'first-light']) for (const l of list[p].light) for (const f of [`phone/${w}/${l}/${p}.webp`, `phone/${w}/${l}/${p}.webm`, `laptop/${w}/${l}/${p}.webp`]) expect(existsSync(`art/${f}`), f).toBe(true);
  }
  expect(lightOf('cinema_1', 'day')).toBe('night');
  expect(lightOf('work', 'day')).toBe('day');
});

it('a pretend Thursday [9]', () => {
  const day = (hm: string, o: Partial<PictureInput> = {}, d?: string) => pic(o, hm, d);
  expect([
    day('08:30'), day('09:20'), day('11:05', { unplanned: true }), day('11:10', { mentor: 'morning', unplanned: true }), day('11:30', { focusOn: 'Website copy' }), day('12:10', { mentor: 'asks' }), day('13:40'), day('14:15'), day('14:20', { focusOn: 'Call Naveed' }), day('21:38', { focusOn: 'Pack for Alibaug' }), day('17:00', { exercising: true }), day('23:10', { stepsMissing: true }), day('23:30'), day('00:30', { lastFun: 'read' }, '2026-12-25'), day('01:00', { goodnightDay: '2026-12-24' }, '2026-12-25'), day('02:30', {}, '2026-12-25'),
  ]).toEqual(['sleep', 'coffee', 'plan', 'mentor', 'work', 'chai', 'eat', 'work', 'call', 'pack', 'pushups', 'steps', 'home', 'read', 'sleep', 'sleep']);
});

describe('plans, for each who', () => {
  const each = (kind: PlanKind, o: object = {}) => (['me', 'both', 'friends'] as const).map((who) => pic({ plans: [plan(kind, who, o)] }));
  it('has the picture of the kind', () => {
    expect(each('movie')).toEqual(['cinema_1', 'cinema_2', 'cinema_1']);
    expect(each('show')).toEqual(['show', 'show_2', 'show']);
    expect(each('comic_con')).toEqual(['comic', 'comic_2', 'comic']);
    expect(each('wedding')).toEqual(['wedding_1', 'wedding_2', 'wedding_3']);
    expect(each('dinner')).toEqual(['eat', 'dinner', 'friends']);
    expect(each('friends')[2]).toBe('friends');
    expect(each('gym')).toEqual(['gym', 'gym', 'gym']);
    expect(each('trip', { going_by: 'two_wheeler' })).toEqual(['bike', 'bike_2', 'bike']);
    expect(each('trip', { going_by: 'ferry' })).toEqual(['ferry', 'ferry_2', 'ferry']);
    expect(each('trip')).toEqual(['walk', 'date', 'friends']);
    expect(each('other')).toEqual(['work', 'work', 'work']);
  });
  it('an old plan without a "who" says it by its name', () => {
    expect(pic({ plans: [plan('movie', null as never, { with_name: PARTNER })] })).toBe('cinema_2');
    expect(pic({ plans: [plan('dinner', null as never, { with_name: FRIENDS })] })).toBe('friends');
  });
  it('from leaving home until the end, not before; a wedding without a time all day', () => {
    const film = [plan('movie', 'me', { time: '21:00', leave_at: '20:20' })];
    expect([pic({ plans: film }, '20:19'), pic({ plans: film }, '20:20'), pic({ plans: film }, '23:59'), pic({ plans: film }, '00:01', '2026-12-25')]).toEqual(['work', 'cinema_1', 'cinema_1', 'game']);
    expect(pic({ plans: [plan('wedding', 'me', { time: null })] })).toBe('wedding_1');
    expect(pic({ plans: [plan('movie', 'me', { time: null })] })).toBe('work');
  });
  it('packs on the evening before a trip until the bag is packed, and walks where he went', () => {
    const goa = (o: object = {}) => [plan('trip', 'me', { start_date: '2026-12-25', end_date: '2026-12-28', time: '10:00', going_by: 'flight', ...o })];
    expect(pic({ plans: goa() }, '17:59')).toBe('work');
    expect(pic({ plans: goa({ bag: [{ done: false }] }) }, '18:40')).toBe('pack');
    expect(pic({ plans: goa({ bag: [{ done: true }] }) }, '18:40')).toBe('work');
    expect(pic({ plans: goa() }, '16:00', '2026-12-26')).toBe('walk');
    expect(pic({ plans: goa() }, '03:00', '2026-12-26')).toBe('sleep');
  });
  it('a call from the calendar, only while it is on', () => {
    const call = [plan('other', null as never, { event: true, title: 'Client call', end_time: '16:30' })];
    expect([pic({ plans: call }), pic({ plans: call }, '16:30')]).toEqual(['call', 'work']);
    expect(['Weekly stand-up', 'Zoom with Naveed', '1:1 with Meher', 'Called off', 'Callback list'].map(isCall)).toEqual([true, true, true, false, false]);
  });
});

it('the two of them first', () => {
  expect(pic({ specialDays: [live('date_day')], focusOn: 'X' })).toBe('date');
  expect(pic({ specialDays: [live('movie_night')] })).toBe('movie');
  expect(pic({ specialDays: [live('movie_night', { apart: true })] })).toBe('apart');
  expect(pic({ specialDays: [live('movie_night', { who: 'me' })] })).toBe('movie_1');
});
it('what he does, first match first', () => {
  const all = { focusOn: 'Reel', mentor: 'asks', gameRunning: true, lastPagesAt: iso('15:50'), exercising: true, unplanned: true, allDone: true } as const;
  expect(pic(all)).toBe('work');
  expect(pic({ ...all, focusOn: null })).toBe('chai');
  expect(pic({ ...all, focusOn: null, mentor: null })).toBe('game');
  expect(pic({ ...all, focusOn: null, mentor: null, gameRunning: false })).toBe('read');
  expect(pic({ ...all, focusOn: null, mentor: null, gameRunning: false, lastPagesAt: null })).toBe('pushups');
  expect(pic({ unplanned: true, allDone: true })).toBe('plan');
  expect(pic({ allDone: true })).toBe('rest');
  expect([pic({}, '14:14'), pic({}, '14:15'), pic({ lunch: null }, '14:00')]).toEqual(['eat', 'work', 'work']);
});
it('at the weekend: out until noon, then what he chose', () => {
  const sat = (hm: string, weekend: 'game' | 'out' | 'read' = 'game') => pic({ myDay: { ...MY_DAY, weekend }, lunch: null }, hm, '2026-12-26');
  expect([sat('10:00'), sat('12:00'), sat('22:00', 'read'), sat('15:00', 'out')]).toEqual(['walk', 'game', 'read', 'walk']);
  expect(pic({ lunch: null }, '01:00', '2026-12-27')).toBe('game');
});

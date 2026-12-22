import { describe, expect, it } from 'vitest';
import { asleepAt, barPlaces, bedtimeOf, between, fitDay, moveBar, dayPart, lineHours, MY_DAY, plainTime, shift, usualActivity, wakingDay, workDaysText, wrapUpNow, type MyDay } from './myDay';

const at = (s: string) => Date.parse(`${s}:00+05:30`);
// 21 Dec 2026 is a Monday; 26 and 27 are the weekend.
const does = (s: string, my: MyDay = MY_DAY) => usualActivity(at(s), my);

describe('clock windows', () => {
  it.each([
    ['23:59', true],
    ['00:00', true],
    ['01:59', true],
    ['02:00', false],
    ['11:00', false],
    ['23:00', true],
  ])('23:00 to 02:00 holds %s: %s', (t, yes) => expect(between(Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), '23:00', '02:00')).toBe(yes));
  it('the same time twice is never', () => expect(between(600, '10:00', '10:00')).toBe(false));
  it('shifts across midnight', () => {
    expect(shift('02:00', -30)).toBe('01:30');
    expect(shift('00:15', -30)).toBe('23:45');
    expect(bedtimeOf(MY_DAY)).toBe('01:30');
    expect(plainTime('09:05')).toBe('9:05');
    expect(plainTime('00:30')).toBe('0:30');
  });
});

describe('what Ro does when nothing else is on', () => {
  it.each([
    ['2026-12-22T08:59', 'sleep'],
    ['2026-12-22T09:00', 'walk'],
    ['2026-12-22T10:59', 'walk'],
    ['2026-12-22T11:00', 'work'],
    ['2026-12-22T22:59', 'work'],
    ['2026-12-22T23:00', 'game'],
    ['2026-12-23T00:30', 'game'],
    ['2026-12-23T01:59', 'game'],
    ['2026-12-23T02:00', 'sleep'],
    // Friday night runs into Saturday; Sunday night into Monday.
    ['2026-12-26T01:00', 'game'],
    ['2026-12-26T12:00', 'game'],
    ['2026-12-28T00:30', 'game'],
    ['2026-12-28T12:00', 'work'],
  ])('%s: %s', (t, a) => expect(does(t)).toBe(a));
  it('weekends follow the choice', () => {
    expect(does('2026-12-26T15:00', { ...MY_DAY, weekend: 'out' })).toBe('walk');
    expect(does('2026-12-26T15:00', { ...MY_DAY, weekend: 'read' })).toBe('read');
    expect(does('2026-12-26T03:00', { ...MY_DAY, weekend: 'read' })).toBe('sleep');
  });
  it('work may cross midnight', () => {
    const night: MyDay = { ...MY_DAY, wake: '14:00', sleep: '06:00', work: { start: '18:00', end: '02:00' } };
    expect(does('2026-12-22T15:00', night)).toBe('walk');
    expect(does('2026-12-23T01:00', night)).toBe('work');
    expect(does('2026-12-23T03:00', night)).toBe('game');
    // Friday's shift still counts after midnight on Saturday.
    expect(does('2026-12-26T01:00', night)).toBe('work');
  });
  it('knows whose day a night belongs to', () => {
    expect(wakingDay(at('2026-12-26T01:00'), MY_DAY)).toBe('2026-12-25');
    expect(dayPart(at('2026-12-27T01:00'), MY_DAY)).toBe('weekend');
    expect(asleepAt(at('2026-12-27T02:00'), MY_DAY)).toBe(true);
  });
});

describe('the wrap up', () => {
  const up = (t: string, rule = 180, my = MY_DAY) => wrapUpNow(at(t), my, rule);
  it('is offered from midnight until the new day, for a 02:00 sleeper', () => {
    expect(up('2026-12-22T21:30')).toBe(false);
    expect(up('2026-12-22T23:59')).toBe(false);
    expect(up('2026-12-23T00:00')).toBe(true);
    expect(up('2026-12-23T02:30')).toBe(true);
    expect(up('2026-12-23T03:00')).toBe(false);
  });
  it('ends with the day when days start at midnight', () => {
    const early = { ...MY_DAY, sleep: '22:30', wake: '07:30' };
    expect(up('2026-12-22T20:30', 0, early)).toBe(true);
    expect(up('2026-12-22T23:30', 0, early)).toBe(true);
    expect(up('2026-12-23T00:10', 0, early)).toBe(false);
  });
});

it('the line on the laptop runs from waking to sleep', () => {
  expect(lineHours(MY_DAY)).toEqual([9, 26]);
  expect(lineHours({ wake: '07:30', sleep: '22:30' })).toEqual([7, 23]);
});
it('says the working days plainly', () => {
  expect(workDaysText([1, 2, 3, 4, 5])).toBe('Mon to Fri');
  expect(workDaysText([1, 3, 5])).toBe('Mon, Wed, Fri');
  expect(workDaysText([0, 6])).toBe('Sat, Sun');
  expect(workDaysText([0, 1, 2, 3, 4, 5, 6])).toBe('Every day');
  expect(workDaysText([])).toBe('None');
});

describe('changing the hours', () => {
  const hours = (m: MyDay) => [m.wake, m.work.start, m.work.end, m.sleep];
  it('the bar moves in quarter hours and its lines never pass each other', () => {
    expect(barPlaces(MY_DAY)).toEqual({ start: 120, end: 840, sleep: 1020 });
    expect(hours(moveBar(MY_DAY, 'end', 1000))).toEqual(['09:00', '11:00', '01:45', '02:00']);
    expect(hours(moveBar(MY_DAY, 'end', 5000))).toEqual(['09:00', '11:00', '02:00', '02:00']);
    expect(hours(moveBar(MY_DAY, 'start', -50))).toEqual(['09:00', '09:00', '23:00', '02:00']);
    expect(hours(moveBar(MY_DAY, 'sleep', 100))).toEqual(['09:00', '11:00', '23:00', '23:00']);
    expect(hours(moveBar(MY_DAY, 'sleep', 5000))).toEqual(['09:00', '11:00', '23:00', '08:45']);
  });
  it('typed times keep the order: the others give way', () => {
    expect(hours(fitDay({ ...MY_DAY, wake: '12:00' }, 'wake'))).toEqual(['12:00', '12:00', '23:00', '02:00']);
    expect(hours(fitDay({ ...MY_DAY, sleep: '22:00' }, 'sleep'))).toEqual(['09:00', '11:00', '22:00', '22:00']);
    expect(hours(fitDay({ ...MY_DAY, work: { start: '08:00', end: '17:00' } }, 'work'))).toEqual(['08:00', '08:00', '17:00', '02:00']);
    expect(hours(fitDay({ ...MY_DAY, work: { start: '15:00', end: '03:00' } }, 'work'))).toEqual(['09:00', '15:00', '03:00', '03:00']);
    expect(hours(fitDay(MY_DAY, 'wake'))).toEqual(hours(MY_DAY));
  });
});

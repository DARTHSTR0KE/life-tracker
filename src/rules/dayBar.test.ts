import { describe, expect, it } from 'vitest';
import { barAt, moveHandle } from './dayBar';
import { MY_DAY } from './myDay';

describe('the two bars of My day', () => {
  it('run from six to six', () => {
    expect([barAt('06:00'), barAt('09:00'), barAt('02:00'), barAt('05:45')]).toEqual([0, 180, 1200, 1425]);
  });
  it('a handle moves in quarter hours', () => {
    expect(moveHandle(MY_DAY, 'start', 367).work.start).toBe('12:00');
    expect(moveHandle(MY_DAY, 'sleep', 1238).sleep).toBe('02:45');
  });
  it('work stays inside the waking hours, and its end after its start', () => {
    expect(moveHandle(MY_DAY, 'start', 0).work.start).toBe('09:00');
    expect(moveHandle(MY_DAY, 'start', 1400).work.start).toBe('23:00');
    expect(moveHandle(MY_DAY, 'end', 1400).work.end).toBe('02:00');
  });
  it('waking later or sleeping earlier cuts work short, and an hour awake is the least', () => {
    expect(moveHandle(MY_DAY, 'wake', 480)).toMatchObject({ wake: '14:00', work: { start: '14:00', end: '23:00' } });
    expect(moveHandle(MY_DAY, 'sleep', 600)).toMatchObject({ sleep: '16:00', work: { start: '11:00', end: '16:00' } });
    expect(moveHandle(MY_DAY, 'wake', 1400).wake).toBe('01:00');
    expect(moveHandle(MY_DAY, 'sleep', 0).sleep).toBe('10:00');
  });
  it('someone who sleeps after six is not pushed around by the edge of the bar', () => {
    const late = { ...MY_DAY, wake: '15:00', sleep: '07:00', work: { start: '17:00', end: '01:00' } };
    expect(moveHandle(late, 'start', barAt('18:00')).work.start).toBe('18:00');
    expect(moveHandle(late, 'wake', barAt('14:00')).wake).toBe('14:00');
  });
});

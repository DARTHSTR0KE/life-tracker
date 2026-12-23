import { describe, expect, it } from 'vitest';
import { changeRollover, dayKey, type DayRule } from './day';
import { eveningOf, lastNight, MY_DAY, settlesAt } from './myDay';
import { streakView } from './streak';

const at = (s: string) => Date.parse(`${s}:00+05:30`);
const MIN = 60_000;

describe('the date is the calendar date, and a day is settled when he sleeps', () => {
  it('every minute from 23:55 to 02:05', () => {
    for (let t = at('2026-12-23T23:55'); t <= at('2026-12-24T02:05'); t += MIN) {
      const clock = new Date(t + 5.5 * 60 * MIN).toISOString();
      // What the phone says.
      expect(dayKey(t)).toBe(clock.slice(0, 10));
      const up = clock >= '2026-12-24T00:00' && clock < '2026-12-24T02:00';
      expect(lastNight(t, 0, MY_DAY)).toBe(up ? '2026-12-23' : null);
      expect(eveningOf(t, 0, MY_DAY)).toBe(clock < '2026-12-24T02:00' ? '2026-12-23' : '2026-12-24');
      // Without "My day" the day is over at midnight.
      expect(lastNight(t, 0, null)).toBeNull();
    }
  });
  it('someone who sleeps before midnight, or at midnight', () => {
    for (const sleep of ['22:30', '00:00']) {
      expect(settlesAt('2026-12-23', 0, { wake: '07:00', sleep })).toBe(at('2026-12-24T00:00'));
      expect(lastNight(at('2026-12-24T00:00'), 0, { wake: '07:00', sleep })).toBeNull();
    }
  });
  it('someone who works at night', () => expect(settlesAt('2026-12-23', 0, { wake: '14:00', sleep: '06:00' })).toBe(at('2026-12-24T06:00')));
  it('his own settings: the 3:00 start is kept as past until 24 Dec 03:00', () => {
    const rule: DayRule = { min: 0, past: [{ min: 180, until: at('2026-12-24T03:00') }] };
    expect(dayKey(at('2026-12-24T00:43'), rule)).toBe('2026-12-23');
    expect(settlesAt('2026-12-23', rule, MY_DAY)).toBe(at('2026-12-24T03:00'));
    expect(lastNight(at('2026-12-24T00:43'), rule, MY_DAY)).toBeNull();
    expect(settlesAt('2026-12-24', rule, MY_DAY)).toBe(at('2026-12-25T02:00'));
    expect(dayKey(at('2026-12-25T00:43'), rule)).toBe('2026-12-25');
    expect(lastNight(at('2026-12-25T00:43'), rule, MY_DAY)).toBe('2026-12-24');
    // Going back to midnight in the app does the same.
    expect(changeRollover(180, 0, at('2026-12-24T00:43'))).toEqual(rule);
  });
});

describe('the streak while last night is still open', () => {
  const closed = [
    { day: '2026-12-21', status: 'done' as const },
    { day: '2026-12-22', status: 'full' as const },
  ];
  const now = (night: number, today: number, extra: typeof closed | { day: string; status: 'missed' | 'frozen' }[] = []) => streakView([...closed, ...extra], '2026-12-24', today, { day: '2026-12-23', count: night });
  it('nothing is lost yet, whatever got done', () => {
    expect(now(2, 0)).toMatchObject({ streak: 2, best: 2, repairable: null, comeback: false });
    expect(now(3, 0)).toMatchObject({ streak: 3, best: 3 });
    expect(now(4, 3)).toMatchObject({ streak: 4, best: 4 });
  });
  it('a streak is only counted on for a badge once last night is good', () => {
    expect(now(2, 3).sure).toBe(1);
    expect(now(3, 3).sure).toBe(4);
    expect(now(4, 4).fullRun).toBe(3);
  });
  it('an older app that closed the day at midnight changes nothing before he sleeps', () => {
    expect(now(2, 0, [{ day: '2026-12-23', status: 'missed' }])).toMatchObject({ streak: 2, repairable: null, comeback: false });
    expect(now(3, 0, [{ day: '2026-12-23', status: 'missed' }])).toMatchObject({ streak: 3, repairable: null });
  });
  it('and once he sleeps it is as always', () => {
    const missed = streakView([...closed, { day: '2026-12-23', status: 'missed' as const }], '2026-12-24', 3, null);
    expect(missed).toMatchObject({ streak: 1, best: 2, repairable: '2026-12-23', comeback: true, sure: 1 });
  });
});

import { describe, expect, it } from 'vitest';
import { changeRollover, dayKey, dayStart, minuteOfDay, timeInDay, type DayRule } from './day';

const at = (s: string) => Date.parse(`${s}:00+05:30`);
const D = '2026-12-23';

/** Every quarter of an hour over three days, as the app would see them after the change. */
function walk(rule: DayRule, from: string, to: string) {
  const keys: { t: number; day: string }[] = [];
  for (let t = at(from); t <= at(to); t += 15 * 60_000) keys.push({ t, day: dayKey(t, rule) });
  return keys;
}

describe('changing when a new day starts', () => {
  const cases: [name: string, now: string, from: number, to: number][] = [
    ['00:00 to 03:00 at 00:30', '2026-12-23T00:30', 0, 180],
    ['00:00 to 03:00 at 02:30', '2026-12-23T02:30', 0, 180],
    ['00:00 to 03:00 at 10:00', '2026-12-23T10:00', 0, 180],
    ['03:00 back to 00:00 at 00:30', '2026-12-23T00:30', 180, 0],
    ['03:00 back to 00:00 at 02:30', '2026-12-23T02:30', 180, 0],
    ['03:00 back to 00:00 at 10:00', '2026-12-23T10:00', 180, 0],
  ];
  it.each(cases)('%s: today stays today, and no day comes back or is skipped', (_, now, from, to) => {
    const rule = changeRollover(from, to, at(now));
    expect(dayKey(at(now), rule)).toBe(dayKey(at(now), from));
    // Everything before the change is on the day it was on.
    for (const { t, day } of walk(rule, '2026-12-21T00:00', now)) expect(day).toBe(dayKey(t, from));
    // From then on the days only go forward, one at a time.
    const seen = walk(rule, '2026-12-21T00:00', '2026-12-26T12:00').map((k) => k.day);
    for (let i = 1; i < seen.length; i++) expect([0, 1]).toContain((Date.parse(seen[i]) - Date.parse(seen[i - 1])) / 86_400_000);
    // The new start holds from the next day on.
    expect(dayKey(at('2026-12-25T02:59'), rule)).toBe(dayKey(at('2026-12-25T02:59'), to));
    expect(dayKey(at('2026-12-25T03:00'), rule)).toBe(dayKey(at('2026-12-25T03:00'), to));
  });

  it.each(cases)('%s: a day starts exactly where the keys change', (_, now, from, to) => {
    const rule = changeRollover(from, to, at(now));
    for (const day of ['2026-12-21', '2026-12-22', D, '2026-12-24', '2026-12-25']) {
      const s = dayStart(day, rule).getTime();
      expect(dayKey(s, rule)).toBe(day);
      expect(dayKey(s - 60_000, rule) < day).toBe(true);
    }
  });

  it('two changes in one evening keep the first history', () => {
    const one = changeRollover(0, 180, at('2026-12-23T09:00'));
    const two = changeRollover(one, 60, at('2026-12-23T09:05'));
    expect(dayKey(at('2026-12-23T00:30'), two)).toBe(D);
    expect(dayKey(at('2026-12-24T00:30'), two)).toBe(D);
    expect(dayKey(at('2026-12-24T01:00'), two)).toBe('2026-12-24');
  });
  it('changing your mind before it has begun leaves nothing behind', () => {
    const one = changeRollover(0, 180, at('2026-12-23T00:30'));
    expect(changeRollover(one, 0, at('2026-12-23T00:31'))).toBe(0);
  });
  it('the same start again changes nothing', () => {
    expect(changeRollover(180, 180, at('2026-12-23T09:00'))).toBe(180);
  });
});

describe('clock times inside a day', () => {
  it('00:30 belongs to the end of a day that starts at 03:00', () => {
    expect(timeInDay(D, '00:30', 180)).toBe(at('2026-12-24T00:30'));
    expect(timeInDay(D, '03:00', 180)).toBe(at('2026-12-23T03:00'));
    expect(timeInDay(D, '02:59', 180)).toBe(at('2026-12-24T02:59'));
    expect(timeInDay(D, '00:30', 0)).toBe(at('2026-12-23T00:30'));
  });
  it('orders times from the start of the day', () => {
    const times = ['00:30', '23:00', '09:00', '02:00'];
    expect([...times].sort((a, b) => minuteOfDay(a, 180) - minuteOfDay(b, 180))).toEqual(['09:00', '23:00', '00:30', '02:00']);
  });
});

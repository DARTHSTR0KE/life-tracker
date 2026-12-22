import { describe, expect, it } from 'vitest';
import { addDays } from './day';
import { briefcaseDay, briefcaseSpot, hatOfWeek, SECRETS, secretsFound, secretsOut, type SecretFacts } from './secrets';

const facts: SecretFacts = { theme: 'vice', day: '2026-12-22', weekStart: '2026-12-21', clockMin: 15 * 60, clearedBySix: false, doneOnLastDay: false, bestToday: false, dateDay: false, hardestFirst: false };
const out = (p: Partial<SecretFacts>) => [...secretsOut({ ...facts, ...p })];

describe('little secrets', () => {
  it('has five in each world, each with its own code', () => {
    for (const t of ['vice', 'skyline', 'firstlight']) expect(SECRETS.filter((s) => s.theme === t)).toHaveLength(5);
    expect(new Set(SECRETS.map((s) => s.code)).size).toBe(15);
  });
  it('Vice Nights: the egg at sunset, the visitor at two, the dog after a day finished by six', () => {
    expect(out({})).toEqual(['alligator_hat']);
    expect(out({ clockMin: 18 * 60 })).toContain('painted_egg');
    expect(out({ clockMin: 2 * 60 + 30 })).toContain('two_am_visitor');
    expect(out({ clockMin: 4 * 60 })).not.toContain('two_am_visitor');
    expect(out({ clearedBySix: true })).toContain('jet_ski_dog');
  });
  it('Skyline: the last day, a new best, lunch, date days', () => {
    expect(out({ theme: 'skyline' })).toEqual([]);
    expect(out({ theme: 'skyline', clockMin: 12 * 60, doneOnLastDay: true, bestToday: true, dateDay: true })).toEqual(['upside_down', 'photo_of_the_day', 'ledge_pizza', 'two_of_them']);
    expect(out({ theme: 'skyline', clockMin: 13 * 60 })).toEqual([]);
  });
  it('First Light: loose tie after eight, the car after the hardest thing first', () => {
    expect(out({ theme: 'firstlight', clockMin: 20 * 60, hardestFirst: true })).toEqual(expect.arrayContaining(['dressed_up', 'getaway_car']));
  });
  it('the briefcase is out on exactly one day a week', () => {
    for (let w = 0; w < 10; w++) {
      const weekStart = addDays('2026-12-21', w * 7);
      const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
      expect(days.filter((day) => secretsOut({ ...facts, theme: 'firstlight', day, weekStart }).has('briefcase'))).toEqual([briefcaseDay(weekStart)]);
      expect(briefcaseSpot(weekStart)).toBeLessThan(4);
      expect(hatOfWeek(weekStart)).not.toBe(hatOfWeek(addDays(weekStart, 7)));
    }
  });
  it('counts only secrets it knows', () => expect(secretsFound(['painted_egg', 'briefcase', 'from_the_future'])).toBe(2));
});

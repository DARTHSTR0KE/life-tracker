import { describe, expect, it } from 'vitest';
import { timeChips } from './when';

const his = { wake: '09:00', sleep: '02:00' };
const show = (c: { label: string; time: string }[]) => c.map((x) => `${x.label} ${x.time}`);

describe('the times to pick from, by his hours', () => {
  it('9:00 to 2:00', () => {
    expect(show(timeChips(his))).toEqual(['Morning 10:00', 'Afternoon 14:00', 'Evening 19:00', 'Late 23:00']);
  });
  it('someone who sleeps at 22:30 and wakes at 6:15', () => {
    expect(show(timeChips({ wake: '06:15', sleep: '22:30' }))).toEqual(['Morning 07:30', 'Afternoon 14:00', 'Evening 19:00', 'Late 21:00']);
  });
  it('without My day (quiet hours 23:00 to 8:00)', () => {
    expect(show(timeChips({ wake: '08:00', sleep: '23:00' }))).toEqual(['Morning 09:00', 'Afternoon 14:00', 'Evening 19:00', 'Late 21:30']);
  });
  it('only what is still to come today', () => {
    expect(show(timeChips(his, 13 * 60 + 30))).toEqual(['Afternoon 14:00', 'Evening 19:00', 'Late 23:00']);
    expect(show(timeChips(his, 14 * 60))).toEqual(['Evening 19:00', 'Late 23:00']);
    expect(show(timeChips(his, 23 * 60 + 30))).toEqual([]);
    // At 00:43 the whole new day is ahead.
    expect(timeChips(his, 43)).toHaveLength(4);
  });
  it('waking at 13:00: no morning', () => {
    expect(show(timeChips({ wake: '13:00', sleep: '05:00' }))).toEqual(['Afternoon 14:00', 'Evening 19:00', 'Late 23:00']);
  });
});

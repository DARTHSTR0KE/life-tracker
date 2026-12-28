import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Picture } from '../rules/scene';
import { addDays } from '../rules/day';
import { FINDS, SECRETS } from '../rules/secrets';
import { spotOf } from './secretSpots';

/** What Today shows on an ordinary day. */
const DAILY: Picture[] = ['work', 'call', 'read', 'game', 'home', 'eat', 'sleep', 'pushups', 'pack', 'plan', 'walk', 'coffee', 'steps', 'rest'];
/** Found by holding something, or in the search. */
const ELSEWHERE = ['secret_station', 'scan_mode', 'laser_hallway'];
/** Where one has no room. Each of them stays long enough to turn up in another picture. */
const NOT_IN: Record<string, Picture[]> = {
  painted_egg: ['plan'],
  two_am_visitor: ['plan'],
  jet_ski_dog: ['plan'],
  photo_of_the_day: ['pack', 'walk', 'coffee', 'steps', 'rest'],
  two_of_them: ['plan'],
};

describe('the little secrets in the pictures', () => {
  for (const { code } of SECRETS.filter((s) => !ELSEWHERE.includes(s.code)))
    it(`${code}: in the pictures of the day, inside the drawing, with its file`, () => {
      for (const device of ['phone', 'laptop'] as const)
        for (const picture of DAILY)
          for (let n = 0; n < 5; n++) {
            const s = spotOf(code, picture, device, n, addDays('2026-12-21', n * 7));
            if (!s) {
              expect(NOT_IN[code] ?? [], `${device} ${picture}`).toContain(picture);
              continue;
            }
            // On the laptop between the list and the day, above the Now card, in every size of the window.
            const [from, to, h] = device === 'phone' ? [0, 390, 440] : [437, 898, 462];
            expect(s.x - s.w / 2, `${device} ${picture}`).toBeGreaterThanOrEqual(from - 2);
            expect(s.x + s.w / 2, `${device} ${picture}`).toBeLessThanOrEqual(to + 2);
            expect(s.y, `${device} ${picture}`).toBeLessThanOrEqual(h);
            if (s.img) expect(existsSync(`art/ui/${s.img === 'spider' ? '' : 'secret-'}${s.img}.webp`), s.img).toBe(true);
          }
    });

  it('the find of the month: in every picture with two places, another one each week, never where the briefcase is', () => {
    const none: string[] = [];
    for (const device of ['phone', 'laptop'] as const)
      for (const picture of DAILY)
        for (let w = 0; w < 60; w++) {
          const [week, last] = [addDays('2026-12-21', w * 7), addDays('2026-12-21', w * 7 - 7)];
          const { code } = FINDS[w % 12];
          const s = spotOf(code, picture, device, 0, week);
          if (!s) {
            if (!w) none.push(`${device} ${picture}`);
            continue;
          }
          const c = spotOf('briefcase', picture, device, 0, week)!;
          const was = spotOf(code, picture, device, 0, last)!;
          expect([s.x, s.y], `${device} ${picture}`).not.toEqual([c.x, c.y]);
          expect([s.x, s.y], `${device} ${picture}`).not.toEqual([was.x, was.y]);
          expect(existsSync(`art/ui/secret-${s.img}.webp`)).toBe(true);
        }
    expect(none).toEqual(['phone call', 'phone pushups', 'phone pack']);
  });
});

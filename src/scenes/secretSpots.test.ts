import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Picture } from '../rules/scene';
import { SECRETS } from '../rules/secrets';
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
            const s = spotOf(code, picture, device, n, n % 4);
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
});

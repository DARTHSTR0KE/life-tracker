import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CARRIES } from '../../scripts/art-files';
import { exampleYear } from '../content/yearExample';
import { WRAP_CARDS } from '../rules/year';
import { needs } from '../app/year/scenes';
import { NIGHT_ONLY, PICTURES } from '../rules/scene';
import { roundArt } from '../scenes/pictures';

it('the Windows app and the phone carry every picture and film the wrap plays', () => {
  for (const world of ['vice', 'skyline', 'firstlight'] as const)
    for (const c of WRAP_CARDS) {
      const { films, stills } = needs(c.id, exampleYear(world));
      for (const f of [...films, ...stills]) {
        const file = f.replace(/^.*?art\//, '');
        expect(existsSync(`art/${file}`), file).toBe(true);
        expect([file, CARRIES.windows(file), CARRIES.phone(file)]).toEqual([file, true, true]);
      }
    }
});

it('the pop-up has a round picture of every scene, by day and by night; the phone cuts its notifications from them', () => {
  for (const world of ['vice', 'skyline', 'firstlight'] as const)
    for (const light of ['day', 'night'] as const)
      for (const p of PICTURES) {
        const file = roundArt(p, world, light).replace(/^.*?art\//, '');
        expect(existsSync(`art/${file}`), file).toBe(true);
        expect([CARRIES.windows(file), CARRIES.phone(file)]).toEqual([true, true]);
        if (NIGHT_ONLY.includes(p)) expect(file).toMatch(/-night\.webp$/);
      }
});

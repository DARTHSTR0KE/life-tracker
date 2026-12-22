import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAST } from './cast';
import { characterMarkup } from './draw';
import manifest from './widgetArt.json';
import { artHash, COUPLE_ART, COUPLE_ART_SCENES, COUPLE_POSE, coupleMarkup, WIDGET_ART_IDS, WIDGET_ART_POSES } from './widgetArt';
import { COUPLE_SCENES } from '../rules/coupleWidgets';
import { WIDGET_POSES } from '../rules/widgets';

const DIR = 'android/app/src/main/res/drawable-nodpi';
const hashes = manifest as Record<string, string>;

describe('widget character pictures', () => {
  it('cover each theme’s character and every widget pose', () => {
    expect([...WIDGET_ART_IDS].sort()).toEqual([...new Set(Object.values(CAST).map((c) => c.companion))].sort());
    expect([...WIDGET_ART_POSES].sort()).toEqual([...WIDGET_POSES].sort());
  });

  it('exist as PNGs and match the current drawing (run npm run widgets:art if not)', () => {
    for (const id of WIDGET_ART_IDS) {
      for (const pose of WIDGET_ART_POSES) {
        const name = `char_${id}_${pose}`;
        expect(existsSync(`${DIR}/${name}.png`), name).toBe(true);
        expect(hashes[name], name).toBe(artHash(characterMarkup(id, pose)));
      }
    }
  });

  it('no pictures left over from removed widgets', () => {
    const names = Object.keys(hashes);
    expect(names.filter((n) => n.startsWith('avatar_') || n.endsWith('_movie'))).toEqual([]);
    for (const n of names) expect(existsSync(`${DIR}/${n}.png`), n).toBe(true);
  });
});

describe('couple pictures for the special-day widgets', () => {
  it('match each theme’s couple, every scene, and the current drawing', () => {
    expect(COUPLE_ART).toEqual(Object.fromEntries(Object.entries(CAST).map(([t, c]) => [t, [c.companion, c.partner]])));
    // Every scene the kept widgets can draw (the movie night widget was removed).
    expect([...COUPLE_ART_SCENES]).toEqual(COUPLE_SCENES.filter((x) => x !== 'movie'));
    for (const [theme, [a, b]] of Object.entries(COUPLE_ART)) {
      for (const scene of COUPLE_ART_SCENES) {
        const name = `couple_${theme}_${scene}`;
        const { pose, prop } = COUPLE_POSE[scene];
        expect(existsSync(`${DIR}/${name}.png`), name).toBe(true);
        expect(hashes[name], name).toBe(artHash(coupleMarkup(characterMarkup(a, pose, prop), characterMarkup(b, pose, prop), scene)));
      }
    }
  });
});

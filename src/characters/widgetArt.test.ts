import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAST } from './cast';
import { characterMarkup } from './draw';
import manifest from './widgetArt.json';
import { artHash, WIDGET_ART_IDS, WIDGET_ART_POSES } from './widgetArt';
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
      expect(existsSync(`${DIR}/avatar_${id}.png`)).toBe(true);
      expect(hashes[`avatar_${id}`]).toBe(artHash(characterMarkup(id, 'idle')));
    }
  });
});

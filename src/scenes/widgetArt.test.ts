import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THEMES } from '../theme/vocabulary';
import { COVER_LOOKS } from './coverLooks';
import { artHash, FRAMES, widgetFrame, widgetPictures } from './widgetArt';
import made from './widgetArt.json';

const DIR = 'android/app/src/main/res/drawable-nodpi';
const pictures = THEMES.flatMap(widgetPictures);

describe('widget pictures', () => {
  it('are up to date with the scenes (else run `npm run widgets:art`)', () => {
    const now = Object.fromEntries(pictures.map((a) => [a.name, artHash(Array.from({ length: FRAMES }, (_, k) => widgetFrame(a, k)).join(''))]));
    expect(made).toEqual(now);
  });

  it('are all there, and nothing else', () => {
    const files = readdirSync(DIR).filter((f) => /^(wscene|wcover)_/.test(f));
    const want = [...pictures.flatMap((a) => Array.from({ length: FRAMES }, (_, k) => `${a.name}_${k}.webp`)), ...COVER_LOOKS.map((_, i) => `wcover_${i}.webp`)];
    expect(files.sort()).toEqual(want.sort());
  });

  it('stay under 8 MB together', () => {
    const bytes = readdirSync(DIR).filter((f) => /^(wscene|wcover)_/.test(f)).reduce((n, f) => n + statSync(`${DIR}/${f}`).size, 0);
    expect(bytes).toBeLessThan(8e6);
  });

  it('come from the scenes only: the old characters are gone', () => {
    expect(readdirSync(DIR).filter((f) => /^(char|couple)_/.test(f))).toEqual([]);
    expect(existsSync('src/characters/widgetArt.json')).toBe(false);
  });
});

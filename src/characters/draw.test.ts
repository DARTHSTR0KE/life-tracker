import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHARACTER_IDS, characterMarkup, darker, lighter, PROP_IDS, type Pose, type PropId } from './draw';

const DIR = join(__dirname, '../../design/characters-v2/svg');

/** The reference files: `<svg …>INNER</svg>`. */
function inner(file: string): string {
  const s = readFileSync(join(DIR, file), 'utf8').trim();
  return s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>'));
}

describe('characters match design/characters-v2/svg exactly', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.svg'));
  it('has every character in every pose (88 files)', () => {
    expect(files).toHaveLength(CHARACTER_IDS.length * (4 + PROP_IDS.length));
  });
  for (const id of CHARACTER_IDS) {
    for (const pose of ['idle', 'wave', 'cheer', 'sleep'] as Pose[]) {
      it(`${id}-${pose}`, () => expect(characterMarkup(id, pose)).toBe(inner(`${id}-${pose}.svg`)));
    }
    for (const prop of PROP_IDS as readonly PropId[]) {
      it(`${id}-hold-${prop}`, () => expect(characterMarkup(id, 'hold', prop)).toBe(inner(`${id}-hold-${prop}.svg`)));
    }
  }
});

describe('colour helpers (as in chars_vec.py)', () => {
  it('darker / lighter truncate like Python int()', () => {
    expect(darker('#3E5C76')).toBe('#30475C');
    expect(lighter('#CFCDC8', 0.45)).toBe('#E4E3E0');
  });
});

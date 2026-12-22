import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THEMES, type ThemeId } from '../theme/vocabulary';
import { MOODS } from './face';
import { figure, mouthFor, POSES, type Mood, type PoseName, type Who } from './figure';
import { differences } from './drawing.testutil';

const DIR = 'design/final/cast';
const FILES = readdirSync(DIR).filter((f) => f.endsWith('.svg'));
const POSE_OF: Record<string, PoseName> = { 'pair-left': 'pairLeft', 'pair-right': 'pairRight' };

describe('Ro and Ar match the drawings in design/final/cast', () => {
  it('has every pose and mood for both, in all three themes', () => {
    expect(FILES).toHaveLength(THEMES.length * 2 * (14 + MOODS.length));
  });

  it.each(FILES)('%s', (file) => {
    const [, who, theme, kind, name] = /^(ro|ar)-(\w+)-(pose|mood)-(.+)\.svg$/.exec(file)! as unknown as [string, Who, ThemeId, string, string];
    const expected = readFileSync(`${DIR}/${file}`, 'utf8').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    const shadow = expected.includes('cx="102" cy="327"');
    const mine = figure(who, theme, kind === 'mood' ? { mood: name as Mood, mouth: mouthFor(name as Mood), shadow } : { pose: POSE_OF[name] ?? (name as PoseName) });
    expect(differences(mine, expected)).toEqual([]);
  });

  it('knows every pose used in the app', () => {
    for (const p of Object.keys(POSES)) expect(figure('ro', 'vice', { pose: p as PoseName })).toContain('<g');
  });
});

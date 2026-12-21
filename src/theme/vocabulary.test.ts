import { describe, expect, it } from 'vitest';
import { THEMES, vocabulary } from './vocabulary';

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((k) => [k, shape((value as Record<string, unknown>)[k])]));
  }
  return typeof value;
}

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

describe('vocabulary', () => {
  it.each(THEMES)('has exactly the same keys as Vice in %s', (theme) => {
    expect(shape(vocabulary[theme])).toEqual(shape(vocabulary.vice));
  });

  it.each(THEMES)('has no empty words in %s', (theme) => {
    for (const word of strings(vocabulary[theme])) expect(word.trim()).not.toBe('');
  });

  it('uses different words for the themes', () => {
    expect(vocabulary.vice.nav.tasks).toBe('Tasks');
    expect(vocabulary.firstlight.nav.tasks).toBe('Desk');
    expect(vocabulary.vice.points).toBe('pts');
    expect(vocabulary.firstlight.points).toBe('CR');
  });

  it('uses the Skyline and Frontier words from docs/DESIGN-THEMES-V2.md', () => {
    const sky = vocabulary.skyline;
    expect([sky.titles.today, sky.habits, sky.nav.tasks, sky.titles.tasks, sky.titles.shop, sky.titles.achievements]).toEqual(['Patrol', 'Rounds', 'Cases', 'Case file', 'Gear lab', 'Headlines']);
    expect([sky.points, sky.streakDays, sky.level, sky.newTask]).toEqual(['tokens', 'nights on patrol', 'Rank', 'New case']);
    expect(sky.boxes).toEqual(['Emergency', 'Big case', 'Quick save', 'Cold case']);
    const fro = vocabulary.frontier;
    expect([fro.titles.today, fro.habits, fro.titles.tasks, fro.titles.books, fro.titles.games, fro.titles.shop, fro.titles.achievements, fro.titles.settings]).toEqual([
      'Journal',
      'Chores',
      'Ledger',
      'Library',
      'Saloon',
      'General store',
      'Honours',
      'Camp',
    ]);
    expect([fro.pointsAmount, fro.streakDays, fro.level, fro.newTask, fro.chapter]).toEqual(['${n}', 'days on the trail', 'Honour', 'New entry', 'Chapter {n}']);
    expect(fro.boxes).toEqual(['Today’s job', 'Long ride', 'Odd job', 'Saddlebag']);
  });

  it('names no game, game character or publisher in any theme', () => {
    const all = THEMES.flatMap((t) => strings(vocabulary[t])).join(' | ');
    expect(all).not.toMatch(/Vice City|Rockstar|Hitman|Agent 47|Spider|Marvel|Insomniac|Red Dead|Arthur Morgan|Pidge|Ember/i);
  });
});

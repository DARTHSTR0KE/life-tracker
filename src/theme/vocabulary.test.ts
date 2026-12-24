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

  it('uses the same plain words for the places in every world', () => {
    for (const t of THEMES) {
      expect(vocabulary[t].nav).toEqual(vocabulary.vice.nav);
      expect(vocabulary[t].boxes).toEqual(['Matters today', 'This week', 'Quick ones', 'Someday']);
    }
  });

  it('calls the two people Ro and Ar everywhere', () => {
    const all = THEMES.flatMap((t) => strings(vocabulary[t])).join(' | ');
    expect(all).not.toMatch(/\b(Rio|Ash|Kai|Cole|Mia|Noor|Zara|Rose|Frontier)\b/);
  });

  it('names no game, game character or publisher in any theme', () => {
    const all = THEMES.flatMap((t) => strings(vocabulary[t])).join(' | ');
    expect(all).not.toMatch(/Vice City|Rockstar|Hitman|Agent 47|Spider|Marvel|Insomniac|Red Dead|Arthur Morgan|Pidge|Ember/i);
  });
});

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
  it('has exactly the same keys for both themes', () => {
    expect(shape(vocabulary.firstlight)).toEqual(shape(vocabulary.vice));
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
});

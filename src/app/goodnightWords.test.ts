import { describe, expect, it } from 'vitest';
import { asHeading, dayWords } from './goodnightWords';

describe('goodnight words', () => {
  it('says what got done and leaves zeros out', () => {
    expect(dayWords(5, 6200, 22)).toBe('5 things done, 6,200 steps, 22 pages.');
    expect(dayWords(1, 0, 1)).toBe('1 thing done, 1 page.');
    expect(dayWords(0, 0, 0)).toBe('Tomorrow starts fresh.');
  });
  it('is kind to every day', () => {
    expect(asHeading(5, 0)).toBe('That was a full day');
    expect(asHeading(0, 4)).toBe('That was a full day');
    expect(asHeading(2, 1)).toBe('That was a good day');
    expect(asHeading(0, 1)).toBe('Good. That counts');
    expect(asHeading(0, 0)).toBe('A quiet day. Rest well');
  });
});

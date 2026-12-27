import { describe, expect, it } from 'vitest';
import { count, inWords, spelled } from './words';

describe('numbers in words', () => {
  it('writes them out as far as it reads well', () => {
    expect([0, 3, 10, 11, 12, 19, 20, 23, 60, 99].map(spelled)).toEqual(['No', 'Three', 'Ten', 'Eleven', 'Twelve', 'Nineteen', 'Twenty', 'Twenty-three', 'Sixty', 'Ninety-nine']);
    expect([100, 1234].map(spelled)).toEqual(['100', '1,234']);
    expect(inWords(11)).toBe('11');
    expect(count(1, 'day')).toBe('1 day');
    expect(count(6, 'day', 'days', true)).toBe('Six days');
  });
});

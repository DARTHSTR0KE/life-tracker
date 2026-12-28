import { describe, expect, it } from 'vitest';
import { cleanCapture, listNow } from './capture';

const work = { start: '10:00', end: '19:00' };

describe('a line typed anywhere', () => {
  it('is work in his work hours, else personal', () => {
    expect(listNow(new Date('2026-12-21T06:00:00Z'), work)).toBe('work'); // 11:30 in India
    expect(listNow(new Date('2026-12-21T15:00:00Z'), work)).toBe('personal'); // 20:30
  });
  it('is trimmed and kept to 200 characters', () => {
    expect(cleanCapture('  Book   the venue ')).toBe('Book the venue');
    expect(cleanCapture('   ')).toBeNull();
    expect(cleanCapture('x'.repeat(300))).toHaveLength(200);
  });
});

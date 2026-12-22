import { describe, expect, it } from 'vitest';
import { findIn, findScore } from './find';

describe('findScore', () => {
  it('wants every typed word', () => {
    expect(findScore('call bank', 'Call the bank')).toBe(1);
    expect(findScore('call mum', 'Call the bank')).toBeNull();
  });
  it('likes the start best, then other words, then the middle of a word', () => {
    expect(findScore('edit th', 'Edit the event reel')).toBe(0);
    expect(findScore('reel', 'Edit the event reel')).toBe(1);
    expect(findScore('vent', 'Edit the event reel')).toBe(2);
    expect(findScore('ve', 'Edit the event reel')).toBeNull();
  });
  it('ignores case, accents and apostrophes', () => {
    expect(findScore('coonys', 'Order Coony’s present')).toBe(1);
    expect(findScore('cafe', 'Café')).toBe(0);
  });
  it('finds nothing for nothing', () => expect(findScore('  ', 'Anything')).toBeNull());
});

describe('findIn', () => {
  const items = [{ title: 'Pay the bill' }, { title: 'Theme', also: 'look colours' }, { title: 'Bill Bryson' }];
  it('puts the best first', () => expect(findIn('bill', items, 5).map((x) => x.title)).toEqual(['Bill Bryson', 'Pay the bill']));
  it('also looks at the extra words, and stops at the limit', () => {
    expect(findIn('colours', items, 5).map((x) => x.title)).toEqual(['Theme']);
    expect(findIn('bill', items, 1)).toHaveLength(1);
  });
});

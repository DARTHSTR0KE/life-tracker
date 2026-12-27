import { describe, expect, it } from 'vitest';
import { newlyDone } from './moments';


describe('newlyDone', () => {
  const targets = { steps: 8000, pages: 10 };
  const s = { steps: 4000, pushups_done: false, plank_done: false, pages_read: 6 };
  it('lists habits that just became done', () => {
    expect(newlyDone(s, { ...s, pushups_done: true }, targets)).toEqual(['pushups']);
    expect(newlyDone(s, { ...s, steps: 8200, pages_read: 10 }, targets)).toEqual(['walk', 'read']);
  });
  it('ignores progress that stays under the target and undo', () => {
    expect(newlyDone(s, { ...s, pages_read: 9 }, targets)).toEqual([]);
    expect(newlyDone({ ...s, plank_done: true }, s, targets)).toEqual([]);
  });
});


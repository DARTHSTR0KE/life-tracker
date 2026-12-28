import { expect, it } from 'vitest';
import { askNote, askNoteOf, NO_ASKS } from './asks';

it('one line holds the questions of a day', () => {
  const a = { n: 3, at: '2026-12-24T06:30:00.000Z', open: true, why: 'held', id: 'abc-1', line: null } as const;
  expect(askNoteOf(a)).toBe('3 2026-12-24T06:30:00.000Z open held abc-1');
  expect(askNote(askNoteOf(a))).toEqual(a);
  expect(askNote(askNoteOf({ ...a, open: false, why: 'quiet', id: null }))).toEqual({ ...a, open: false, why: 'quiet', id: null });
  // With the number of the mentor's line; an older app reads the first five words.
  expect(askNoteOf({ ...a, line: 4 })).toBe('3 2026-12-24T06:30:00.000Z open held abc-1 4');
  for (const x of [{ ...a, line: 0 }, { ...a, id: null, line: 7 }]) expect(askNote(askNoteOf(x))).toEqual(x);
  // The end of a clock doesn't count, but it stands on every device.
  expect(askNote(askNoteOf({ ...a, n: 0 }))).toMatchObject({ n: 0, open: a.open });
  expect([askNote(null), askNote(''), askNote('x')]).toEqual([NO_ASKS, NO_ASKS, NO_ASKS]);
  // Only the number, as an older version might write it.
  expect(askNote('2')).toMatchObject({ n: 2, open: false });
});

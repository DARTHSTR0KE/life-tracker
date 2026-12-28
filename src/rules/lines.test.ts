import { expect, it } from 'vitest';
import { lineAbout, nextLine, UNUSED, type Used } from './lines';

it('all lines come before one comes again, and never the same twice in a row', () => {
  let u: Used = UNUSED;
  const said: number[] = [];
  for (let i = 0; i < 12; i++) {
    const { at, used } = lineAbout(u, `q${i}`, 5);
    said.push(at);
    u = used;
  }
  expect(said).toEqual([0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 0, 1]);
});
it('one question keeps its line', () => {
  const a = lineAbout(UNUSED, 'q', 3);
  expect(lineAbout(a.used, 'q', 3)).toEqual({ at: 0, used: a.used });
  expect(lineAbout(a.used, 'r', 3).at).toBe(1);
});
it('what another device said for it wins, and counts as used here', () => {
  const { at, used } = lineAbout(UNUSED, 'q', 4, 2);
  expect(at).toBe(2);
  expect(lineAbout(used, 'q', 4, 2).used).toBe(used);
  expect([nextLine(used, 4), nextLine({ order: [2, 0, 1, 3], key: null }, 4)]).toEqual([0, 2]);
});
it('fewer lines than before', () => expect(nextLine({ order: [7, 1, 0], key: null }, 2)).toBe(1));

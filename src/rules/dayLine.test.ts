import { describe, expect, it } from 'vitest';
import { lineUp } from './dayLine';

const b = (id: string, x: number, w: number, done = false) => ({ id, x, w, done });
const short = (r: ReturnType<typeof lineUp>) => r.map((p) => `${p.ids.join('+')}:${p.row}`);

describe('the day line', () => {
  it('stands on one row while nothing overlaps', () => expect(short(lineUp([b('a', 0, 40), b('b', 60, 40)]))).toEqual(['a:0', 'b:0']));
  it('a second row for what would lie over another', () => expect(short(lineUp([b('a', 0, 100), b('b', 50, 100), b('c', 110, 40)]))).toEqual(['a:0', 'b:1', 'c:0']));
  it('things finished around the same time are one block', () => {
    const [one, ...rest] = lineUp([b('a', 0, 60, true), b('b', 40, 50, true), b('c', 80, 50, true)]);
    expect(rest).toEqual([]);
    expect(one).toMatchObject({ ids: ['a', 'b', 'c'], x: 0, w: 130, row: 0 });
  });
  it('finished ones apart from each other keep their names', () => expect(short(lineUp([b('a', 0, 40, true), b('b', 50, 40, true)]))).toEqual(['a:0', 'b:0']));
  it('what is still to come has the first row, what is finished goes below it', () => expect(short(lineUp([b('d', 0, 80, true), b('o', 40, 80)]))).toEqual(['d:1', 'o:0']));
  it('what is finished never makes a third row', () => expect(short(lineUp([b('d', 0, 80, true), b('o', 10, 80), b('p', 20, 80)]))).toEqual(['o:0', 'p:1']));
  it('says how much room a name has, and when nothing stands under it', () => {
    const r = lineUp([b('a', 0, 40), b('b', 20, 40), b('c', 100, 40)], 300);
    expect(r.map((p) => [p.ids[0], p.room, p.free])).toEqual([['a', 96, false], ['b', 276, false], ['c', 196, true]]);
  });
});

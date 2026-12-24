import { describe, expect, it } from 'vitest';
import { PLAY_STEPS, playOver, rankTonight, whyTonight, type Pickable } from './tonight';

const p = (id: string, kind: 'book' | 'game', begun: boolean, hoursLeft: number | null): Pickable => ({ id, kind, begun, hoursLeft });
const shelf = [p('orbit', 'game', true, 16), p('tide', 'book', true, 5.6), p('moons', 'book', false, 6), p('hours', 'game', false, 30)];
const first = (free: 30 | 60 | null, mood: 'easy' | 'proper') => rankTonight(shelf, free, mood)[0].id;

describe('find me one', () => {
  it('half an hour and tired: the book he is in', () => expect(first(30, 'easy')).toBe('tide'));
  it('all evening and wide awake: the long new game', () => expect(first(null, 'proper')).toBe('hours'));
  it('an hour and not much left: something he knows the way in', () => expect(['tide', 'orbit']).toContain(first(60, 'easy')));
  it('half an hour with a lot left: a new book before a long game', () => expect(first(30, 'proper')).toBe('moons'));
  it('gives everything once, so "Another one" goes through the whole shelf', () => {
    expect(rankTonight(shelf, 60, 'easy').map((x) => x.id).sort()).toEqual(['hours', 'moons', 'orbit', 'tide']);
    expect(rankTonight([], 60, 'easy')).toEqual([]);
  });
  it('what waits longest comes first among equals', () => expect(rankTonight([p('a', 'book', false, null), p('b', 'book', false, null)], 60, 'easy')[0].id).toBe('a'));
  it('says why', () => {
    expect(shelf.map(whyTonight)).toEqual(['know_the_way', 'one_chapter', 'short', 'long']);
    expect(whyTonight(p('x', 'book', true, 2))).toBe('nearly_done');
    expect(whyTonight(p('x', 'game', false, null))).toBe('waited');
  });
});

describe('stop me at', () => {
  const at = '2026-12-22T16:30:00.000Z';
  const limit = { session: 's1', at };
  it('asks once the time is over, for that session only', () => {
    expect(playOver(limit, { id: 's1' }, Date.parse(at) - 1)).toBe(false);
    expect(playOver(limit, { id: 's1' }, Date.parse(at))).toBe(true);
    expect(playOver(limit, { id: 's2' }, Date.parse(at))).toBe(false);
    expect(playOver(limit, undefined, Date.parse(at))).toBe(false);
    expect(playOver(null, { id: 's1' }, Date.parse(at))).toBe(false);
  });
  it('the last step is no end', () => expect(PLAY_STEPS.at(-1)).toBe(0));
});

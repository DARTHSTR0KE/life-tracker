import { describe, expect, it } from 'vitest';
import type { Year } from '../rules/year';
import { hourWords, longDay, plankWords, posterForAr, posterOf, stepWords, timesWords, wishLine, wrapOf, yearLine } from './year';
import { exampleYear } from './yearExample';

const all = (y: Year) => wrapOf(y).map((w) => w.all);
const one = (more: Partial<Year>, id: string) => wrapOf({ ...exampleYear('vice'), ...more }).find((w) => w.id === id);

it('the example says what the pages say', () => {
  expect(all(exampleYear('vice'))).toEqual([
    'That was your year. Seventeen pictures. Tap when you are ready for the next one.',
    '198 days in Vice Nights. Skyline: 96. First Light: 71. So this is the world your wrap plays in.',
    '268 days with something finished. Every window is a day and every floor is a month. August is your brightest floor.',
    '431 things done. Most of them after five. Tuesday was your day.',
    '148 things slipped. It was too big: 52. Something came up: 41. I forgot about it: 30. I didn’t feel like it: 25.',
    'What helped: smaller steps. 97 slipped before. 51 slipped after. You started cutting big things into steps in June. Both numbers are four weeks.',
    '23 times you came back. You stopped for a few days, and then you started again. That counts for more than a long streak.',
    '2,070 km on foot. 2.9 million steps. That is Mumbai to Goa, three and a half times.',
    '4,180 push-ups, on 209 days. Your longest plank was 2 minutes 10.',
    '143 nights asleep by one. In January it was 4 nights. In November it was 21.',
    '186 hours of play. Low Orbit is finished. You played it most in March.',
    '11 books, and 3,240 pages. You read most between eleven and midnight.',
    '41 days out together. And 23 movie nights, 9 of them each at home. 6 December: The dog stole Ar’s ice cream. 14 November: The ferry left without us. 17 October: Rain, and one umbrella. And 9 more moments.',
    'Saturday 14 August. You gave this day a heart. The ferry, lunch by the water, the beach until seven.',
    'Every year gets a name. Yours is The one who comes back. For the 23 times.',
    'More of what next year?',
    'One picture to keep, with the numbers of your year.',
  ]);
});

describe('other numbers', () => {
  it('one of something, equal ones, and nothing to add', () => {
    expect(one({ worlds: [{ id: 'skyline', n: 300 }] }, 'world')!.all).toBe('300 every day in Skyline. So this is the world your wrap plays in.');
    expect(one({ back: 1 }, 'back')!.say).toBe('time you came back');
    expect(one({ tasks: { n: 12, hours: [], when: null, weekdays: [1, 4] } }, 'work')!.small).toBe('Monday and Thursday were your days.');
    expect(one({ tasks: { n: 12, hours: [], when: 'morning', weekdays: [1, 4, 5] } }, 'work')!.small).toBe('Most of them before noon.');
    expect(one({ sleep: { known: 30, byOne: 3, months: [{ month: 11, n: 3 }] } }, 'sleep')!.small).toBeUndefined();
    expect(one({ sleep: { known: 90, byOne: 26, months: [{ month: 2, n: 21 }, { month: 5, n: 4 }, { month: 7, n: 1 }] } }, 'sleep')!.small).toBe('In February it was 21 nights. In July it was 1.');
    expect(one({ slips: { n: 14, stones: [{ code: 'too_big', n: 5 }, { code: 'came_up', n: 4 }, { code: 'forgot', n: 2 }, { code: 'no_mood', n: 1 }, { code: 'longer', n: 2 }] } }, 'rocks')!.small).toBe('And 2 for other reasons.');
    expect(one({ helped: { idea: 'own', own: 'Phone in the other room.', month: 3, before: 9, after: 2 } }, 'slabs')).toMatchObject({ title: 'What helped: phone in the other room', small: 'You started it in March. Both numbers are four weeks.' });
  });
  it('games, books and films', () => {
    const g = (title: string, finished: boolean) => ({ id: title, title, cover: null, min: 600, finished });
    expect(one({ play: { min: 70, games: [g('A', false)], month: 2 } }, 'game')!.all).toBe('1 hour of play. You played A most in February.');
    expect(one({ play: { min: 600, games: [g('A', false), g('B', true)], month: 2 } }, 'game')!.small).toBe('B is finished. You played A most in February.');
    expect(one({ play: { min: 600, games: [g('A', true), g('B', true)], month: null } }, 'game')!.small).toBe('A and B are finished.');
    expect(one({ books: { titles: ['X'], n: 0, pages: 140, hour: null } }, 'books')!.all).toBe('140 pages.');
    expect(one({ books: { titles: ['X'], n: 1, pages: 0, hour: null } }, 'books')!.all).toBe('1 book.');
    const out = { ...exampleYear('vice').out, moments: { n: 0, list: [] } };
    expect(one({ out: { ...out, days: 0, movies: 3, apart: 3 } }, 'out')!.all).toBe('3 movie nights together. All of them each at home.');
    expect(one({ out: { ...out, days: 1, movies: 1, apart: 1 } }, 'out')!.all).toBe('1 day out together. And 1 movie night, each at home.');
    expect(one({ out: { ...out, days: 2, movies: 0, apart: 0 } }, 'out')!.small).toBeUndefined();
  });
  it('the moments he kept with Ar, with their words or only how many', () => {
    const { out } = exampleYear('vice');
    const kept = (n: number, words: string[], more: object = {}) => one({ out: { ...out, days: 2, movies: 0, apart: 0, moments: { n, list: words.map((w) => ({ day: '2027-05-02', words: w })) }, ...more } }, 'out')!;
    expect(kept(1, ['Rain'])).toMatchObject({ kept: [{ day: '2 May', words: 'Rain' }] });
    expect(kept(1, ['Rain']).more).toBeUndefined();
    expect(kept(2, ['Rain']).more).toBe('And 1 more moment');
    expect(kept(4, []).all).toBe('2 days out together. And 4 moments you kept.');
    expect(kept(3, ['Rain'], { days: 0 }).all).toBe('3 moments you kept. 2 May: Rain. And 2 more moments.');
    expect(kept(3, [], { days: 0 }).all).toBe('3 moments you kept.');
  });
  it('the day: a name in the middle of the sentence keeps its capital', () => {
    const day = exampleYear('vice').day!;
    expect(one({ day: { ...day, stops: ['Breakfast', 'Bandra Fort', 'Dinner at home'] } }, 'day')!.small).toBe('Breakfast, Bandra Fort, dinner at home.');
    expect(one({ day: { ...day, stops: [], done: 9 } }, 'day')!.small).toBe('Nine things done that day.');
    expect(one({ day: { ...day, heart: false } }, 'day')!.say).toBe('The day with the most stops.');
  });
  it('words for steps, times, planks and hours', () => {
    expect([stepWords(840_400), stepWords(3_000_000), stepWords(2_920_000)]).toEqual(['8,40,000', '3 million', '2.9 million']);
    expect([timesWords(1.5), timesWords(2), timesWords(2.5), timesWords(4)]).toEqual(['one and a half times', 'twice', 'two and a half times', 'four times']);
    expect([plankWords(45), plankWords(60), plankWords(130), plankWords(1)]).toEqual(['45 seconds', '1 minute', '2 minutes 10', '1 second']);
    expect([0, 1, 9, 11, 12, 15, 20, 22, 23].map(hourWords)).toEqual([
      'between midnight and one', 'between one and two at night', 'between nine and ten in the morning', 'between eleven and noon', 'between noon and one', 'between three and four in the afternoon', 'between eight and nine in the evening', 'between ten and eleven at night', 'between eleven and midnight',
    ]);
    expect(longDay('2027-08-14')).toBe('Saturday 14 August');
  });
});

it('the poster: his has his numbers, hers only what they did together', () => {
  const y = exampleYear('vice');
  expect(posterOf(y)).toEqual({ picture: 'wr_hero', year: 2027, name: 'The one who comes back', cells: [{ n: '268', words: 'days' }, { n: '431', words: 'done' }, { n: '2,070', words: 'km' }, { n: '186', words: 'hours' }, { n: '11', words: 'books' }, { n: '41', words: 'with Ar' }] });
  const hers = posterForAr(y);
  expect(hers.cells).toEqual([{ n: '593', words: 'days together' }, { n: '41', words: 'days out' }, { n: '23', words: 'movie nights' }, { n: '14 Aug', words: 'our day' }, { n: '14', words: 'dinner' }, { n: '12', words: 'on the bike' }]);
  // None of his own numbers, whatever they are.
  const his = ['268', '431', '2,070', '186', '11', '148', '4,180', '143', '23 times'];
  expect(hers.cells.some((c) => his.includes(c.n))).toBe(false);
  expect(JSON.stringify(posterForAr({ ...y, tasks: { ...y.tasks, n: 777 }, back: 888, steps: 999e4 }))).toBe(JSON.stringify(hers));
});

it('the line until then, and the one on 1 January', () => {
  expect(yearLine(2027, exampleYear('vice'), 212)).toBe('212 days in, 268 with something finished. Opens on 31 December.');
  expect(yearLine(2027, null, 0)).toBe('Until then nothing counts for it. The first wrap opens on 31 December 2027.');
  expect(wishLine('more days out')).toBe('A new year. You wanted more days out');
});

it('chapters have a line of their own on the card with the books', () => {
  expect(one({ books: { titles: ['X'], n: 1, pages: 300, hour: 23 }, chapters: 31 }, 'books')!.small).toBe('You read most between eleven and midnight.\nAnd 31 chapters.');
  expect(one({ books: { titles: ['X'], n: 1, pages: 300, hour: null }, chapters: 1 }, 'books')!.small).toBe('And 1 chapter.');
});

// "See an example": the wrap with the made-up numbers of the pages ([129] to [144]), in any world.
import type { Year } from '../rules/year';
import { daysOfMonth } from '../rules/year';
import type { ThemeId } from '../theme/vocabulary';

/** The windows that stay dark, January first. */
const DARK = [
  [3, 4, 11, 12, 14, 15, 17, 19, 21, 23, 24], [4, 5, 6, 10, 12], [15, 19, 20, 31], [1, 2, 3, 9, 11], [2, 3, 4, 14, 19, 20, 21, 22, 23, 24, 26], [8, 9, 10, 19, 20, 21, 22, 26, 27, 28, 29],
  [2, 6, 7, 13, 29], [11, 14, 15], [1, 6, 10, 12, 13, 18, 21, 24], [6, 7, 11, 12, 13, 14, 15, 16, 17, 18, 23], [15, 16, 17, 24, 27, 28, 29], [1, 6, 7, 8, 9, 10, 11, 12, 13, 14, 19, 20, 21, 22, 24, 26],
];
/** From nine in the morning to two at night. */
const HOURS = [2, 3, 6, 9, 14, 20, 24, 18, 27, 34, 43, 47, 52, 44, 33, 28, 18, 9];
const TITLES = ['The Blue Door', 'The Long Tide', 'Small Hours', 'Salt Road', 'Nine Lanterns', 'A Quiet Engine', 'The Map Room', 'Half a Mango', 'Low Tide', 'Letters North', 'The Tall Year'];

export const exampleYear = (world: ThemeId): Year => ({
  year: 2027,
  soFar: false,
  world,
  worlds: [world, ...(['vice', 'skyline', 'firstlight'] as const).filter((w) => w !== world)].map((id, k) => ({ id, n: [198, 96, 71][k] })),
  lit: DARK.map((dark, m) => Array.from({ length: daysOfMonth(2027, m + 1) }, (_, d) => d + 1).filter((d) => !dark.includes(d))),
  tasks: { n: 431, hours: HOURS.map((n, k) => ({ h: (9 + k) % 24, n })), when: 'evening', weekdays: [2] },
  slips: { n: 148, stones: [{ code: 'too_big', n: 52 }, { code: 'came_up', n: 41 }, { code: 'forgot', n: 30 }, { code: 'no_mood', n: 25 }] },
  helped: { idea: 'cut', own: null, month: 6, before: 97, after: 51 },
  back: 23,
  steps: 2_898_000,
  pushups: { n: 4180, days: 209, plankS: 130 },
  sleep: { known: 340, byOne: 143, months: [{ month: 1, n: 4 }, { month: 6, n: 12 }, { month: 11, n: 21 }] },
  play: { min: 186 * 60, games: [{ id: 'low', title: 'Low Orbit', cover: null, min: 64 * 60, finished: true, look: 0 }, { id: 'paper', title: 'Paper Moons', cover: null, min: 41 * 60, finished: false, look: 2 }], month: 3 },
  chapters: 0,
  books: { titles: TITLES, n: 11, pages: 3240, hour: 23 },
  out: { days: 41, kinds: [{ picture: 'cinema_2', n: 9 }, { picture: 'ferry_2', n: 6 }, { picture: 'dinner', n: 14 }, { picture: 'bike_2', n: 12 }], movies: 23, apart: 9, together: 593, moments: { n: 12, list: [{ day: '2027-12-06', words: 'The dog stole Ar’s ice cream' }, { day: '2027-11-14', words: 'The ferry left without us' }, { day: '2027-10-17', words: 'Rain, and one umbrella' }] } },
  day: { day: '2027-08-14', heart: true, picture: 'date', stops: ['The ferry', 'Lunch by the water', 'The beach until seven'], done: 3 },
  doneDays: 190,
  ideas: 4,
});

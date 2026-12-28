// Plans for the emulator (emulator.sh): what the phone would have sent, for the days of the pictures.
//   node scripts/watch-test/plans.mjs <theme> [weeks later] → the watch part of the snapshot
import { readFileSync } from 'node:fs';
import { ROAD } from '../../src/rules/watchHours.ts';

const theme = process.argv[2] ?? 'vice';
const later = Number(process.argv[3] ?? 0) * 7 * 86_400_000;
const at = (s) => Date.parse(`${s}:00+05:30`) + later;
const next = (day) => new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const day = (date, plans) => ({
  from: at(`${date}T03:00`),
  to: at(`${next(date)}T03:00`),
  plans: plans.map(([title, time, doneAt], i) => ({ id: `${date}-${i}`, title, at: at(`${time < '03:00' ? next(date) : date}T${time}`), doneAt: doneAt ? at(`${date}T${doneAt}`) : null, until: null, route: 'today' })),
});
const usual = [['Stand-up', '09:30', '09:35'], ['Lunch', '13:00', '13:40'], ['Call the bank about the card', '16:00'], ['Gym', '19:30'], ['Upload the reel', '01:30']];
/** What the phone says he does, up to Sunday; after that the watch goes by the clock and the sun. */
const { pictures } = JSON.parse(readFileSync(new URL('../../art/watch/now/now.json', import.meta.url), 'utf8'));
const now = [
  ['2026-12-22T03:00', 'coffee', false],
  ['2026-12-22T11:00', 'work', false],
  ['2026-12-22T18:06', 'work', true],
  ['2026-12-22T23:00', 'game', true],
  ['2026-12-23T02:00', 'sleep', true],
  ['2026-12-23T09:00', 'work', false],
  ['2026-12-24T17:00', 'date', false],
  ['2026-12-24T18:07', 'date', true],
  ['2026-12-25T02:00', 'sleep', true],
  ['2026-12-25T09:00', 'eat', false],
  ['2026-12-25T20:45', 'movie', true],
  ['2026-12-26T02:00', 'sleep', true],
  ['2026-12-26T09:00', 'rest', false],
  ['2026-12-26T20:45', 'apart', true],
].map(([from, picture, night]) => ({ from: at(from), n: pictures[picture].number, night }));
const special = (n) => Object.values(pictures).some((p) => p.number === n && p.moves === 'special days');
const nowTo = at('2026-12-27T03:00');
const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const days = ['22', '23', '24', '25', '26'].map((d) => `2026-12-${d}`);
/** What the remote needs (src/rules/remote.ts), with made-up names. */
const remote = {
  guess: days.flatMap((d) => [[`${d}T09:00`, 'day'], [`${d}T20:00`, 'game'], [`${next(d)}T00:00`, 'move'], [`${next(d)}T01:00`, 'night']]).map(([from, k]) => ({ from: at(from), k })),
  to: nowTo,
  tasks: [{ id: id(1), t: 'Annual report', at: null, min: 25, line: null }, { id: id(2), t: 'Reply to the printer', at: at('2026-12-22T16:00'), min: 10, line: null }],
  events: [{ id: id(3), t: 'Client call', as: 'Get ready for the client call', at: at('2026-12-22T17:00'), to: at('2026-12-22T17:45') }],
  free: [{ from: at('2026-12-22T14:00'), to: at('2026-12-22T17:00'), next: 'the call', eve: false }],
  first: id(1), games: [{ id: id(4), t: 'Harbour Lights' }], book: { id: id(5), t: 'The Blue Door', page: 84, of: 320 }, films: [], ar: [],
  goal: { ups: 20, plank: 60, pages: 10 }, have: { day: '2026-12-22', ups: 0, pages: 0 }, usual: { game: 60, read: 30, walk: 30 }, came: [{ k: 'stop', at: at('2026-12-22T19:30') }], clock: null, closed: null,
  sleep: days.map((d) => ({ from: at(`${next(d)}T02:00`), to: at(`${next(d)}T09:00`) })),
  plain: false, pics: { work: pictures.work.number, five: pictures.work.number, game: pictures.game.number, read: pictures.read?.number ?? 0, film: 0, walk: 0, night: pictures.sleep.number }, got: [],
};
process.stdout.write(
  JSON.stringify({
    theme,
    days: [day('2026-12-22', usual), day('2026-12-24', [['Film', '17:00'], ['Dinner at Oasis', '20:00']]), day('2026-12-25', [['Popcorn', '20:00', '20:05'], ['Film', '21:00']]), day('2026-12-26', [['Film', '21:00']]), day('2026-12-27', [['Lunch', '13:00'], ['Read', '18:00']])],
    now,
    nowTo,
    faces: [...now.map((m) => ({ from: m.from, kind: special(m.n) ? 'special' : '' })), { from: nowTo, kind: '' }].filter((f, i, all) => i === 0 || f.kind !== all[i - 1].kind),
    road: { from: ROAD.from, to: ROAD.to, angle: ROAD.angle, sweep: ROAD.sweep, sleep: 2, wake: 9 },
    counts: ['22', '23', '24', '25', '26', '27'].map((d) => ({ from: at(`2026-12-${d}T00:00`), open: ['23', '24', '25'].includes(d) ? [] : ['a', 'b', 'c', 'd'], done: true })),
    say: { todo: '{n} to do', left: '{n} left', done: 'All done', free: 'Free day' },
    words: { done: 'All done', free: 'Free day', night: 'Good night' },
    round: 25,
    // The clock is wound to a minute before; the alarm has to ring by itself (emulator.sh).
    asks: [{ key: 'task:bank:now', kind: 'task', at: at('2026-12-22T09:30'), until: at('2026-12-22T09:38'), start: at('2026-12-22T09:30'), line: 'Call the bank', target: id(1), to: '' }],
    remote,
  }),
);

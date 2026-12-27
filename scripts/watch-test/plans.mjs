// Plans for the emulator (emulator.sh): what the phone would have sent, for the days of the pictures.
//   node scripts/watch-test/plans.mjs <theme> [weeks later] → the watch part of the snapshot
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
process.stdout.write(
  JSON.stringify({
    theme,
    days: [day('2026-12-22', usual), day('2026-12-24', [['Film', '17:00'], ['Dinner at Oasis', '20:00']]), day('2026-12-25', [['Popcorn', '20:00', '20:05'], ['Film', '21:00']]), day('2026-12-26', [['Film', '21:00']]), day('2026-12-27', [['Lunch', '13:00'], ['Read', '18:00']])],
    faces: [
      { from: 0, kind: '' },
      { from: at('2026-12-24T17:00'), kind: 'date' },
      { from: at('2026-12-25T03:00'), kind: '' },
      { from: at('2026-12-25T20:45'), kind: 'movie' },
      { from: at('2026-12-26T03:00'), kind: '' },
      { from: at('2026-12-26T20:45'), kind: 'apart' },
      { from: at('2026-12-27T03:00'), kind: '' },
    ],
    road: { from: ROAD.from, to: ROAD.to, angle: ROAD.angle, sweep: ROAD.sweep, sleep: 2, wake: 9 },
    counts: ['22', '23', '24', '25', '26', '27'].map((d) => ({ from: at(`2026-12-${d}T00:00`), open: ['23', '24', '25'].includes(d) ? [] : ['a', 'b', 'c', 'd'], done: true })),
    say: { todo: '{n} to do', left: '{n} left', done: 'All done', free: 'Free day' },
    words: { done: 'All done', free: 'Free day', night: 'Good night' },
  }),
);

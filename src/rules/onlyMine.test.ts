import { expect, it } from 'vitest';
import { endsAt, plainTitle, soloOf, stillHidden } from './onlyMine';
import { PICTURES } from './scene';

it('no picture with the two of them is left', () => {
  const both = ['date', 'movie', 'apart', 'dinner', 'wedding_2'];
  for (const p of PICTURES.map(soloOf)) expect(both.includes(p) || p.endsWith('_2')).toBe(false);
});
it('titles', () => {
  expect(plainTitle('Date day', 'Asha')).toBe('Day out');
  expect(plainTitle('Movie night', 'Asha')).toBe('Film');
  expect(plainTitle('Dinner with Asha', 'Asha')).toBe('Dinner');
  expect(plainTitle('Asha’s cousin’s wedding', 'Asha')).toBe('Cousin’s wedding');
  expect(plainTitle('Present for Ar', 'Asha')).toBe('Present');
  expect(plainTitle('Art class', 'Asha')).toBe('Art class');
  expect(plainTitle('Dinner with Vicky', 'Asha')).toBe('Dinner with Vicky');
});
it('half an hour, an hour, until tomorrow; and never back while someone looks', () => {
  const t = 1_000_000_000;
  expect(endsAt('off', t, 0)).toBeNull();
  expect(endsAt('half', t, 0)).toBe(t + 1_800_000);
  expect(endsAt('hour', t, 0)).toBe(t + 3_600_000);
  expect(endsAt('tomorrow', t, 77)).toBe(77);
  const until = t + 1_800_000;
  expect(stillHidden(null, t, t)).toBe(false);
  expect(stillHidden(until, t + 60_000, t)).toBe(true);
  expect(stillHidden(until, until + 60_000, t)).toBe(true); // still open since before
  expect(stillHidden(until, until + 60_000, until + 30_000)).toBe(false); // opened again
});

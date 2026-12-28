import { expect, it } from 'vitest';
import { endsAt, keepWords, namesHer, plainDays, plainPlan, plainTitle, soloOf, stillHidden, untilWords } from './onlyMine';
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
  expect(plainTitle('Dinner with Kabir', 'Asha')).toBe('Dinner with Kabir');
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
it('says until when, in Indian time', () => {
  const at = (s: string) => Date.parse(`${s}:00+05:30`);
  expect(untilWords(at('2026-12-22T20:05'), at('2026-12-22T19:05'))).toBe('until 20:05');
  expect(untilWords(at('2026-12-23T00:30'), at('2026-12-22T23:30'))).toBe('until 00:30');
  expect(untilWords(at('2026-12-23T10:00'), at('2026-12-22T19:05'))).toBe('until tomorrow');
});
it('more titles: the name goes with the word before it, and what is left still reads well', () => {
  const t = (s: string, o = {}) => plainTitle(s, 'Asha', o);
  expect(t('Movie night with {partner}')).toBe('Film');
  expect(t('Buy asha a scarf')).toBe('Buy a scarf');
  expect(t('Dinner at Asha’s place')).toBe('Dinner at the place');
  expect(t('Goa, with Asha and Kabir')).not.toMatch(/Asha/);
  expect(t('Book a table for our anniversary')).toBe('Book a table');
  expect(t('Asha', { none: 'Film' })).toBe('Film');
  expect(t('Trip together', { both: true })).toBe('Trip');
  expect(t('Put the shelf together')).toBe('Put the shelf together'); // not about both: his own words stay
  expect(t('AR demo')).toBe('AR demo');
  expect(namesHer('Ask Ar', 'Asha')).toBe(true);
  expect(namesHer('Artist, bar, AR', 'Asha')).toBe(false);
  expect(namesHer('Something', '')).toBe(false);
});
it('days about both are gone, a day out and a film are only his, everyone else’s stay', () => {
  const day = (kind: 'date_day' | 'movie_night' | 'birthday' | 'anniversary' | 'other', title: string, more = {}) => ({ kind, title, ...more });
  const out = plainDays([day('anniversary', 'Made it official'), day('birthday', 'Birthday', { group: 'partner' }), day('birthday', 'Kabir’s birthday', { group: 'friend' }), day('other', 'First trip with Asha'), day('date_day', 'Date day', { plan: [{ title: 'Meet Asha', place: 'Asha’s' }] }), day('movie_night', 'Movie night', { apart: true })], 'Asha');
  expect(out.map((d) => d.title)).toEqual(['Kabir’s birthday', 'Day out', 'Film']);
  expect(out[1]).toMatchObject({ who: 'me', with_name: null, apart: false, quiet: true });
  expect(JSON.stringify(out)).not.toMatch(/Asha/);
});
it('a plan for both is an ordinary plan; one with friends stays as it is', () => {
  const p = plainPlan({ title: 'Dinner with Asha', who: 'both', kind: 'dinner', with_name: 'Asha', bag: [{ title: 'Asha’s present' }] }, 'Asha');
  expect(p).toMatchObject({ title: 'Dinner', who: 'me', with_name: null, quiet: true, bag: [{ title: 'Present' }] });
  const f = { title: 'Dinner', who: 'friends' as const, kind: 'dinner' as const, with_name: 'Kabir' };
  expect(plainPlan(f, 'Asha')).toMatchObject(f);
});
it('what he saves without changing it keeps the words it has', () => {
  const row = { title: 'Dinner with Asha', place: 'Asha’s', bag: [{ id: 'a', title: 'Asha’s present' }] };
  const view = plainPlan(row, 'Asha');
  expect(keepWords(row, view, { title: view.title, time: '20:00', bag: [{ ...view.bag![0], done: true }, { id: 'b', title: 'Keys' }] })).toEqual({ title: 'Dinner with Asha', time: '20:00', bag: [{ id: 'a', title: 'Asha’s present', done: true }, { id: 'b', title: 'Keys' }] });
  expect(keepWords(row, view, { title: 'Dinner out' })).toEqual({ title: 'Dinner out' });
});

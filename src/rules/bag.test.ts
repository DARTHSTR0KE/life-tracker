import { expect, it } from 'vitest';
import { lastBagOf, sameBag } from './bag';

const bag = (...titles: string[]) => titles.map((title) => ({ id: title, title, done: true }));
const plan = (id: string, start_date: string, title: string, b: ReturnType<typeof bag> | null) => ({ id, start_date, title, kind: null, bag: b });

it('the bag of the last one of its kind that had something in it', () => {
  const plans = [plan('1', '2026-05-01', 'Trip to Goa', bag('Charger')), plan('2', '2026-08-01', 'Trip to Coorg', bag('Tickets', 'Hoodie')), plan('3', '2026-10-01', 'Trip to Mumbai', []), plan('4', '2026-11-01', 'Gym', bag('Towel'))];
  const last = lastBagOf(plans, 'trip')!;
  expect(last.map((b) => b.title)).toEqual(['Tickets', 'Hoodie']);
  expect(sameBag(last)).toMatchObject([{ title: 'Tickets', done: false }, { title: 'Hoodie', done: false }]);
  expect(sameBag(last)[0].id).not.toBe('Tickets');
  expect(lastBagOf(plans, 'gym')!.map((b) => b.title)).toEqual(['Towel']);
  expect(lastBagOf(plans, 'gym', '4')).toBeNull();
  expect(lastBagOf(plans, 'wedding')).toBeNull();
});

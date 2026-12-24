import { expect, it } from 'vitest';
import { FRIENDS, PARTNER } from './planKinds';
import { whoOfPlan, whoOfSpecial, withNameFor } from './who';

const plan = (o: object = {}) => ({ title: 'Dinner', kind: 'dinner' as const, ...o });
it('what he said counts', () => {
  expect(whoOfPlan(plan({ who: 'me', with_name: PARTNER }), 'Coony')).toBe('me');
  expect(whoOfSpecial({ kind: 'date_day', who: 'friends' }, 'Coony')).toBe('friends');
});
it('not said: date day and movie night are for two', () => {
  expect(whoOfSpecial({ kind: 'date_day' }, 'Coony')).toBe('both');
  expect(whoOfSpecial({ kind: 'movie_night' }, 'Coony')).toBe('both');
  expect(whoOfSpecial({ kind: 'birthday' }, 'Coony')).toBe('me');
  expect(whoOfSpecial({ kind: 'other', with_name: 'Coony' }, 'Coony')).toBe('both');
});
it('not said on a plan: the partner’s name, the kind friends, else just him', () => {
  for (const with_name of [PARTNER, 'Coony', 'coony and Vicky']) expect(whoOfPlan(plan({ with_name }), 'Coony')).toBe('both');
  expect(whoOfPlan(plan({ with_name: 'Coonyverse' }), 'Coony')).toBe('me');
  expect(whoOfPlan(plan({ with_name: 'Vicky' }), 'Coony')).toBe('me');
  expect(whoOfPlan(plan({ with_name: FRIENDS }), 'Coony')).toBe('friends');
  expect(whoOfPlan(plan({ kind: 'friends' }), 'Coony')).toBe('friends');
  expect(whoOfPlan(plan({ kind: 'friends', with_name: PARTNER }), 'Coony')).toBe('both');
  expect(whoOfPlan(plan(), 'Coony')).toBe('me');
});
it('picking one keeps a name he typed', () => {
  expect(withNameFor('both', null)).toBe(PARTNER);
  expect(withNameFor('friends', PARTNER)).toBe(FRIENDS);
  expect(withNameFor('me', PARTNER)).toBeNull();
  expect(withNameFor('both', 'Vicky')).toBe('Vicky');
});

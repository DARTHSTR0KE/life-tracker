import { describe, expect, it } from 'vitest';
import { kindOf, parsePlan, placeOf, planWords, sceneOf, wayOf, withText } from './planKinds';

// Tuesday 22 December 2026, 10:42 in India.
const NOW = Date.parse('2026-12-22T10:42:00+05:30');
const read = (t: string) => parsePlan(t, NOW, 'Coony', 180);

describe('typing a plan', () => {
  it('reads the two examples from the spec', () => {
    expect(read('flight to Goa 5 Feb 14:35')).toMatchObject({ kind: 'trip', going_by: 'flight', title: 'Flight to Goa', day: '2027-02-05', time: '14:35', endDay: null, sure: true });
    expect(read('movie tomorrow 9 pm')).toMatchObject({ kind: 'movie', going_by: null, title: 'Movie', day: '2026-12-23', time: '21:00', sure: true });
  });
  it('reads the way back', () => {
    expect(read('flight to Goa 5 Feb 14:35 back 8 Feb 18:20')).toMatchObject({ title: 'Flight to Goa', day: '2027-02-05', time: '14:35', endDay: '2027-02-08', endTime: '18:20' });
    expect(read('train to Pune saturday 7:10 back monday')).toMatchObject({ day: '2026-12-26', time: '07:10', endDay: '2026-12-28' });
    expect(read('Goa trip 5 to 8 Feb')).toMatchObject({ kind: 'trip', going_by: null, title: 'Goa trip', day: '2027-02-05', endDay: '2027-02-08' });
    expect(read('Goa trip 5-8 feb')).toMatchObject({ day: '2027-02-05', endDay: '2027-02-08' });
  });
  it('knows who with', () => {
    expect(read('movie with Coony thursday 21:30')).toMatchObject({ title: 'Movie with Coony', with_name: '{partner}' });
    expect(read('dinner with my friends friday 20:00')?.with_name).toBe('friends');
    expect(read('concert with Vicky on 2 jan 7 pm')).toMatchObject({ kind: 'show', with_name: 'Vicky', day: '2027-01-02' });
    expect(read('date with Coony sunday')).toMatchObject({ date: true });
  });
  it('things to do stay tasks', () => {
    for (const t of ['Book flight to Goa tomorrow', 'call the wedding hall friday', 'Buy movie tickets', 'Pack for the trip', 'Edit the film 5 pm', 'Water the plants', 'gy']) expect(read(t), t).toBeNull();
    // The gym is a task as before; a plan is only offered.
    expect(read('gym at 7 tomorrow')).toMatchObject({ kind: 'gym', sure: false });
    expect(read('Goa trip')).toMatchObject({ day: null, sure: false });
  });
});

describe('words in a title', () => {
  it('give an event its scene', () => {
    const cases: [string, string | null][] = [
      ['Flight to Delhi', 'flight'], ['Fly BLR-DEL', 'flight'], ['Train to Pune', 'train'], ['Vande Bharat to Surat', 'train'], ['Ferry to Alibaug', 'ferry'], ['Volvo to Goa', 'bus'], ['Road trip', 'car'], ['Bike ride to Lonavala', 'two-wheeler'],
      ['Movie with Coony', 'cinema'], ['PVR Juhu', 'cinema'], ['Prateek concert', 'show'], ['Stand-up comedy', 'show'], ['Dinner by the beach', 'dinner'], ['Game night with Vicky', 'friends'], ['Gym', 'gym'], ['Riya’s wedding', 'wedding'], ['Comic Con', 'comic-con'], ['Goa trip', null],
    ];
    for (const [t, scene] of cases) expect(sceneOf({ title: t, kind: null }), t).toBe(scene);
  });
  it('leave work alone', () => {
    for (const t of ['Edit review call', 'Client review', 'Daily stand-up', 'Train the new editors', 'Training plan', 'Show the first cut', 'Business review', 'Party wall'.replace('Party wall', 'Car insurance'), 'Playlist review', 'Dentist']) expect(planWords(t), t).toBeNull();
  });
});

describe('plans from before kinds existed', () => {
  it('say it in their title; a chosen kind wins', () => {
    expect(kindOf({ title: 'Goa trip' })).toBe('trip');
    expect(wayOf({ title: 'Flight to Goa' })).toBe('flight');
    expect(kindOf({ title: 'Vicky’s place' })).toBe('other');
    expect(kindOf({ title: 'Goa trip', kind: 'friends' })).toBe('friends');
    expect(wayOf({ title: 'Flight to Goa', kind: 'trip', going_by: null })).toBeNull();
  });
});

it('where a trip goes', () => {
  expect(placeOf({ title: 'Flight to Goa' })).toBe('Goa');
  expect(placeOf({ title: 'Goa with Coony' })).toBe('Goa');
  expect(placeOf({ title: 'Goa trip' })).toBe('Goa');
  expect(placeOf({ title: 'Ferry to Alibaug with Coony' })).toBe('Alibaug');
  expect(placeOf({ title: 'Road trip', place: 'Coorg' })).toBe('Coorg');
  expect(placeOf({ title: 'Trip' })).toBe('Trip');
});
it('who with, in words', () => {
  expect(withText({ with_name: '{partner}' }, 'Coony')).toBe('Coony');
  expect(withText({ with_name: 'friends' }, 'Coony')).toBe('Friends');
  expect(withText({ with_name: 'Vicky' }, 'Coony')).toBe('Vicky');
  expect(withText({ with_name: null }, 'Coony')).toBeNull();
});

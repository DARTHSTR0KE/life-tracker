import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { habitPicture, roundName, withPictures, type NoteAbout } from './notePicture';
import type { Note } from './notes';
import { PICTURES } from './scene';

const about = (o: Partial<NoteAbout> = {}): NoteAbout => ({
  tasks: [{ id: 't', title: 'Call the bank' }, { id: 'p', title: 'Pack for Alibaug' }, { id: 'r', title: 'Edit the reel' }],
  plans: [
    { id: 'film', title: 'Film', kind: 'movie', start_date: '2026-12-22', end_date: null, time: '19:00', who: 'both', deleted_at: null },
    { id: 'trip', title: 'Alibaug', kind: 'trip', going_by: 'ferry', start_date: '2026-12-22', end_date: null, time: '11:00', who: 'both', deleted_at: null },
    { id: 'other', title: 'Passport office', kind: 'other', start_date: '2026-12-22', end_date: null, time: '11:00', who: 'me', deleted_at: null },
  ] as unknown as NoteAbout['plans'],
  events: [
    { id: 'call', title: 'Client call', start_date: '2026-12-22', end_date: null, time: '14:00', event: true, deleted_at: null },
    { id: 'office', title: 'Fire drill', start_date: '2026-12-22', end_date: null, time: '15:00', event: true, deleted_at: null },
  ] as unknown as NoteAbout['events'],
  outings: [{ id: 'day', picture: 'date' }, { id: 'secret', picture: 'date', quiet: true }],
  partner: 'Ar', hidden: false, light: () => 'day', ...o,
});
const note = (o: Partial<Note>): Note => ({ key: 'k', kind: 'task', day: '2026-12-22', at: 1, until: 2, title: '', body: '', route: '/', buttons: [], target: null, counts: false, ...o });
const pic = (o: Partial<Note>, a: Partial<NoteAbout> = {}) => withPictures([note(o)], about(a))[0].pic;

describe('the round picture of a note', () => {
  it('a task, a question, something held and a gap: what he does there', () => {
    for (const kind of ['task', 'ask', 'held', 'gap'] as const) {
      expect(pic({ kind, target: 't' })).toBe('call-day');
      expect(pic({ kind, target: 'p' })).toBe('pack-day');
      expect(pic({ kind, target: 'r' })).toBe('work-day');
    }
    // About nothing in particular: the mentor himself.
    expect(pic({ kind: 'ask' })).toBe('chai-day');
  });
  it('an event, leaving and the day before: the plan, a call, or the board', () => {
    expect(pic({ kind: 'leave', target: 'trip' })).toBe('ferry_2-day');
    expect(pic({ kind: 'eve', target: 'film' })).toBe('cinema_2-night');
    expect(pic({ kind: 'event', target: 'call' })).toBe('call-day');
    expect(pic({ kind: 'event', target: 'office' })).toBe('plan-day');
    expect(pic({ kind: 'leave', target: 'other' })).toBe('plan-day');
    expect(pic({ kind: 'leave', key: 'leave:day:2026-12-22:18:00' })).toBe('date-day');
  });
  it('the rest', () => {
    expect(['pack', 'steps', 'day', 'today', 'bedtime', 'talk'].map((kind) => pic({ kind: kind as Note['kind'] }))).toEqual(['pack-day', 'steps-day', 'plan-day', 'plan-day', 'sleep-day', 'chai-day']);
    const habits = (ids: string) => pic({ kind: 'habits', buttons: [{ act: 'open', label: 'Start', route: `/?habits=${ids}` }] }, { light: () => 'night' });
    expect(['read', 'pushups,read', 'walk', 'plank,pushups', ''].map(habits)).toEqual(['read-night', 'pushups-night', 'steps-night', 'home-night', 'home-night']);
  });
  it('new chapters, and a chapter for a free half hour: he reads', () => {
    expect(pic({ kind: 'chapters', route: '/shelf/comic/x' }, { light: () => 'night' })).toBe('read-night');
    expect(pic({ kind: 'gap', target: null, route: '/shelf/comic/x' })).toBe('read-day');
    expect(pic({ kind: 'chapters', route: '/shelf/comic/x' }, { hidden: true })).toBe('read-day');
  });
  it('while only his own things are shown: never the two of them, and nothing that gives it away', () => {
    const hidden = { hidden: true };
    expect(pic({ kind: 'leave', target: 'trip' }, hidden)).toBe('ferry-day');
    expect(pic({ kind: 'eve', target: 'film' }, hidden)).toBe('cinema_1-night');
    expect(pic({ kind: 'leave', key: 'leave:secret:2026-12-22:18:00' }, hidden)).toBe('plan-day');
    expect(pic({ kind: 'leave', key: 'leave:day:2026-12-22:18:00' }, hidden)).toBe('walk-day');
  });
  it('every picture there can be is in the app, in three worlds', () => {
    for (const w of ['vice', 'skyline', 'firstlight']) for (const p of [...PICTURES, habitPicture('read')]) for (const l of ['day', 'night'] as const) {
      if (/^(cinema|show)/.test(p) && l === 'day') expect(roundName(p, l)).toBe(`${p}-night`);
      expect(existsSync(`art/round/${w}-${roundName(p, l)}.webp`), `${w}-${roundName(p, l)}`).toBe(true);
    }
  });
});

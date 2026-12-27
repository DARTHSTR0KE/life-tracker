import { describe, expect, it } from 'vitest';
import { mentorCard, rowsOf, type CardInput } from './card';

const TITLES: Record<string, string> = { report: 'Annual report, second draft' };
const base: CardInput = { world: 'vice' as const, stands: null, titleOf: (id) => TITLES[id] ?? null, clock: null, held: null, page: null, closed: null, busy: false };
const clock = { id: 'report', planned: 20, long: null, doing: null, enough: null, quick: false };
const labels = (i: Partial<CardInput>) => mentorCard({ ...base, ...i })?.buttons.map((b) => b.label);

describe('the mentor on the pop-up', () => {
  it('says nothing when there is nothing: the strip shows what is on', () => {
    expect(mentorCard(base)).toBeNull();
    // A clock he just started from a task is the strip, with its line.
    expect(mentorCard({ ...base, clock })).toBeNull();
  });
  it('the clock with a finish line, and getting back in', () => {
    expect(mentorCard({ ...base, clock: { ...clock, enough: 'send' } })).toMatchObject({ face: 'ring', asks: false, title: 'Annual report, second draft', small: 'Enough today: ready to send' });
    expect(mentorCard({ ...base, clock: { ...clock, enough: 'send', doing: 'Just getting back in' } })?.small).toBe('Just getting back in');
    expect(labels({ clock: { ...clock, doing: 'x' } })).toEqual(['It’s done', 'Something came up']);
    expect(labels({ clock: { ...clock, doing: 'x', quick: true } })).toEqual(['Done', 'Something came up']);
  });
  it('asks when the clock ends; after an hour the first answer is ten minutes off', () => {
    const stands = { why: 'round', id: 'report' } as const;
    expect(mentorCard({ ...base, clock, stands })).toMatchObject({ asks: true, face: 'talk', title: 'How’s it going, Ro?', small: '20\u00a0min on “Annual report”' });
    expect(labels({ clock, stands })).toEqual(['Keep going', 'It’s done', 'I’m stuck', 'Something came up']);
    const long = mentorCard({ ...base, clock: { ...clock, long: 60 }, stands })!;
    expect(long.small).toBe('That’s 1\u00a0h straight. Up you get, ten minutes.');
    expect(long.buttons[0].label).toBe('Ten minutes off');
    expect(rowsOf(long)).toBe(3);
  });
  it('brings back what it held, with his line', () => {
    const held = { id: 'report', back: '17:10', line: 'page 12', today: true };
    expect(mentorCard({ ...base, held })).toMatchObject({ asks: false, title: 'I’m holding “Annual report”', small: '17:10' });
    expect(mentorCard({ ...base, held, busy: true })).toBeNull();
    expect(mentorCard({ ...base, held: { ...held, today: false } })).toBeNull();
    expect(mentorCard({ ...base, held, stands: { why: 'held', id: 'report' } })).toMatchObject({ asks: true, title: 'Ready to pick “Annual report” up again?', small: 'You were at: page 12' });
  });
  it('after a quiet hour, in the morning, while a time is chosen, and when the day is over', () => {
    expect(labels({ stands: { why: 'quiet', id: null } })).toEqual(['Yes, show me', 'Not today']);
    expect(mentorCard({ ...base, page: { what: 'plan' } })?.title).toBe('Making the plan');
    expect(mentorCard({ ...base, page: { what: 'came', id: 'report' }, clock: { ...clock, enough: 'part' } })).toMatchObject({ title: 'Annual report, second draft', small: 'Waiting for a time' });
    expect(mentorCard({ ...base, closed: 'Tomorrow, 11:00' })).toMatchObject({ title: 'That was the day', small: 'Tomorrow, 11:00' });
  });
});

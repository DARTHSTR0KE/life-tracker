import { describe, expect, it } from 'vitest';
import { cuteMomentNow, eligibleMoments, maxMoments, slotMinute, type CuteMomentInput } from './cuteMoments';

const at = (hm: string) => new Date(`2026-12-22T${hm}:00+05:30`);
const base = (over: Partial<CuteMomentInput> = {}): CuteMomentInput => ({
  day: '2026-12-22',
  now: at('21:20'),
  enabled: true,
  partnerSet: true,
  dateDay: false,
  movieNight: false,
  quiet: { start: '22:30', end: '07:30' },
  reminderShowing: false,
  shownToday: 0,
  habitsDone: 0,
  ...over,
});

describe('cute moments', () => {
  it('one a day, up to three on date days and movie nights', () => {
    expect(maxMoments({ dateDay: false, movieNight: false })).toBe(1);
    expect(maxMoments({ dateDay: true, movieNight: false })).toBe(3);
    expect(maxMoments({ dateDay: false, movieNight: true })).toBe(3);
    expect(cuteMomentNow(base())).not.toBeNull();
    expect(cuteMomentNow(base({ shownToday: 1 }))).toBeNull();
    expect(cuteMomentNow(base({ dateDay: true, shownToday: 2 }))).not.toBeNull();
    expect(cuteMomentNow(base({ dateDay: true, shownToday: 3 }))).toBeNull();
  });

  it('waits for the day’s random time, the same on every device', () => {
    const slot = slotMinute('2026-12-22', 0, 1);
    expect(slot).toBeGreaterThanOrEqual(600);
    expect(slot).toBeLessThan(21 * 60 + 30);
    expect(slotMinute('2026-12-22', 0, 1)).toBe(slot);
    const before = new Date(at('00:00').getTime() + (slot - 1) * 60_000);
    expect(cuteMomentNow(base({ now: before }))).toBeNull();
    // Date days spread three slots through the day.
    const three = [0, 1, 2].map((n) => slotMinute('2026-12-27', n, 3));
    expect([...three].sort((a, b) => a - b)).toEqual(three);
  });

  it('never without a partner, with the switch off, in quiet hours or over a reminder', () => {
    expect(cuteMomentNow(base({ partnerSet: false }))).toBeNull();
    expect(cuteMomentNow(base({ enabled: false }))).toBeNull();
    expect(cuteMomentNow(base({ reminderShowing: true }))).toBeNull();
    expect(cuteMomentNow(base({ now: at('23:00') }))).toBeNull();
    expect(cuteMomentNow(base({ now: at('07:00') }))).toBeNull();
  });

  it('picks moments that fit: selfie in the afternoon, slow dance in the evening, twirl on date days', () => {
    expect(eligibleMoments({ dateDay: false, habitsDone: 0 }, 11 * 60)).toEqual(['flower', 'peekaboo']);
    expect(eligibleMoments({ dateDay: false, habitsDone: 3 }, 13 * 60)).toEqual(['flower', 'peekaboo', 'highfive', 'selfie']);
    expect(eligibleMoments({ dateDay: true, habitsDone: 0 }, 19 * 60)).toEqual(['flower', 'peekaboo', 'dance', 'twirl']);
  });
});

import { describe, expect, it } from 'vitest';
import { fitLine, fitRows, nudge, type DayStop } from './fit';

const s = (time: string, title: string, minutes: number | null = null): DayStop => ({ id: title, time, title, minutes });
const day = [s('15:00', 'the reel', 90), s('18:00', 'Call the bank', 10), s('20:00', 'Dinner'), s('21:30', 'Pack', 20), s('09:00', 'Standup', 15)];

describe('where a new task lands', () => {
  it('one before it and three after it', () => {
    expect(fitRows(day, s('16:40', 'Plumber', 10)).map((x) => x.title)).toEqual(['the reel', 'Plumber', 'Call the bank', 'Dinner', 'Pack']);
  });
  it('late in the day there is more before it; it is never there twice', () => {
    expect(fitRows([...day, s('10:00', 'Plumber')], s('22:00', 'Plumber', 10)).map((x) => x.title)).toEqual(['the reel', 'Call the bank', 'Dinner', 'Pack', 'Plumber']);
    expect(fitRows([], s('22:00', 'Plumber'))).toHaveLength(1);
  });
  it('says why there', () => {
    expect(fitLine(day, s('16:40', 'Plumber', 10))).toBe('Right after the reel.');
    expect(fitLine(day, s('17:15', 'Plumber', 10))).toBe('Before Call the bank.');
    expect(fitLine(day, s('16:00', 'Plumber', 10))).toBe('At the same time as the reel.');
    expect(fitLine(day, s('23:00', 'Plumber', 10))).toBe('After Pack.');
    expect(fitLine([], s('23:00', 'Plumber', 10))).toBe('Nothing else is on then.');
  });
  it('moves in steps of five, never before now and never past the date', () => {
    expect(nudge('16:40', 12)).toBe('16:50');
    expect(nudge('16:40', -300, 15 * 60 + 41)).toBe('15:45');
    expect(nudge('23:50', 60)).toBe('23:55');
  });
});

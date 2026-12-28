import { describe, expect, it } from 'vitest';
import { lastSevenDays, slipCounts, weekHours, weekWords } from './week';

const at = (day: string, hm: string) => new Date(`${day}T${hm}:00+05:30`).toISOString();
const focus = (day: string, hm: string, min: number) => ({ task_id: 't', started_at: at(day, hm), planned_min: min, actual_min: min });
const base = { today: '2026-12-24', now: Date.parse('2026-12-24T20:00:00+05:30'), rule: 0, partner: 'Coony', sessions: [], games: [], logs: [], plans: [], special: [] };

describe('Your week', () => {
  it('is the last seven days, today last', () => {
    expect(lastSevenDays('2026-12-24')).toEqual(['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']);
  });
  it('work is time with a clock, on the day it started', () => {
    const w = weekHours({ ...base, sessions: [focus('2026-12-23', '23:50', 40), focus('2026-12-24', '11:00', 60), focus('2026-12-01', '11:00', 60)] });
    expect(w.map((d) => d.work)).toEqual([0, 0, 0, 0, 0, 40, 60]);
  });
  it('games and books go together: what was played, and two minutes for a page', () => {
    const w = weekHours({ ...base, games: [{ started_at: at('2026-12-23', '21:00'), ended_at: at('2026-12-23', '22:30'), minutes: 90 }, { started_at: at('2026-12-24', '19:00'), ended_at: null, minutes: null }], logs: [{ day: '2026-12-23', pages: 10 }] });
    expect(w[5].play).toBe(110);
    // Still running: it counts when it is over.
    expect(w[6].play).toBe(0);
  });
  it('together: plans for two, date days and movie nights, once', () => {
    const plan = { id: 'p', place: null, title: 'Dinner', start_date: '2026-12-22', end_date: null, time: '19:00', end_time: '21:30', kind: 'dinner' as const, who: 'both' as const };
    const w = weekHours({ ...base, plans: [plan, { ...plan, who: 'me' as const, start_date: '2026-12-21' }, { ...plan, title: 'Alibaug', kind: 'trip' as const, time: null, end_time: null, start_date: '2026-12-19', end_date: '2026-12-20' }], special: [{ id: 'a', kind: 'date_day' as const, title: 'Date day', date: '2026-12-22' }, { id: 'b', kind: 'birthday' as const, title: 'Birthday', date: '2026-12-23' }] });
    expect(w.map((d) => d.together)).toEqual([0, 480, 480, 0, 360, 0, 0]);
  });
  it('a plan later today does not count yet', () => {
    const w = weekHours({ ...base, plans: [{ id: 'p', place: null, title: 'Dinner', start_date: '2026-12-24', end_date: null, time: '19:00', end_time: '22:00', kind: 'dinner' as const, who: 'both' as const }] });
    expect(w[6].together).toBe(60);
  });
  it('says it in a line', () => {
    const day = (work: number, together: number) => ({ day: '', work, play: 0, together });
    expect(weekWords([day(1900, 640)])).toBe('32 hours of work, 11 together');
    expect(weekWords([day(60, 0)])).toBe('1 hour of work');
    expect(weekWords([day(0, 300)])).toBe('5 hours together');
    expect(weekWords([day(10, 0)])).toBe('A quiet week');
  });
  it('what got in the way, most often first', () => {
    const s = (reason: 'came_up' | 'longer' | null, day = '2026-12-23') => ({ reason, day });
    expect(slipCounts([s('longer'), s('came_up'), s('came_up'), s(null), s('longer', '2026-12-10')], lastSevenDays('2026-12-24'))).toEqual([{ code: 'came_up', words: 'Something came up', n: 2 }, { code: 'longer', words: 'It took longer', n: 1 }]);
  });
});

it('chapters: a minute a page, and not a second time as pages of a book', () => {
  // 15 pages that evening, 5 of them a chapter: 10 pages of the book are 20 minutes, the chapter 5.
  const day = '2026-12-23';
  expect(weekHours({ ...base, logs: [{ day, pages: 15 }], comics: [{ day, pages: 5 }] })[5].play).toBe(25);
});

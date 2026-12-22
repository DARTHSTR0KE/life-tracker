import { describe, expect, it } from 'vitest';
import { calendarEvent, icsText, monthGrid, nextDateDayCard, nextSunday, planWhen, plansOn, upcomingPlans, type PlanLike } from './plans';

const plan = (o: Partial<PlanLike>): PlanLike => ({ id: 'p', title: 'Goa trip', start_date: '2027-03-22', end_date: null, time: null, place: null, deleted_at: null, ...o });

describe('plans', () => {
  it('a plan covers its start day, every day to its end, and no other', () => {
    const trip = plan({ end_date: '2027-03-24' });
    expect(plansOn([trip], '2027-03-21')).toEqual([]);
    expect(plansOn([trip], '2027-03-22')).toEqual([trip]);
    expect(plansOn([trip], '2027-03-24')).toEqual([trip]);
    expect(plansOn([trip], '2027-03-25')).toEqual([]);
    expect(plansOn([plan({ deleted_at: 'x' })], '2027-03-22')).toEqual([]);
  });

  it('upcoming: still-running plans first, then by start; finished ones drop off', () => {
    const a = plan({ id: 'a', title: 'Trip', start_date: '2027-03-20', end_date: '2027-03-23' });
    const b = plan({ id: 'b', title: 'Concert', start_date: '2027-03-22', time: '19:30' });
    const c = plan({ id: 'c', title: 'Old', start_date: '2027-03-01' });
    expect(upcomingPlans([b, c, a], '2027-03-21').map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('when words', () => {
    expect(planWhen(plan({ end_date: '2027-03-24', time: '09:00', place: 'Goa' }))).toBe('22–24 Mar · 9 am · Goa');
    expect(planWhen(plan({ start_date: '2027-03-30', end_date: '2027-04-02' }))).toBe('30 Mar – 2 Apr');
    expect(planWhen(plan({ time: '19:30' }))).toBe('22 Mar · 7:30 pm');
  });

  it('month grid starts on Monday and pads the weeks', () => {
    const g = monthGrid('2027-03');
    expect(g[0][0]).toBe('2027-03-01'); // 1 Mar 2027 is a Monday
    expect(g.every((w) => w.length === 7)).toBe(true);
    const apr = monthGrid('2027-04');
    expect(apr[0].slice(0, 4)).toEqual([null, null, null, '2027-04-01']); // 1 Apr 2027 is a Thursday
    expect(apr.flat().filter(Boolean)).toHaveLength(30);
  });

  it('phone calendar event: all-day spans whole days; a time makes a 1-hour event', () => {
    expect(calendarEvent(plan({ end_date: '2027-03-24', place: 'Goa' }))).toEqual({
      title: 'Goa trip',
      location: 'Goa',
      allDay: true,
      beginMs: Date.parse('2027-03-22T00:00:00+05:30'),
      endMs: Date.parse('2027-03-25T00:00:00+05:30'),
    });
    const t = calendarEvent(plan({ time: '19:30' }));
    expect(t.allDay).toBe(false);
    expect(t.endMs - t.beginMs).toBe(60 * 60_000);
  });

  it('.ics for Windows: all-day dates, end exclusive, text escaped', () => {
    const ics = icsText(plan({ title: 'Trip, Goa; fun', end_date: '2027-03-24' }), '2026-12-22T10:00:00.000Z');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270322');
    expect(ics).toContain('DTEND;VALUE=DATE:20270325');
    expect(ics).toContain('SUMMARY:Trip\\, Goa\\; fun');
    expect(ics.split('\r\n').length).toBeGreaterThan(5);
    const timed = icsText(plan({ time: '19:30' }), '2026-12-22T10:00:00.000Z');
    expect(timed).toContain('DTSTART:20270322T140000Z');
  });
});

describe('next date day card', () => {
  const dd = (date: string) => ({ id: date, kind: 'date_day' as const, date, month: null, day: null, repeat_yearly: false, title: 'Date day with {partner}', since_year: null, deleted_at: null });

  it('the next Sunday: today when it is Sunday, else the coming one', () => {
    expect(nextSunday('2026-12-22')).toBe('2026-12-27'); // Tue
    expect(nextSunday('2026-12-27')).toBe('2026-12-27'); // Sun
  });

  it('shows the next date day with a countdown', () => {
    expect(nextDateDayCard([dd('2026-12-27')], '2026-12-22', 'Coony')).toEqual({
      kind: 'next',
      id: '2026-12-27',
      title: 'Date day with Coony',
      date: '2026-12-27',
      inDays: 5,
    });
  });

  it('with none planned, suggests adding one next Sunday', () => {
    expect(nextDateDayCard([dd('2026-12-20')], '2026-12-22', 'Coony')).toEqual({ kind: 'suggest', date: '2026-12-27', inDays: 5 });
  });
});

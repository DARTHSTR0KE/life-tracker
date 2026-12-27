import { describe, expect, it } from 'vitest';
import {
  allowedInQuietHours,
  istAt,
  occurrences,
  planBedtime,
  planReminders,
  remindersFromSeed,
  type BedtimeInput,
  type SpecialDayLike,
} from './notify';
import { istClock } from './day';

const quiet = { start: '22:30', end: '07:30' };
const hm = (ms: number) => {
  const { hour, minute } = istClock(ms);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

describe('istAt', () => {
  it('is India time', () => {
    expect(new Date(istAt('2026-12-19', '08:30')).toISOString()).toBe('2026-12-19T03:00:00.000Z');
  });
});

describe('quiet hours', () => {
  const at2330 = istAt('2026-12-19', '23:30');
  it('blocks ordinary reminders', () => {
    expect(allowedInQuietHours(at2330, quiet, { kind: 'reminder' })).toBe(false);
  });
  it('lets the bedtime reminder and the birthday-eve reminder through', () => {
    expect(allowedInQuietHours(at2330, quiet, { kind: 'bedtime' })).toBe(true);
    expect(allowedInQuietHours(at2330, quiet, { kind: 'reminder', birthdayEve: true })).toBe(true);
  });
  it('allows anything outside quiet hours', () => {
    expect(allowedInQuietHours(istAt('2026-12-19', '12:00'), quiet, { kind: 'reminder' })).toBe(true);
  });
});

describe('bedtime', () => {
  const bed = (over: Partial<BedtimeInput> = {}) =>
    planBedtime({ now: istAt('2026-12-22', '12:30'), day: '2026-12-22', bedtime: '01:30', wake: '09:00', habitsDone: 0, gameRunning: false, title: 'Ro', body: 'Bed', ...over });
  const when = (r: ReturnType<typeof bed>) => r && new Date(r.at + 330 * 60_000).toISOString().slice(5, 16).replace('T', ' ');

  it('30 minutes before he sleeps, only under 3 of 4 habits or with a game running', () => {
    expect(when(bed({ bedtime: '23:30', wake: '07:30' }))).toBe('12-22 23:30');
    expect(bed({ habitsDone: 2 })).not.toBeNull();
    expect(bed({ habitsDone: 3 })).toBeNull();
    expect(when(bed({ habitsDone: 4, gameRunning: true }))).toBe('12-23 01:30');
  });
  it('at 00:30 the one of tonight is still ahead', () => {
    expect(when(bed({ now: istAt('2026-12-23', '00:30'), day: '2026-12-23' }))).toBe('12-23 01:30');
  });
  it('after midnight it is about last night’s own habits', () => {
    const late = { now: istAt('2026-12-27', '00:15'), day: '2026-12-27', night: { day: '2026-12-26', habitsDone: 4 } };
    expect(bed(late)).toBeNull();
    expect(bed({ ...late, night: { day: '2026-12-26', habitsDone: 1 } })?.key).toBe('bedtime:2026-12-26');
    expect(bed({ ...late, night: { day: '2026-12-26', habitsDone: 1, quietDay: true } })).toBeNull();
  });
  it('not on a date day, not in a film, not while he is away, and not when it is off', () => {
    expect(bed({ quietDay: true })).toBeNull();
    expect(bed({ pausedUntil: istAt('2026-12-23', '02:00') })).toBeNull();
    expect(bed({ busy: [{ from: istAt('2026-12-22', '20:00'), to: istAt('2026-12-24', '03:00') }] })).toBeNull();
    expect(bed({ bedtime: null })).toBeNull();
  });
});

describe('special-day reminders', () => {
  const text = { partnerName: 'Coony', when: (d: number) => (d === 0 ? 'Today.' : d === 1 ? 'Tomorrow.' : `In ${d} days.`) };
  const bday: SpecialDayLike = { id: 'b', kind: 'birthday', month: 1, day: 10, repeat_yearly: true, title: "{partner}'s birthday" };

  it('reads the seed format', () => {
    expect(remindersFromSeed({ days_before: [7], evening_before: '23:30', on_day: '08:00' })).toEqual([
      { daysBefore: 7, time: '09:00' },
      { daysBefore: 1, time: '23:30' },
      { daysBefore: 0, time: '08:00', note: undefined },
    ]);
    const date = remindersFromSeed({ day_before: ['18:00 finalise the plan', "21:00 only if the plan isn't final"], on_day: '09:00' });
    expect(date?.[1]).toMatchObject({ daysBefore: 1, time: '21:00', onlyIfPlanNotFinal: true });
  });

  it('repeats yearly, including across the new year', () => {
    expect(occurrences(bday, '2026-12-19', '2027-02-01')).toEqual(['2027-01-10']);
    expect(occurrences({ ...bday, month: 2, day: 29 }, '2027-01-01', '2027-12-31')).toEqual(['2027-02-28']);
    expect(occurrences({ id: 'x', kind: 'other', date: '2026-12-25', title: 'x' }, '2026-12-19', '2027-01-31')).toEqual(['2026-12-25']);
  });

  it('a birthday rings at 23:30 the evening before, despite quiet hours', () => {
    const plan = planReminders({ now: istAt('2027-01-01', '12:00'), days: [bday], quiet, text });
    expect(plan.map((p) => `${new Date(p.at + 330 * 60_000).toISOString().slice(0, 10)} ${hm(p.at)}`)).toEqual([
      '2027-01-09 23:30',
      '2027-01-10 09:00',
    ]);
    expect(plan[0].title).toBe("Coony's birthday");
    expect(plan[0].body).toBe('Tomorrow.');
  });

  it('while only his own things show, a day about both rings and says only that', () => {
    const plan = planReminders({ now: istAt('2027-01-01', '12:00'), days: [bday], quiet, text, hushed: () => true });
    expect(plan.length).toBeGreaterThan(0);
    for (const p of plan) expect(p).toMatchObject({ title: expect.stringMatching(/^Something you saved is (today|tomorrow|in \d+ days)$/), body: 'Open the app to see it.', route: `/saved/${bday.id}` });
  });
  it('other reminders in quiet hours are dropped', () => {
    const late: SpecialDayLike = { ...bday, kind: 'anniversary', reminders: [{ daysBefore: 1, time: '23:30' }] };
    expect(planReminders({ now: istAt('2027-01-01', '12:00'), days: [late], quiet, text })).toEqual([]);
  });

  it('date day: 18:00 and 21:00 the day before, 09:00 on the day; 21:00 stops once the plan is final', () => {
    const date: SpecialDayLike = { id: 'd', kind: 'date_day', date: '2026-12-27', title: 'Date day with {partner}' };
    const plan = planReminders({ now: istAt('2026-12-19', '12:00'), days: [date], quiet, text });
    expect(plan.map((p) => hm(p.at))).toEqual(['18:00', '21:00', '09:00']);
    expect(plan[0].body).toBe('Tomorrow. Finalise the plan and clear the day.');
    const final = planReminders({ now: istAt('2026-12-19', '12:00'), days: [{ ...date, plan_final: true }], quiet, text });
    expect(final.map((p) => hm(p.at))).toEqual(['18:00', '09:00']);
  });

  it('only plans ahead within the window and never in the past', () => {
    const far: SpecialDayLike = { ...bday, month: 3, day: 1 };
    expect(planReminders({ now: istAt('2026-12-19', '12:00'), days: [far], quiet, text })).toEqual([]);
    expect(planReminders({ now: istAt('2027-01-10', '10:00'), days: [bday], quiet, text })).toEqual([]);
  });

  it('skips deleted days', () => {
    expect(planReminders({ now: istAt('2027-01-01', '12:00'), days: [{ ...bday, deleted_at: 'x' }], quiet, text })).toEqual([]);
  });

  it('a started movie night pauses reminders, except the birthday-eve one', () => {
    const movie: SpecialDayLike = { id: 'm', kind: 'movie_night', date: '2027-01-10', title: 'Movie night' };
    const all = planReminders({ now: istAt('2027-01-09', '12:00'), days: [bday, movie], quiet, text, pausedUntil: istAt('2027-01-10', '18:00') });
    // 23:30 birthday eve still rings; the 09:00 birthday and 17:00 movie reminders are paused.
    expect(all.map((p) => hm(p.at))).toEqual(['23:30']);
  });

  it('a date day’s day-before reminder opens its plan', () => {
    const date: SpecialDayLike = { id: 'd', kind: 'date_day', date: '2026-12-27', title: 'Date day' };
    const plan = planReminders({ now: istAt('2026-12-19', '12:00'), days: [date], quiet, text });
    expect(plan[0].route).toBe('/us/plan/d');
    expect(plan[2].route).toBe('/');
  });

  it('uses the per-occurrence title when given', () => {
    const plan = planReminders({ now: istAt('2027-01-01', '12:00'), days: [bday], quiet, text: { ...text, title: (_d, date) => `T ${date}` } });
    expect(plan[0].title).toBe('T 2027-01-10');
  });
});

describe('with My day (awake 9:00 to 2:00)', () => {
  it('a reminder for before he is up waits until he is; the birthday eve stays 23:30', () => {
    const bday: SpecialDayLike = { id: 'b', kind: 'birthday', month: 12, day: 25, repeat_yearly: true, title: 'x', reminders: [{ daysBefore: 1, time: '23:30' }, { daysBefore: 0, time: '08:00' }] };
    const p = planReminders({ now: istAt('2026-12-22', '12:30'), days: [bday], quiet: { start: '02:00', end: '09:00' }, text: { partnerName: 'Coony', when: () => '' } });
    expect(p.map((x) => new Date(x.at + 330 * 60_000).toISOString().slice(5, 16).replace('T', ' '))).toEqual(['12-24 23:30', '12-25 09:00']);
  });
  it('the partner’s birthday asks for ideas three weeks before, and only that one', () => {
    const bday: SpecialDayLike = { id: 'b', kind: 'birthday', month: 9, day: 30, repeat_yearly: true, title: 'x', reminders: [{ daysBefore: 7, time: '09:00' }] };
    const text = { partnerName: 'Coony', when: (d: number) => `In ${d} days.` };
    const run = (d: SpecialDayLike) => planReminders({ now: istAt('2026-09-09', '08:00'), days: [d], quiet, text }).map((p) => [p.key.split(':')[2], p.body, p.route]);
    expect(run({ ...bday, group: 'partner' })[0]).toEqual(['2026-09-30', 'In 21 days. Any ideas for a present?', '/us/notes']);
    expect(run({ ...bday, group: 'friend' }).map((r) => r[1])).toEqual(['In 7 days.']);
    // He chose no reminders at all: then this one doesn't come either.
    expect(run({ ...bday, group: 'partner', reminders: [] })).toHaveLength(0);
  });
  it('a date day with a time to leave says that instead of the general one the evening before', () => {
    const date: SpecialDayLike = { id: 'd', kind: 'date_day', date: '2026-12-27', title: 'Date day' };
    const run = (leaves?: Set<string>) => planReminders({ now: istAt('2026-12-19', '12:00'), days: [date], quiet, text: { partnerName: 'Coony', when: () => '' }, leaves }).map((p) => hm(p.at));
    expect(run()).toEqual(['18:00', '21:00', '09:00']);
    expect(run(new Set(['d']))).toEqual(['21:00', '09:00']);
  });
});

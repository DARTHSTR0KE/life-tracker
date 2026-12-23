import { describe, expect, it } from 'vitest';
import {
  allowedInQuietHours,
  istAt,
  notificationId,
  nudgeSlots,
  occurrences,
  planDay,
  planReminders,
  remindersFromSeed,
  type DayPlanInput,
  type SpecialDayLike,
} from './notify';
import { istClock } from './day';

const quiet = { start: '22:30', end: '07:30' };
const work = { start: '10:00', end: '19:00' };
const hm = (ms: number) => {
  const { hour, minute } = istClock(ms);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

describe('istAt', () => {
  it('is India time', () => {
    expect(new Date(istAt('2026-12-19', '08:30')).toISOString()).toBe('2026-12-19T03:00:00.000Z');
  });
});

describe('notificationId', () => {
  it('is a stable positive int', () => {
    expect(notificationId('a')).toBe(notificationId('a'));
    expect(notificationId('a')).not.toBe(notificationId('b'));
    expect(notificationId('nudge:2026-12-19:0')).toBeGreaterThan(0);
    expect(notificationId('nudge:2026-12-19:0')).toBeLessThan(2 ** 31);
  });
});

describe('quiet hours', () => {
  const at2330 = istAt('2026-12-19', '23:30');
  it('blocks nudges, mornings and ordinary reminders', () => {
    expect(allowedInQuietHours(at2330, quiet, { kind: 'nudge' })).toBe(false);
    expect(allowedInQuietHours(at2330, quiet, { kind: 'reminder' })).toBe(false);
    expect(allowedInQuietHours(istAt('2026-12-19', '07:00'), quiet, { kind: 'morning' })).toBe(false);
  });
  it('lets the bedtime nudge and the birthday-eve reminder through', () => {
    expect(allowedInQuietHours(at2330, quiet, { kind: 'bedtime' })).toBe(true);
    expect(allowedInQuietHours(at2330, quiet, { kind: 'reminder', birthdayEve: true })).toBe(true);
  });
  it('allows anything outside quiet hours', () => {
    expect(allowedInQuietHours(istAt('2026-12-19', '12:00'), quiet, { kind: 'nudge' })).toBe(true);
  });
});

describe('nudgeSlots', () => {
  const base = { day: '2026-12-19', workHours: work, quiet };
  it('caps by nudge style', () => {
    expect(nudgeSlots({ ...base, style: 'gentle' })).toHaveLength(3);
    expect(nudgeSlots({ ...base, style: 'normal' })).toHaveLength(6);
    // Persistent wants 10 but the day only has room for 8 slots 90 min apart.
    expect(nudgeSlots({ ...base, style: 'persistent' }).length).toBeLessThanOrEqual(10);
  });
  it('starts an hour into work, then every 90 min, never in quiet hours', () => {
    const slots = nudgeSlots({ ...base, style: 'persistent' });
    expect(slots.map((s) => hm(s.at))).toEqual(['11:00', '12:30', '14:00', '15:30', '17:00', '18:30', '20:00', '21:30']);
    expect(slots.map((s) => s.window)).toEqual(['work', 'work', 'work', 'work', 'work', 'work', 'evening', 'evening']);
    for (let i = 1; i < slots.length; i++) expect(slots[i].at - slots[i - 1].at).toBeGreaterThanOrEqual(90 * 60_000);
  });
  it('is the same every time (rebuilding never adds nudges)', () => {
    expect(nudgeSlots({ ...base, style: 'normal' })).toEqual(nudgeSlots({ ...base, style: 'normal' }));
  });
});

describe('planDay', () => {
  const input = (over: Partial<DayPlanInput> = {}): DayPlanInput => ({
    now: istAt('2026-12-19', '09:00'),
    day: '2026-12-19',
    rolloverMin: 240,
    style: 'normal',
    workHours: work,
    quiet,
    habitsDone: 0,
    topWorkTask: 'Send the deck',
    nextHabit: 'Push-ups',
    gameRunning: false,
    text: { appName: 'Life Tracker', morning: 'Morning!', nudge: () => 'Just {task}.', bedtime: 'Bedtime.' },
    ...over,
  });

  it('a date day has no nudges and no bedtime nudge, but keeps the morning line', () => {
    const plan = planDay(input({ quietDay: true }));
    expect(plan.map((p) => p.kind)).toEqual(['morning']);
  });

  it('a movie night pause skips the bedtime nudge inside it', () => {
    const plan = planDay(input({ now: istAt('2026-12-19', '21:00'), pausedUntil: istAt('2026-12-20', '00:00') }));
    expect(plan.some((p) => p.kind === 'bedtime')).toBe(false);
  });

  it('schedules tomorrow morning at 08:30 once today’s has passed', () => {
    const plan = planDay(input());
    const morning = plan.filter((p) => p.kind === 'morning');
    expect(morning).toHaveLength(1);
    expect(new Date(morning[0].at).toISOString()).toBe('2026-12-20T03:00:00.000Z');
  });

  it('nudges about the top work task in work hours and the next habit in the evening', () => {
    const plan = planDay(input());
    const nudges = plan.filter((p) => p.kind === 'nudge');
    expect(nudges).toHaveLength(6);
    expect(nudges[0].body).toBe('Just Send the deck.');
    expect(nudges[0].route).toBe('/tasks');
  });

  it('drops work nudges with no open work task, and evening ones with all habits done', () => {
    const plan = planDay(input({ style: 'persistent', topWorkTask: null, nextHabit: null }));
    expect(plan.filter((p) => p.kind === 'nudge')).toHaveLength(0);
    const evening = planDay(input({ style: 'persistent', topWorkTask: null })).filter((p) => p.kind === 'nudge');
    expect(evening.map((n) => hm(n.at))).toEqual(['20:00', '21:30']);
    expect(evening[0].body).toBe('Just Push-ups.');
  });

  it('skips nudges already past and while paused', () => {
    const later = planDay(input({ now: istAt('2026-12-19', '13:00') })).filter((p) => p.kind === 'nudge');
    expect(later.map((n) => hm(n.at))).toEqual(['14:00', '15:30', '17:00', '18:30']);
    const paused = planDay(input({ now: istAt('2026-12-19', '13:00'), pausedUntil: istAt('2026-12-19', '15:00') }));
    expect(paused.filter((p) => p.kind === 'nudge').map((n) => hm(n.at))).toEqual(['15:30', '17:00', '18:30']);
  });

  it('keeps nudge ids stable across rebuilds', () => {
    const a = planDay(input()).filter((p) => p.kind === 'nudge');
    const b = planDay(input({ now: istAt('2026-12-19', '11:30') })).filter((p) => p.kind === 'nudge');
    expect(b[0].id).toBe(a[1].id);
  });

  it('bedtime at 23:30 only under 3 of 4 habits or with a game running', () => {
    expect(planDay(input({ habitsDone: 2 })).some((p) => p.kind === 'bedtime')).toBe(true);
    expect(planDay(input({ habitsDone: 3 })).some((p) => p.kind === 'bedtime')).toBe(false);
    const game = planDay(input({ habitsDone: 4, gameRunning: true })).find((p) => p.kind === 'bedtime');
    expect(game && hm(game.at)).toBe('23:30');
  });

  it('with a 04:00 rollover chosen in Settings, after midnight there is no bedtime left', () => {
    const plan = planDay(input({ now: istAt('2026-12-20', '01:00'), habitsDone: 0 }));
    expect(plan.some((p) => p.kind === 'bedtime')).toBe(false);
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
    expect(plan[0].route).toBe('/special/d/plan');
    expect(plan[2].route).toBe('/');
  });

  it('uses the per-occurrence title when given', () => {
    const plan = planReminders({ now: istAt('2027-01-01', '12:00'), days: [bday], quiet, text: { ...text, title: (_d, date) => `T ${date}` } });
    expect(plan[0].title).toBe('T 2027-01-10');
  });
});

describe('with My day (awake 9:00 to 2:00, work 11:00 to 23:00)', () => {
  const asleep = { start: '02:00', end: '09:00' };
  const hours = { start: '11:00', end: '23:00', wake: '09:00', sleep: '02:00', days: [1, 2, 3, 4, 5] };
  const plan = (now: number, day: string, over: Partial<DayPlanInput> = {}) =>
    planDay({
      now, day, rolloverMin: 0, style: 'persistent', workHours: hours, quiet: asleep, bedtime: '01:30', habitsDone: 0, topWorkTask: 'Deck', nextHabit: 'Plank', gameRunning: false,
      text: { appName: 'Ro', morning: 'Morning', nudge: () => '{task}', bedtime: 'Bed' }, ...over,
    });
  const says = (p: ReturnType<typeof plan>) => p.map((x) => [x.kind, new Date(x.at + 330 * 60_000).toISOString().slice(5, 16).replace('T', ' ')]);
  // 22 December 2026 is a Tuesday.
  const noon = istAt('2026-12-22', '12:30');

  it('bedtime comes at 1:30 that night, and the morning line when he wakes', () => {
    const p = plan(noon, '2026-12-22', { style: 'gentle' });
    expect(says(p).filter(([k]) => k !== 'nudge')).toEqual([['bedtime', '12-23 01:30'], ['morning', '12-23 09:00']]);
  });
  it('at 00:30 the bedtime of tonight is still ahead, whenever days start', () => {
    const late = istAt('2026-12-23', '00:30');
    expect(says(plan(late, '2026-12-22')).find(([k]) => k === 'bedtime')).toEqual(['bedtime', '12-23 01:30']);
    expect(says(plan(late, '2026-12-23', { rolloverMin: 0 })).find(([k]) => k === 'bedtime')).toEqual(['bedtime', '12-23 01:30']);
  });
  it('after midnight last night still has its reminders, about its own habits', () => {
    const night = { day: '2026-12-26', habitsDone: 4, nextHabit: null };
    // A quarter past midnight on Sunday, everything done on Saturday: nothing more tonight.
    const late = istAt('2026-12-27', '00:15');
    const tonight = (p: ReturnType<typeof plan>) => p.filter((x) => x.at < istAt('2026-12-27', '02:00')).map((x) => [x.kind, x.body]);
    expect(tonight(plan(late, '2026-12-27', { night }))).toEqual([]);
    expect(tonight(plan(late, '2026-12-27', { night: { ...night, habitsDone: 1, nextHabit: 'Read' } })).at(-1)).toEqual(['bedtime', 'Bed']);
    expect(tonight(plan(late, '2026-12-27', { night: { ...night, habitsDone: 1, nextHabit: 'Read', quietDay: true } }))).toEqual([]);
  });
  it('nothing nudges while he sleeps, also with quiet hours off', () => {
    for (const day of ['2026-12-22', '2026-12-26'])
      for (const quiet of [asleep, { start: '00:00', end: '00:00' }])
        for (const s of nudgeSlots({ day, style: 'persistent', workHours: hours, quiet, rolloverMin: 0 })) {
          const m = istClock(s.at).hour;
          expect(m < 2 || m >= 9).toBe(true);
        }
  });
  it('a working day nudges in work hours; a day off is all habits, from an hour after waking', () => {
    expect(nudgeSlots({ day: '2026-12-22', style: 'gentle', workHours: hours, quiet: asleep, rolloverMin: 0 }).map((s) => [hm(s.at), s.window])).toEqual([['12:00', 'work'], ['13:30', 'work'], ['15:00', 'work']]);
    expect(nudgeSlots({ day: '2026-12-26', style: 'gentle', workHours: hours, quiet: asleep, rolloverMin: 0 }).map((s) => [hm(s.at), s.window])).toEqual([['10:00', 'evening'], ['11:30', 'evening'], ['13:00', 'evening']]);
  });
  it('the bedtime reminder can be switched off', () => {
    expect(plan(noon, '2026-12-22', { bedtime: null }).some((p) => p.kind === 'bedtime')).toBe(false);
  });
  it('a reminder for before he is up waits until he is; the birthday eve stays 23:30', () => {
    const bday: SpecialDayLike = { id: 'b', kind: 'birthday', month: 12, day: 25, repeat_yearly: true, title: 'x', reminders: [{ daysBefore: 1, time: '23:30' }, { daysBefore: 0, time: '08:00' }] };
    const p = planReminders({ now: noon, days: [bday], quiet: asleep, text: { partnerName: 'Coony', when: () => '' } });
    expect(says(p)).toEqual([['reminder', '12-24 23:30'], ['reminder', '12-25 09:00']]);
  });
});

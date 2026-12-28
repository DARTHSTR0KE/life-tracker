import { describe, expect, it } from 'vitest';
import { addDays, dayStart } from './day';
import { SLIP_REASONS, type SlipReason } from './slips';
import { asText, behind, changeLines, countOf, equalTop, forTwo, inCommon, inWeek, movedWords, nextTalkDay, readSaid, slipAt, stonesOf, talkOf, TREND_WORDS, trendOf, tryWords, weekBars, weekOf, type SlipLike, type TalkInput } from './slipWeeks';
import type { TryRow } from './tries';

/** Indian time. */
const at = (day: string, hm: string) => dayStart(day, 0).getTime() + (Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3))) * 60_000;
let n = 0;
const slip = (day: string, reason: SlipReason | null = null, over: Partial<SlipLike> & { hm?: string } = {}): SlipLike => {
  const { hm = '23:15', ...rest } = over;
  return { id: `s${++n}`, task_id: `t${n}`, day, reason, nth: 1, title: `Task ${n}`, list: 'work', est_min: 60, had_steps: true, plan_time: null, created_at: new Date(at(day, hm)).toISOString(), ...rest };
};
const many = (day: string, of: Partial<Record<SlipReason, number>>, without = 0) => [...Object.entries(of).flatMap(([r, k]) => Array.from({ length: k! }, () => slip(day, r as SlipReason))), ...Array.from({ length: without }, () => slip(day))];
// 27 December 2026 and 3 January 2027 are Sundays.
const SUN = '2026-12-27';

describe('a week goes from Sunday 18:30 to Sunday 18:30', () => {
  it('belongs to the talk that comes next', () => {
    expect(weekOf(at(SUN, '18:29'), 0)).toBe(SUN);
    expect(weekOf(at(SUN, '18:30'), 0)).toBe('2027-01-03');
    expect(weekOf(at('2026-12-31', '23:59'), 0)).toBe('2027-01-03');
    expect(weekOf(at('2027-01-01', '00:01'), 0)).toBe('2027-01-03');
    expect(weekOf(at(SUN, '12:00'), 3)).toBe('2026-12-30');
    expect(weekOf(at(SUN, '12:00'), null)).toBe(SUN);
  });
  it('what is closed on Sunday night is next week’s', () => {
    const [moved, closed] = [slip(SUN, 'forgot', { hm: '12:00' }), slip(SUN, 'forgot', { hm: '23:15' })];
    expect(inWeek([moved, closed], SUN)).toEqual([moved]);
    expect(inWeek([moved, closed], '2027-01-03')).toEqual([closed]);
  });
  it('over New Year nothing is lost and nothing counts twice', () => {
    const all = Array.from({ length: 21 }, (_, i) => slip(addDays('2026-12-21', i), 'too_big'));
    const ends = ['2026-12-27', '2027-01-03', '2027-01-10', '2027-01-17'];
    expect(ends.map((e) => countOf(all, 'too_big', e))).toEqual([6, 7, 7, 1]);
  });
  it('one that was written down days later counts for its own day', () => {
    const s = slip('2026-12-22', 'forgot', { created_at: new Date(at('2026-12-28', '09:00')).toISOString() });
    expect(slipAt(s)).toBe(at('2026-12-23', '04:00'));
    expect(inWeek([s], SUN)).toHaveLength(1);
  });
  it('an undone move is no slip; a deleted task still is', () => {
    const s = [slip('2026-12-22', 'forgot', { deleted_at: 'x' }), slip('2026-12-22', 'forgot')];
    expect(countOf(s, 'forgot', SUN)).toBe(1);
  });
});

describe('stones', () => {
  it('counts each reason once for each time, the biggest first', () => {
    const s = many('2026-12-22', { too_big: 5, came_up: 3, forgot: 2, no_mood: 1 }, 4);
    expect(stonesOf(s).map((x) => [x.words, x.n])).toEqual([['It was too big', 5], ['Something came up', 3], ['I forgot about it', 2], ['I didn’t feel like it', 1]]);
    expect(equalTop(stonesOf(s))).toBe(1);
  });
  it('one reason only, all six alike, none at all, and sixty', () => {
    expect(stonesOf(many('2026-12-22', { longer: 3 }))).toHaveLength(1);
    const six = stonesOf(many('2026-12-22', Object.fromEntries(SLIP_REASONS.map((r) => [r.code, 2]))));
    expect(six.map((x) => x.code)).toEqual(SLIP_REASONS.map((r) => r.code));
    expect(equalTop(six)).toBe(6);
    expect(stonesOf(many('2026-12-22', {}, 8))).toEqual([]);
    expect(equalTop([])).toBe(0);
    expect(stonesOf(many('2026-12-22', { too_big: 40, forgot: 20 })).map((x) => x.n)).toEqual([40, 20]);
  });
  it('shows a task once, with how often it has moved in all', () => {
    const a = slip('2026-12-22', 'too_big', { task_id: 'a', title: 'Pitch deck', nth: 2 });
    const b = slip('2026-12-24', 'too_big', { task_id: 'a', title: 'Pitch deck, final', nth: 3 });
    const c = slip('2026-12-23', 'too_big', { task_id: 'c', title: 'Tax papers', nth: 1 });
    expect(behind([c, a, b]).map((x) => [x.title, movedWords(x.moved), x.n])).toEqual([['Pitch deck, final', 'moved 3 times', 2], ['Tax papers', 'moved once', 1]]);
    expect(movedWords(2)).toBe('moved twice');
  });
});

describe('what they have in common', () => {
  const of = (...x: Partial<SlipLike>[]) => behind(x.map((o) => slip('2026-12-22', 'too_big', { list: 'personal', ...o })));
  it('says what is true for at least half, the most common first', () => {
    expect(inCommon(of({ list: 'work', est_min: 120 }, { list: 'work', est_min: 180 }, { list: 'work' }, { plan_time: '18:00' }))).toEqual(['work', 'over_two', 'no_step']);
    expect(inCommon(of({ plan_time: '17:00', had_steps: false }, { plan_time: '16:59', had_steps: false }))).toEqual(['no_step', 'evening', 'over_two']);
  });
  it('fills up from the list, in its order', () => {
    expect(inCommon(of({}, {}))).toEqual(['no_step', 'over_two', 'waiting']);
    expect(inCommon([])).toEqual(['no_step', 'over_two', 'waiting']);
    expect(inCommon(of({ est_min: null, plan_time: '01:00' }))).toEqual(['evening', 'no_step', 'over_two']);
  });
});

const tried = (over: Partial<TryRow> = {}): TryRow => ({ id: 'x', idea: 'cut', reason: 'too_big', own_words: null, started_on: '2026-12-20', ends_on: SUN, verdict: null, before: 5, after: null, ...over });

describe('when the talk comes', () => {
  const week = many('2026-12-22', { too_big: 2 }, 1);
  const i = (over: Partial<TalkInput> = {}): TalkInput => ({ day: SUN, talk: 0, slips: week, tries: [], both: [], over: false, ...over });
  it('on Sunday at 18:30, from three on', () => {
    expect(talkOf(i())).toEqual({ at: at(SUN, '18:30'), n: 3, judge: null });
    expect(talkOf(i({ slips: week.slice(1) }))).toBeNull();
    expect(talkOf(i({ day: '2026-12-28' }))).toBeNull();
  });
  it('on the day he chose, or never', () => {
    expect(talkOf(i({ talk: 1, day: '2026-12-28' }))?.at).toBe(at('2026-12-28', '18:30'));
    expect(talkOf(i({ talk: 1 }))).toBeNull();
    expect(talkOf(i({ talk: null }))).toBeNull();
  });
  it('“Not today” is the end of it', () => expect(talkOf(i({ over: true }))).toBeNull());
  it('an hour after something for both, or not at all', () => {
    const both = (a: string, b: string) => talkOf(i({ both: [{ from: at(SUN, a), to: at(SUN, b) }] }))?.at ?? null;
    expect(both('17:00', '19:00')).toBe(at(SUN, '20:00'));
    expect(both('12:00', '15:00')).toBe(at(SUN, '18:30'));
    expect(both('12:00', '18:00')).toBe(at(SUN, '18:30'));
    expect(both('20:00', '22:00')).toBe(at(SUN, '18:30'));
    expect(both('18:00', '20:30')).toBe(at(SUN, '21:30'));
    expect(both('18:00', '20:31')).toBeNull();
    // Dinner, and a film an hour later.
    expect(talkOf(i({ both: [{ from: at(SUN, '17:00'), to: at(SUN, '18:45') }, { from: at(SUN, '19:00'), to: at(SUN, '20:00') }] }))?.at).toBe(at(SUN, '21:00'));
  });
  it('comes back to an idea a week later, also when less slipped', () => {
    expect(talkOf(i({ slips: [], tries: [tried()] }))).toMatchObject({ n: 0, judge: { id: 'x' } });
    expect(talkOf(i({ slips: [], tries: [tried({ ends_on: '2027-01-03' })] }))).toBeNull();
    expect(talkOf(i({ slips: [], tries: [tried({ verdict: 'keep' })] }))).toBeNull();
  });
});

describe('the last twelve weeks', () => {
  const now = at('2027-01-05', '15:40');
  const weeks = (counts: number[], without = 0) => counts.flatMap((k, i) => many(addDays('2027-01-06', (i - counts.length + 1) * 7 - 2), { too_big: k }, without));
  it('ends with the week that is going on, over New Year', () => {
    const bars = weekBars(weeks([4, 3, 2, 1]), now, 0);
    expect(bars).toHaveLength(12);
    expect(bars.at(-1)!.end).toBe('2027-01-10');
    expect(bars.at(-3)!.end).toBe('2026-12-27');
    expect(bars.map((b) => b.n)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 4, 3, 2, 1]);
  });
  it('counts those without a reason apart', () => {
    const b = weekBars(many('2027-01-04', { forgot: 2, longer: 1 }, 5), now, 0).at(-1)!;
    expect([b.n, b.without, b.by]).toEqual([3, 5, { forgot: 2, longer: 1 }]);
  });
  const trend = (counts: number[], more: SlipLike[] = []) => trendOf(weekBars([...weeks(counts), ...more], now, 0));
  it('says fewer only when it is at least a quarter less', () => {
    expect(trend([8, 8, 8, 8, 6, 6, 6, 6, 0])).toBe('fewer');
    expect(trend([8, 8, 8, 8, 7, 6, 6, 6, 0])).toBe('same');
    expect(trend([4, 4, 4, 4, 4, 4, 4, 4, 9])).toBe('same');
    expect(trend([4, 4, 4, 4, 5, 5, 5, 5, 0])).toBe('more');
    expect(trend([8, 9, 10, 7, 5, 4, 5, 4, 4, 3, 3, 2])).toBe('fewer');
  });
  it('tapping less is not slipping less', () => {
    const untold = [-9, -16, -23, -30].flatMap((d) => many(addDays('2027-01-06', d), {}, 4));
    expect(trend([8, 8, 8, 8, 4, 4, 4, 4, 0], untold)).toBe('same');
  });
  it('waits for three whole weeks, and for eight before it compares', () => {
    expect(trend([])).toBe('soon');
    expect(trend([5, 5, 5])).toBe('soon');
    expect(trend([5, 5, 5, 1])).toBe('first');
    expect(trend([5, 5, 5, 5, 1, 1])).toBe('same');
    expect(trend([9, 2, 2, 2, 2, 1])).toBe('fewer');
  });
  it('draws a line where something was changed and stayed', () => {
    const bars = weekBars([], now, 0);
    const line = (over: Partial<TryRow>) => changeLines(bars, [tried(over)]).map((l) => l.at);
    // Started at the talk that ended the tenth week: the line is before the eleventh.
    expect(bars[9].end).toBe('2026-12-27');
    expect(line({ started_on: '2026-12-27', verdict: 'keep' })).toEqual([10]);
    expect(line({ started_on: '2026-12-27' })).toEqual([10]);
    expect(line({ started_on: '2026-12-27', verdict: 'stop' })).toEqual([]);
    expect(line({ started_on: '2026-12-29', verdict: 'keep' })).toEqual([10]);
    expect(line({ started_on: '2026-06-01', verdict: 'keep' })).toEqual([]);
  });
});

describe('words', () => {
  it('says what came of it', () => {
    const lines = [{ id: 'x' }];
    expect(tryWords(tried({ verdict: 'keep' }), lines, '2027-01-05')).toBe('Helped. On since the dashed line');
    expect(tryWords(tried({ verdict: 'keep' }), [...lines, { id: 'y' }], '2027-01-05')).toBe('Helped. On since 20 December');
    expect(tryWords(tried({ verdict: 'stop' }), [], '2027-01-05')).toBe('Didn’t help. Stopped after a week');
    expect(tryWords(tried({ verdict: 'else', ends_on: '2027-01-03' }), [], '2027-01-05')).toBe('Helped a bit. Stopped after two weeks');
    expect(tryWords(tried(), lines, '2026-12-22')).toBe('Until Sunday');
  });
  it('reads what he said, whatever is in there', () => {
    expect(readSaid('{"reason":"too_big","common":"no_step"}')).toEqual({ reason: 'too_big', common: 'no_step' });
    for (const x of [null, '', 'x', '1', 'null']) expect(readSaid(x)).toEqual({});
  });
  it('as text: no titles unless he wants them', () => {
    const slips = [...many('2027-01-04', { too_big: 2, forgot: 1 }, 1), slip('2027-01-04', 'too_big', { title: 'Pitch deck', nth: 3 })];
    const i = { bars: weekBars(slips, at('2027-01-05', '15:40'), 0), tries: [tried({ verdict: 'keep', after: 2 }), tried({ idea: 'own', own_words: 'Phone away', verdict: 'stop', after: 5 })], said: [{ common: 'no_step' }, { common: 'no_step' }, { common: 'Too many people' }], today: '2027-01-05' };
    const text = asText({ ...i, titles: false });
    expect(text).toContain('4 things slipped, and 1 without a reason.');
    expect(text).toContain('It was too big: 3');
    expect(text).toContain('No first step (2 times)');
    expect(text).toContain('Too many people');
    expect(text).toContain('Cut anything over an hour, for “It was too big”. Helped. On since 20 December. It slipped 5 times in the week before, twice after.');
    expect(text).toContain('Phone away, for');
    expect(text).not.toContain('Pitch deck');
    expect(asText({ ...i, titles: true })).toContain('Pitch deck, moved 3 times');
  });
  it('never says failed, overdue, late, should have, or give up', () => {
    const all = [...Object.values(TREND_WORDS), ...SLIP_REASONS.map((r) => r.words)].join(' ');
    expect(all).not.toMatch(/fail|overdue|\blate\b|should have|give up|!/i);
  });
});

describe('when they have something on together', () => {
  const plan = (o: object) => ({ id: 'p', title: 'Dinner', kind: 'dinner', start_date: SUN, end_date: null, time: '20:00', end_time: null, going_by: null, leave_at: null, travel_min: null, with_name: 'Ar', deleted_at: null, ...o }) as unknown as Parameters<typeof forTwo>[1][number];
  const special = (o: object) => ({ kind: 'date_day', date: SUN, time: null, ...o }) as Parameters<typeof forTwo>[2][number];
  it('a plan has its hours, one without a time is the evening, a date day the whole day', () => {
    const [dinner] = forTwo(SUN, [plan({})], [], 'Ar');
    expect(dinner.from).toBe(at(SUN, '20:00'));
    expect(dinner.to).toBeGreaterThan(dinner.from);
    expect(forTwo(SUN, [plan({ time: null })], [], 'Ar')[0].from).toBe(at(SUN, '18:00'));
    expect(forTwo(SUN, [], [special({})], 'Ar')).toEqual([{ from: at(SUN, '00:00'), to: at(SUN, '00:00') + 24 * 3600_000 }]);
    expect(forTwo(SUN, [], [special({ kind: 'movie_night', time: '21:00' })], 'Ar')).toEqual([{ from: at(SUN, '21:00'), to: at(SUN, '21:00') + 3 * 3600_000 }]);
  });
  it('friends, his own plans, other days and birthdays don’t count', () => {
    expect(forTwo(SUN, [plan({ with_name: 'Kabir' }), plan({ with_name: null, who: 'me' }), plan({ start_date: '2026-12-28' }), plan({ deleted_at: 'x' })], [special({ kind: 'birthday' }), special({ date: '2026-12-26' })], 'Ar')).toEqual([]);
  });
});

describe('the day of the talk', () => {
  it('is the next one of its weekday, today included', () => {
    expect(nextTalkDay(SUN, 0)).toBe(SUN);
    expect(nextTalkDay('2026-12-28', 0)).toBe('2027-01-03');
    expect(nextTalkDay('2026-12-31', 5)).toBe('2027-01-01');
    expect(nextTalkDay(SUN, null)).toBeNull();
  });
});

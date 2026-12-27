import { describe, expect, it } from 'vitest';
import { SLIP_REASONS } from './slips';
import { endOf, helpsOf, ideaOf, IDEAS, isOn, NO_HELPS, offer, running, saidOf, titleOf, toJudge, weeksOn, type IdeaCode, type TryRow, type Verdict } from './tries';

let n = 0;
const t = (idea: IdeaCode, verdict: Verdict | null = null, over: Partial<TryRow> = {}): TryRow => ({ id: `t${++n}`, idea, reason: 'too_big', own_words: null, started_on: '2026-12-20', ends_on: '2026-12-27', verdict, before: 5, after: null, ...over });
const codes = (l: readonly { code: string }[]) => l.map((i) => i.code);

describe('the list', () => {
  it('has three ideas of its own for each reason, in the order of the document', () => {
    for (const r of SLIP_REASONS) expect(codes(IDEAS.filter((i) => i.fits[0] === r.code))).toHaveLength(3);
    expect(codes(offer('too_big', []))).toEqual(['cut', 'big_early', 'two_big']);
    expect(codes(offer('no_start', []))).toEqual(['first_step', 'two_min', 'ask_who']);
    expect(codes(offer('came_up', []))).toEqual(['more_room', 'own_hour', 'after_event']);
    expect(codes(offer('longer', []))).toEqual(['third', 'one_only', 'good_enough']);
    expect(codes(offer('forgot', []))).toEqual(['three_out', 'ask_twice', 'give_time']);
    expect(codes(offer('no_mood', []))).toEqual(['ten_first', 'dull_first', 'treat']);
  });
  it('never says failed, overdue, late, should have, or give up', () => {
    for (const i of IDEAS) expect(`${i.title} ${i.does} ${i.said}`).not.toMatch(/fail|overdue|\blate\b|should have|give up|!/i);
  });
});

describe('what is offered', () => {
  it('leaves out what is on, and puts what did not help at the end', () => {
    expect(codes(offer('too_big', [t('cut', 'keep')]))).toEqual(['big_early', 'two_big', 'first_step']);
    expect(codes(offer('too_big', [t('cut', 'stop')]))).toEqual(['big_early', 'two_big', 'first_step']);
    expect(codes(offer('too_big', [t('cut', 'else')]))).not.toContain('cut');
  });
  it('offers again what helped before', () => expect(codes(offer('too_big', [t('cut', 'ended')]))).toEqual(['cut', 'big_early', 'two_big']));
  it('always has three, whatever he has tried', () => {
    const all = IDEAS.map((i) => t(i.code, 'stop'));
    for (const r of SLIP_REASONS) {
      expect(offer(r.code, all)).toHaveLength(3);
      expect(offer(r.code, all).every((i) => i.fits.includes(r.code))).toBe(true);
    }
    // Everything is on but two: only those are left.
    expect(offer('forgot', IDEAS.slice(2).map((i) => t(i.code, 'keep')))).toHaveLength(2);
  });
  it('forgets one that was deleted', () => expect(codes(offer('too_big', [t('cut', 'keep', { deleted_at: 'x' })]))[0]).toBe('cut'));
});

describe('what is on', () => {
  it('nothing without a try, and nothing after it was stopped', () => {
    expect(helpsOf([])).toEqual(NO_HELPS);
    for (const i of IDEAS)
      for (const v of ['stop', 'else', 'ended'] as const) expect(helpsOf([t(i.code, v, { own_words: '16:00' })])).toEqual(NO_HELPS);
    expect(helpsOf([t('cut', null, { deleted_at: 'x' })])).toEqual(NO_HELPS);
  });
  it('every idea changes something while it is on', () => {
    for (const i of IDEAS) {
      expect(helpsOf([t(i.code, null, { own_words: '16:00' })]), i.code).not.toEqual(NO_HELPS);
      expect(helpsOf([t(i.code, 'keep', { own_words: '16:00' })]), i.code).not.toEqual(NO_HELPS);
    }
    expect(helpsOf([t('own', null, { own_words: ' Phone in the other room ' })]).own).toEqual(['Phone in the other room']);
  });
  it('says what', () => {
    const h = helpsOf([t('cut'), t('two_big', 'keep'), t('more_room', 'keep'), t('third', 'keep'), t('ask_twice', 'keep'), t('own_hour', 'keep', { own_words: '16:00' })]);
    expect(h).toMatchObject({ cutOver: 60, maxBig: 2, planPart: 55, more: 1.33, asks: 2, hour: '16:00', oneOnly: false, start: null });
  });
  it('the newer one wins when both say something about the same thing', () => {
    expect(helpsOf([t('ten_first', null, { started_on: '2026-12-27' }), t('two_min', 'keep')]).start).toBe(10);
    expect(helpsOf([t('big_early', 'keep'), t('dull_first', null, { started_on: '2026-12-27' })]).first).toBe('moved');
  });
  it('one runs at a time; it is asked about when its week is over', () => {
    const one = t('cut');
    expect(running([t('two_big', 'keep'), one])).toBe(one);
    expect(toJudge([one], '2026-12-26')).toBeNull();
    expect(toJudge([one], '2026-12-27')).toBe(one);
    // He said "Not today" on that Sunday: the next one.
    expect(toJudge([one], '2027-01-03')).toBe(one);
    expect(toJudge([t('cut', 'keep')], '2027-01-03')).toBeNull();
    expect(isOn(t('cut', 'stop'))).toBe(false);
  });
});

describe('words', () => {
  it('names it', () => {
    expect(titleOf(t('cut'))).toBe('Cut anything over an hour');
    expect(saidOf(t('cut'))).toBe('cutting things up');
    expect(titleOf(t('own', null, { own_words: 'Phone away.' }))).toBe('Phone away.');
    expect(saidOf(t('own', null, { own_words: 'Phone away.' }))).toBe('“Phone away”');
    expect(ideaOf('nonsense')).toBeNull();
    expect(titleOf({ idea: 'nonsense', own_words: null })).toBe('Something you tried');
  });
  it('counts its weeks, also over New Year', () => {
    expect(endOf('2026-12-27')).toBe('2027-01-03');
    expect(weeksOn({ started_on: '2026-12-20', ends_on: '2027-01-17' })).toBe(4);
    expect(weeksOn({ started_on: '2026-12-20', ends_on: '2026-12-22' })).toBe(1);
  });
});

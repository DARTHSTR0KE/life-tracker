import { describe, expect, it } from 'vitest';
import { drop } from './dayPlan';
import { toFit, blocksOf, changesOf, doneAround, endsOf, heights, lanes, pastWords, planDay, shareOut, youWanted, type PlannerInput, type PlannerTask } from './planner';

const H = 60;
const DAY = '2026-12-28';
const t = (id: string, more: Partial<PlannerTask & { len: number }> = {}): PlannerTask & { len?: number } => ({ id, title: id, quadrant: 3, plan_day: DAY, plan_time: null, ...more });
const day = (more: Partial<PlannerInput> = {}) =>
  planDay({
    day: DAY, now: 11 * H + 20, sleep: 26 * H, wake: 9 * H, stop: '20:00', today: [], late: [], week: [], someday: [], events: [], allDay: [], done: [], lunch: { at: '14:00', min: 45 }, runs: null, waits: null,
    lenOf: (x) => (x as { len?: number }).len ?? null, countOf: () => 40, smallOf: () => '', ...more,
  });

describe('what stands in the day and what waits', () => {
  it('a task with a time is in the day, one without waits, one whose time has passed waits again', () => {
    const p = day({ today: [t('bank', { plan_time: '15:00', len: 15 }), t('plants', { len: 5 }), t('emails', { plan_time: '10:30', len: 20 }), t('reel', { plan_time: '11:00', len: 60 })] });
    expect(p.tasks.map((x) => [x.id, x.at, x.was])).toEqual([['lunch', 14 * H, undefined], ['bank', 15 * H, undefined], ['plants', null, undefined], ['emails', null, 10 * H + 30], ['reel', 11 * H, undefined]]);
  });
  it('without a length it is half an hour, and counts as his past says', () => {
    expect(day({ today: [t('x')] }).tasks[1]).toMatchObject({ len: 30, guess: true, count: 40 });
    expect(day({ today: [t('x')], lunch: null }).tasks.length).toBe(1);
  });
  it('the time to get somewhere: hatched before it, nothing lands there and nothing pushes it', () => {
    const p = day({ events: [{ id: 'gym', title: 'Gym', from: 18 * H, len: 60, way: 30 }], today: [t('x', { len: 60 })] });
    expect(p.fixed).toEqual([
      { id: 'way:gym', title: '30 min to get there', from: 17 * H + 30, len: 30, look: 'way' },
      { id: 'gym', title: 'Gym', from: 18 * H, len: 60, look: 'event' },
    ]);
    const put = drop(blocksOf(p), { id: 'x', len: 60 }, 17 * H, p.now, p.to)!;
    expect(put.blocks.find((b) => b.id === 'way:gym')).toMatchObject({ from: 17 * H + 30, fixed: true });
    const at = put.blocks.find((b) => b.id === 'x')!.from;
    expect(at + 60 <= 17 * H + 30 || at >= 19 * H).toBe(true);
    // Gone once it has begun.
    expect(day({ now: 18 * H + 10, events: [{ id: 'gym', title: 'Gym', from: 18 * H, len: 60, way: 30 }] }).fixed.map((f) => f.id)).not.toContain('way:gym');
  });
  it('after midnight tonight counts on', () => {
    const p = day({ late: [t('call home', { plan_day: '2026-12-29', plan_time: '00:30', len: 20 })] });
    expect(p.tasks[1].at).toBe(24 * H + 30);
    expect(p.to).toBe(26 * H);
  });
  it('up after midnight: the rest of tonight, his sleep, and the new day', () => {
    const p = day({ now: 40, sleep: 2 * H, today: [t('bank', { plan_time: '15:00', len: 15 })] });
    expect(p.to).toBe(26 * H);
    expect(p.fixed).toEqual([{ id: 'sleep', title: 'You sleep', from: 2 * H, len: 7 * H, look: 'sleep' }]);
    expect(p.begin).toBe(40);
  });
  it('awake before his hours: room is looked for from when he wakes', () => {
    expect(day({ now: 7 * H, sleep: 2 * H }).begin).toBe(9 * H);
    expect(day({ now: 7 * H, sleep: 2 * H }).to).toBe(26 * H);
    expect(day({ now: 10 * H }).begin).toBe(10 * H);
  });
  it('what runs and what waits are not on the list; past its end the clock goes on', () => {
    const p = day({ today: [t('reel'), t('report'), t('plants')], runs: { id: 'reel', title: 'reel', from: 10 * H, to: 11 * H }, waits: { taskId: 'report', leftMin: 25 } });
    expect(p.tasks.map((x) => x.id)).toEqual(['lunch', 'plants']);
    expect(p.fixed).toEqual([{ id: 'reel', title: 'reel', from: 10 * H, len: 80, look: 'now', task: true }]);
  });
  it('a meeting that is over or ticked is with what is done, and says when it has no tick yet', () => {
    const p = day({ done: [{ id: 'w', title: 'Walk', from: 9 * H, len: 30 }], events: [{ id: 'a', title: 'Call', from: 10 * H, len: 30, tick: 'open' }, { id: 'b', title: 'Review', from: 16 * H, len: 60, tick: 'open' }, { id: 'c', title: 'Sync', from: 18 * H, len: 30, tick: 'met' }] });
    expect(p.fixed.map((f) => [f.id, f.look])).toEqual([['w', 'done'], ['a', 'done'], ['b', 'event'], ['c', 'done']]);
    expect(pastWords(p.fixed)).toBe('2 done, 1 meeting to tick');
    expect(pastWords(p.fixed.slice(0, 1))).toBe('1 done before');
    expect(pastWords([])).toBeNull();
    expect(blocksOf(p).map((b) => b.id)).toEqual(['b', 'lunch']);
  });
  it('lunch he took off today waits on the list, and starred ones are fitted in first', () => {
    const p = day({ lunch: null, lunchOff: 45, today: [t('a'), t('b', { quadrant: 1 }), t('c', { plan_time: '15:00' })] });
    expect(p.tasks[0]).toMatchObject({ id: 'lunch', at: null, len: 45 });
    expect(toFit(p.tasks).map((x) => x.id)).toEqual(['b', 'a']);
  });
  it('starred, due today and waited for are never offered for tomorrow', () => {
    const keep = (more: Partial<PlannerTask>) => day({ today: [t('x', more)], lunch: null }).tasks[0].keep;
    expect([keep({ quadrant: 1 }), keep({ due_date: DAY }), keep({ due_date: '2026-12-30' }), keep({ wait: 'stuck' }), keep({})]).toEqual([true, true, undefined, true, undefined]);
  });
});

describe('when he is done', () => {
  const meetings = [{ id: 'm', title: 'Review', from: 16 * H, len: 60, tick: 'open' as const }, { id: 'n', title: 'Check-in', from: 18 * H, len: 30, tick: 'open' as const }];
  it('counts what runs, meetings, lunch, and tasks with and without a time', () => {
    const p = day({ runs: { id: 'reel', title: 'reel', from: 11 * H, to: 12 * H }, events: meetings, today: [t('reel'), t('bank', { plan_time: '15:00', len: 15 }), t('teaser', { len: 120 }), t('proposal', { len: 90 })] });
    // 12 to 2 the teaser; lunch; the bank; 45 minutes are free till 4; from 6:30 the proposal.
    expect(endsOf(p).at).toBe(20 * H);
    expect(doneAround(endsOf(p).at)).toBe('Done around 8:00 pm');
    expect(youWanted(endsOf(p).at, p.stop)).toBe('You wanted 8:00 pm. It fits');
    expect(endsOf(p, { more: 60 }).at).toBe(20 * H); // it fits from 5 to 6
    expect(endsOf(p, { more: 75 }).at).toBe(21 * H + 15);
  });
  it('a task past midnight is the end of the day', () => {
    const p = day({ late: [t('home', { plan_day: '2026-12-29', plan_time: '00:30', len: 20 })] });
    expect(doneAround(endsOf(p).at)).toBe('Done around 12:50 am');
  });
  it('the one that waits counts with what it has left, and is never offered', () => {
    const p = day({ now: 19 * H, lunch: null, today: [t('x', { len: 60 })], waits: { taskId: 'w', leftMin: 25 } });
    expect(endsOf(p)).toEqual({ at: 20 * H + 25, wait: ['x'] });
    expect(endsOf(p, { without: ['x'] }).at).toBe(19 * H + 25);
  });
  it('nothing left', () => {
    expect(doneAround(endsOf(day()).at)).toBe('Nothing left today');
  });
  it('done by after midnight', () => {
    expect(day({ stop: '01:00' }).stop).toBe(25 * H);
  });
});

describe('drawing', () => {
  it('two at the same time stand next to each other, the next one has all the width again', () => {
    const l = lanes([{ id: 'a', from: 60, len: 60 }, { id: 'b', from: 90, len: 60 }, { id: 'c', from: 120, len: 20 }, { id: 'd', from: 150, len: 30 }]);
    expect([...l]).toEqual([['a', { lane: 0, of: 2 }], ['b', { lane: 1, of: 2 }], ['c', { lane: 0, of: 2 }], ['d', { lane: 0, of: 1 }]]);
  });
  it('a short one can be read, and the next one moves down a little', () => {
    const one = { lane: 0, of: 1 };
    const h = heights([{ id: 'a', top: 0, bottom: 6, lane: one }, { id: 'b', top: 6, bottom: 60, lane: one }, { id: 'c', top: 80, bottom: 120, lane: one }], 20);
    expect([...h]).toEqual([['a', { top: 0, height: 20 }], ['b', { top: 22, height: 38 }], ['c', { top: 80, height: 40 }]]);
  });
});

describe('what a change means', () => {
  const p = day({ today: [t('bank', { plan_time: '15:00', len: 15 }), t('plants', { len: 5 })], week: [t('present', { plan_day: null, len: 20 })] });
  const change = (id: string, patch: object) => changesOf(p.tasks, p.tasks.map((x) => (x.id === id ? { ...x, ...patch } : x)), DAY);
  it('only what changed is written', () => {
    expect(change('bank', {})).toEqual({ tasks: [] });
    expect(change('plants', { at: 16 * H })).toEqual({ tasks: [{ id: 'plants', plan_day: DAY, plan_time: '16:00' }] });
    expect(change('plants', { at: 24 * H + 15 })).toEqual({ tasks: [{ id: 'plants', plan_day: '2026-12-29', plan_time: '00:15' }] });
    expect(change('bank', { at: null })).toEqual({ tasks: [{ id: 'bank', plan_day: DAY, plan_time: null }] });
    expect(change('present', { len: 30, title: 'The present' })).toEqual({ tasks: [{ id: 'present', title: 'The present', estimate_min: 30 }] });
  });
  it('lunch is changed for this day only', () => {
    expect(change('lunch', { at: 13 * H, len: 60 })).toEqual({ tasks: [], lunch: { at: '13:00', min: 60 } });
    expect(change('lunch', { at: null })).toEqual({ tasks: [], lunch: null });
  });
  it('a new length is shared out among its steps', () => {
    expect(shareOut([10, 20, 30], 90)).toEqual([15, 30, 45]);
    expect(shareOut([10, 10, 10], 20)).toEqual([8, 6, 6]);
    expect(shareOut([5, 5], 1)).toEqual([1, 1]);
    expect(shareOut([], 30)).toEqual([]);
  });
});

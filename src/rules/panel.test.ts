import { describe, expect, it } from 'vitest';
import {
  breakStatus,
  continuousFocusMin,
  focusRunStart,
  formatDuration,
  inClockWindow,
  isQuietHours,
  nudgeAllowed,
  panelPlan,
  parseHM,
  pillReturnAt,
  workDay,
} from './panel';
import type { StepLike } from './steps';
import type { TaskLike } from './tasks';

/** A moment in India time on 18 Dec 2026. */
const ist = (hm: string) => new Date(`2026-12-18T${hm}:00+05:30`);
const WORK = { start: '10:00', end: '19:00' };
const QUIET = { start: '22:30', end: '07:30' };

describe('clock helpers', () => {
  it('parses HH:MM and rejects junk', () => {
    expect(parseHM('22:30')).toBe(1350);
    expect(parseHM('7:05')).toBe(425);
    expect(parseHM('24:00')).toBeNaN();
    expect(parseHM('soon')).toBeNaN();
  });

  it('handles windows that cross midnight', () => {
    expect(inClockWindow(23 * 60, 1350, 450)).toBe(true);
    expect(inClockWindow(3 * 60, 1350, 450)).toBe(true);
    expect(inClockWindow(450, 1350, 450)).toBe(false);
    expect(inClockWindow(12 * 60, 1350, 450)).toBe(false);
    expect(inClockWindow(600, 600, 600)).toBe(false);
  });

  it('quiet hours default 22:30–07:30 in India time', () => {
    expect(isQuietHours(ist('22:30'), QUIET)).toBe(true);
    expect(isQuietHours(ist('02:00'), QUIET)).toBe(true);
    expect(isQuietHours(ist('07:30'), QUIET)).toBe(false);
    expect(isQuietHours(ist('15:00'), QUIET)).toBe(false);
  });

  it('formats durations for the work-day bar', () => {
    expect(formatDuration(200)).toBe('3 h 20 m');
    expect(formatDuration(45)).toBe('45 m');
    expect(formatDuration(120)).toBe('2 h');
    expect(formatDuration(-3)).toBe('0 m');
  });
});

describe('work day', () => {
  it('counts down during work hours', () => {
    expect(workDay(ist('15:40'), WORK)).toEqual({ phase: 'during', minutesLeft: 200, fraction: 340 / 540 });
  });
  it('is neutral before and after', () => {
    expect(workDay(ist('08:00'), WORK).phase).toBe('before');
    expect(workDay(ist('19:00'), WORK)).toEqual({ phase: 'after', minutesLeft: 0, fraction: 1 });
  });
  it('supports a night shift that crosses midnight', () => {
    const night = { start: '22:00', end: '06:00' };
    expect(workDay(ist('23:00'), night)).toMatchObject({ phase: 'during', minutesLeft: 420 });
    expect(workDay(ist('12:00'), night).phase).toBe('before');
  });
});

describe('break reminder', () => {
  const at = (hm: string) => ist(hm).toISOString();
  it('is 0 with no running session', () => {
    expect(continuousFocusMin([{ started_at: at('10:00'), planned_min: 25, actual_min: 25 }], ist('10:40'))).toBe(0);
  });
  it('joins sessions with short gaps into one run', () => {
    const sessions = [
      { started_at: at('09:00'), planned_min: 25, actual_min: 20 }, // ended 09:20, long gap: not joined
      { started_at: at('10:00'), planned_min: 25, actual_min: 25 }, // ended 10:25
      { started_at: at('10:28'), planned_min: 25, actual_min: null }, // running, 3 min gap
    ];
    expect(continuousFocusMin(sessions, ist('10:50'))).toBe(50);
  });
  it('a gap over 5 minutes starts a new run', () => {
    const sessions = [
      { started_at: at('10:00'), planned_min: 25, actual_min: 25 },
      { started_at: at('10:40'), planned_min: 25, actual_min: null },
    ];
    expect(continuousFocusMin(sessions, ist('10:50'))).toBe(10);
  });
  it('is due after the break minutes (default 50)', () => {
    expect(breakStatus(32, 50)).toEqual({ due: false, inMin: 18 });
    expect(breakStatus(50, 50)).toEqual({ due: true, inMin: 0 });
    expect(breakStatus(80, 0)).toEqual({ due: false, inMin: 0 });
  });
});

describe('nudges', () => {
  const base = { now: ist('11:00'), style: 'gentle' as const, sentToday: [] as string[], quiet: QUIET };
  it('allows the first nudge of the day', () => {
    expect(nudgeAllowed(base)).toBe(true);
  });
  it('never in quiet hours', () => {
    expect(nudgeAllowed({ ...base, now: ist('23:00') })).toBe(false);
  });
  it('waits 90 minutes between nudges', () => {
    expect(nudgeAllowed({ ...base, sentToday: [ist('10:00').toISOString()] })).toBe(false);
    expect(nudgeAllowed({ ...base, sentToday: [ist('09:30').toISOString()] })).toBe(true);
  });
  it('caps per day by style: gentle 3, normal 6, persistent 10', () => {
    const sent = (n: number) => Array<string>(n).fill(ist('01:00').toISOString());
    expect(nudgeAllowed({ ...base, sentToday: sent(2) })).toBe(true);
    expect(nudgeAllowed({ ...base, sentToday: sent(3) })).toBe(false);
    expect(nudgeAllowed({ ...base, style: 'normal', sentToday: sent(5) })).toBe(true);
    expect(nudgeAllowed({ ...base, style: 'normal', sentToday: sent(6) })).toBe(false);
    expect(nudgeAllowed({ ...base, style: 'persistent', sentToday: sent(9) })).toBe(true);
    expect(nudgeAllowed({ ...base, style: 'persistent', sentToday: sent(10) })).toBe(false);
  });
  it('pause from the tray holds nudges', () => {
    expect(nudgeAllowed({ ...base, pausedUntil: ist('11:30').getTime() })).toBe(false);
    expect(nudgeAllowed({ ...base, pausedUntil: ist('10:30').getTime() })).toBe(true);
  });
  it('× hides the panel for 30 minutes', () => {
    expect(pillReturnAt(0)).toBe(30 * 60_000);
  });
});

describe('panel plan', () => {
  type T = TaskLike & { title: string };
  let n = 0;
  const task = (p: Partial<T>): T => ({
    id: `t${++n}`,
    title: `Task ${n}`,
    list: 'work',
    quadrant: 2,
    status: 'open',
    due_date: null,
    completed_at: null,
    sort_order: n,
    ...p,
  });
  const none = { walk: false, pushups: false, plank: false, read: false };
  const all = { walk: true, pushups: true, plank: true, read: true };

  const proposal = task({ title: 'Send proposal draft', quadrant: 1 });
  const invoice = task({ title: 'Call back about invoice', quadrant: 3 });
  const site = task({ title: 'Review site copy', quadrant: 2 });
  const parked = task({ title: 'Parked', quadrant: 1, status: 'parked' });
  const home = task({ title: 'Fix the tap', list: 'personal', quadrant: 1 });
  const tasks = [invoice, site, proposal, parked, home];
  const steps: StepLike[] = [
    { id: 's1', task_id: proposal.id, title: 'Open the doc', done: true, sort_order: 0 },
    { id: 's2', task_id: proposal.id, title: 'Write the intro', done: false, sort_order: 1 },
    { id: 's3', task_id: proposal.id, title: 'Send it', done: false, sort_order: 2 },
  ];

  it('during work hours: top work task with its first open step, then up next in box order', () => {
    const plan = panelPlan({ tasks, steps, habitsDone: none, now: ist('11:00'), workHours: WORK });
    expect(plan.list).toBe('work');
    expect(plan.now).toMatchObject({ kind: 'task', task: { id: proposal.id }, step: { id: 's2' }, stepIndex: 1, stepTotal: 3 });
    expect(plan.upNext.map((t) => t.title)).toEqual(['Review site copy', 'Call back about invoice']);
  });

  it('during work hours with no work tasks: the first open habit', () => {
    const plan = panelPlan({ tasks: [home], steps, habitsDone: none, now: ist('11:00'), workHours: WORK });
    expect(plan.now).toEqual({ kind: 'habit', habit: 'pushups' });
  });

  it('outside work hours: habits first, then personal tasks', () => {
    expect(panelPlan({ tasks, steps, habitsDone: { ...none, pushups: true }, now: ist('20:00'), workHours: WORK }).now).toEqual({
      kind: 'habit',
      habit: 'plank',
    });
    const plan = panelPlan({ tasks, steps, habitsDone: all, now: ist('20:00'), workHours: WORK });
    expect(plan.now).toMatchObject({ kind: 'task', task: { id: home.id }, step: null, stepIndex: -1, stepTotal: 0 });
    expect(plan.list).toBe('personal');
  });

  it('nothing to do: no NOW item', () => {
    expect(panelPlan({ tasks: [], steps: [], habitsDone: all, now: ist('11:00'), workHours: WORK }).now).toBeNull();
  });
});

describe('focus run start', () => {
  it('is stable while the run goes on, and null with nothing running', () => {
    const at = (hm: string) => ist(hm).toISOString();
    expect(focusRunStart([{ started_at: at('10:00'), planned_min: 25, actual_min: 25 }])).toBeNull();
    expect(
      focusRunStart([
        { started_at: at('10:00'), planned_min: 25, actual_min: 25 },
        { started_at: at('10:28'), planned_min: 25, actual_min: null },
      ]),
    ).toBe(ist('10:00').getTime());
  });
});

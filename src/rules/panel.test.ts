import { describe, expect, it } from 'vitest';
import {
  breakStatus,
  continuousFocusMin,
  focusRunStart,
  formatDuration,
  inClockWindow,
  isQuietHours,
  panelBox,
  windowSteps,
  pinnedTask,
  sameBox,
  switchChoices,
  todayNow,
  parseHM,
  workDay,
  type PanelShow,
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

describe('what he picked, and what else there is', () => {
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

  describe('his pick', () => {
    const pin = (id: string) => ({ taskId: id, at: '2026-12-19T10:00:00.000Z' });

    it('counts while it is open: not once it is done, parked, deleted or gone', () => {
      expect(pinnedTask(pin(site.id), tasks)).toBe(site);
      for (const x of [{ status: 'done' as const }, { status: 'parked' as const }, { deleted_at: '2026-12-19T11:00:00.000Z' }]) expect(pinnedTask(pin(site.id), tasks.map((t) => (t.id === site.id ? { ...t, ...x } : t)))).toBeNull();
      expect(pinnedTask(pin(site.id), tasks.filter((t) => t.id !== site.id))).toBeNull();
      expect(pinnedTask(null, tasks)).toBeNull();
    });

    it('a parked task can never be pinned into NOW', () => {
      expect(pinnedTask(pin(parked.id), tasks)).toBeNull();
    });

    it('Today: pinned task first (its step, or the task itself), else the usual next step', () => {
      expect(todayNow(tasks, steps, pin(site.id))).toMatchObject({ task: { id: site.id }, step: null, pinned: true });
      expect(todayNow(tasks, steps, pin(proposal.id))).toMatchObject({ step: { id: 's2' }, index: 1, total: 3, pinned: true });
      expect(todayNow(tasks, steps, null)).toMatchObject({ task: { id: proposal.id }, step: { id: 's2' }, pinned: false });
      expect(todayNow(tasks, steps, pin('missing'))).toMatchObject({ task: { id: proposal.id }, pinned: false });
    });

    it('Switch list: current list first in box order, with each first open step, capped', () => {
      const choices = switchChoices(tasks, steps, 'work');
      expect(choices.map((c) => c.task.id)).toEqual([proposal.id, site.id, invoice.id, home.id]);
      expect(choices[0].step?.id).toBe('s2');
      expect(choices[1].step).toBeNull();
      expect(switchChoices(tasks, steps, 'personal').map((c) => c.task.id)[0]).toBe(home.id);
      expect(switchChoices(tasks, steps, 'work', 2)).toHaveLength(2);
    });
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

describe('the window of the pop-up', () => {
  const shows: PanelShow[] = [{ kind: 'open' }, { kind: 'strip', talk: false }, { kind: 'strip', talk: true }, { kind: 'card', rows: 0 }, { kind: 'card', rows: 1 }, { kind: 'card', rows: 2 }, { kind: 'card', rows: 3 }];

  it('is as big as the pages draw it', () => {
    expect(panelBox({ kind: 'open' })).toEqual({ width: 390, height: 622, above: 0 });
    expect(panelBox({ kind: 'strip', talk: false })).toEqual({ width: 390, height: 92, above: 0 });
    expect(panelBox({ kind: 'card', rows: 1 })).toMatchObject({ width: 390, height: 172 });
  });
  it('the strip stays where it is when Ro says something', () => {
    const [quiet, talk] = [panelBox({ kind: 'strip', talk: false }), panelBox({ kind: 'strip', talk: true })];
    expect(talk.height - talk.above).toBe(quiet.height);
  });
  it('grows before the bigger view is drawn, and shrinks after the smaller one is', () => {
    expect(windowSteps(panelBox({ kind: 'strip', talk: false }), panelBox({ kind: 'open' }))).toEqual(['resize', 'draw']);
    expect(windowSteps(panelBox({ kind: 'open' }), panelBox({ kind: 'strip', talk: false }))).toEqual(['draw', 'resize']);
  });
  it('never more than one change of size, and none when it is as big already', () => {
    for (const a of shows)
      for (const b of shows) {
        const n = windowSteps(panelBox(a), panelBox(b)).filter((x) => x === 'resize').length;
        expect(n).toBe(sameBox(panelBox(a), panelBox(b)) ? 0 : 1);
      }
  });
  it('is inside what the Windows app allows', () => {
    for (const s of shows) {
      const { width, height } = panelBox(s);
      expect(width >= 200 && width <= 480 && height >= 56 && height <= 960).toBe(true);
    }
  });
});

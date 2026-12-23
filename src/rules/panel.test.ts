import { describe, expect, it } from 'vitest';
import {
  breakStatus,
  continuousFocusMin,
  focusRunStart,
  formatDuration,
  inClockWindow,
  isQuietHours,
  nudgeAllowed,
  PANEL_SIZE,
  panelNext,
  panelSteps,
  panelPlan,
  panelTransition,
  pinnedTask,
  switchChoices,
  todayNow,
  parseHM,
  workDay,
} from './panel';
import { RULES } from './config';
import type { StepLike } from './steps';
import type { TaskLike } from './tasks';

/** A moment in India time on 18 Dec 2026. */
const ist = (hm: string) => new Date(`2026-12-18T${hm}:00+05:30`);
const WORK = { start: '10:00', end: '19:00' };
const QUIET = { start: '22:30', end: '07:30' };

describe('panelNext: the two next things', () => {
  const t = (id: string) => ({ id, title: id });
  const stop = (id: string, time: string, task = true) => ({ id, title: id, time, task: task ? t(id) : null });
  it('puts what has a time first, then the list, never Now and nothing twice', () => {
    expect(panelNext([stop('bank', '16:00')], [t('bank'), t('photos'), t('more')], 'reel').map((x) => x.id)).toEqual(['bank', 'photos']);
    expect(panelNext([stop('reel', '10:15'), stop('beach', '17:00', false)], [], 'reel')).toEqual([{ id: 'beach', title: 'beach', time: '17:00', task: null }]);
    expect(panelNext([], [], null)).toEqual([]);
  });
});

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
    expect(RULES.panel.hideMin).toBe(30);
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

  it('a running timer is NOW, also outside work hours and over a pick', () => {
    const now = ist('20:00');
    const at = { taskId: home.id, at: '2026-07-15T10:00:00Z' };
    for (const pin of [null, at]) {
      const plan = panelPlan({ tasks, steps, habitsDone: none, now, workHours: WORK, pin, focusTaskId: proposal.id });
      expect(plan).toMatchObject({ now: { kind: 'task', task: proposal }, list: 'work', pinned: false });
      expect(plan.upNext).not.toContain(proposal);
    }
    expect(panelPlan({ tasks, steps, habitsDone: none, now, workHours: WORK, focusTaskId: 'gone' }).now).toEqual({ kind: 'habit', habit: 'pushups' });
  });
  describe('pinned NOW (your pick)', () => {
    const pin = (id: string) => ({ taskId: id, at: '2026-12-19T10:00:00.000Z' });

    it('the pinned task is NOW; the old NOW goes back into Up next in the usual order', () => {
      const plan = panelPlan({ tasks, steps, habitsDone: none, now: ist('11:00'), workHours: WORK, pin: pin(site.id) });
      expect(plan.pinned).toBe(true);
      expect(plan.now).toMatchObject({ kind: 'task', task: { id: site.id }, step: null });
      expect(plan.upNext.map((t) => t.id)).toEqual([proposal.id, invoice.id]);
    });

    it('beats habits and work hours: a personal task pinned during work shows its own list', () => {
      const plan = panelPlan({ tasks, steps, habitsDone: none, now: ist('11:00'), workHours: WORK, pin: pin(home.id) });
      expect(plan.now).toMatchObject({ kind: 'task', task: { id: home.id } });
      expect(plan.list).toBe('personal');
      expect(plan.upNext).toEqual([]);
    });

    it('keeps the first open step of the pinned task', () => {
      const plan = panelPlan({ tasks, steps, habitsDone: all, now: ist('20:00'), workHours: WORK, pin: pin(proposal.id) });
      expect(plan.now).toMatchObject({ task: { id: proposal.id }, step: { id: 's2' } });
    });

    it('falls back to the usual order once the pinned task is done, parked, deleted or gone', () => {
      const cases = [
        tasks.map((t) => (t.id === site.id ? { ...t, status: 'done' as const } : t)),
        tasks.map((t) => (t.id === site.id ? { ...t, status: 'parked' as const } : t)),
        tasks.map((t) => (t.id === site.id ? { ...t, deleted_at: '2026-12-19T11:00:00.000Z' } : t)),
        tasks.filter((t) => t.id !== site.id),
      ];
      for (const list of cases) {
        const plan = panelPlan({ tasks: list, steps, habitsDone: none, now: ist('11:00'), workHours: WORK, pin: pin(site.id) });
        expect(plan.pinned).toBe(false);
        expect(plan.now).toMatchObject({ task: { id: proposal.id } });
      }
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

describe('panel mode change', () => {
  const resizes = (steps: ReturnType<typeof panelTransition>) => steps.filter((s) => s.kind === 'resize');

  it('has two fixed sizes', () => {
    expect(PANEL_SIZE.expanded).toEqual({ width: 360, height: 640 });
    expect(PANEL_SIZE.pill).toEqual({ width: 360, height: 56 });
  });

  it('Ctrl+Shift+Space from the pill: grow once to expanded, draw expanded, then focus brain dump', () => {
    expect(panelTransition('pill', 'pill', { capture: true })).toEqual([
      { kind: 'resize', width: 360, height: 640 },
      { kind: 'mode', mode: 'expanded' },
      { kind: 'focusCapture' },
    ]);
  });

  it('Ctrl+Shift+Space while expanded only focuses brain dump (no resize)', () => {
    expect(panelTransition('expanded', 'expanded', { capture: true })).toEqual([{ kind: 'focusCapture' }]);
  });

  it('shrinking draws the pill first, then shrinks the window once', () => {
    expect(panelTransition('expanded', 'pill')).toEqual([
      { kind: 'mode', mode: 'pill' },
      { kind: 'resize', width: 360, height: 56 },
    ]);
  });

  it('expanding resizes once, before drawing', () => {
    const steps = panelTransition('pill', 'expanded');
    expect(steps.map((s) => s.kind)).toEqual(['resize', 'mode']);
  });

  it('no change, no resize', () => {
    expect(panelTransition('pill', 'pill')).toEqual([]);
    expect(panelTransition('expanded', 'expanded')).toEqual([]);
  });

  it('never more than one resize, and only to a fixed size', () => {
    const modes = ['expanded', 'pill'] as const;
    for (const from of modes)
      for (const to of modes)
        for (const capture of [false, true]) {
          const r = resizes(panelTransition(from, to, { capture }));
          expect(r.length).toBeLessThanOrEqual(1);
          r.forEach((s) => expect([PANEL_SIZE.expanded, PANEL_SIZE.pill]).toContainEqual({ width: s.width, height: s.height }));
        }
  });
});

describe('panelSteps (steps of NOW on the panel)', () => {
  const st = (i: number, done = false) => ({ id: `s${i}`, task_id: 't', title: `Step ${i}`, done, sort_order: i, deleted_at: null });

  it('lists every step in order, done ones too, with progress', () => {
    const r = panelSteps([st(2), st(0, true), st(1), { ...st(9), task_id: 'other' }, { ...st(3), deleted_at: 'x' }], 't');
    expect(r.shown.map((s) => s.id)).toEqual(['s0', 's1', 's2']);
    expect(r).toMatchObject({ done: 1, total: 3, more: 0 });
  });

  it('caps a long list and keeps the first open step in view', () => {
    const steps = Array.from({ length: 12 }, (_, i) => st(i, i < 9));
    const r = panelSteps(steps, 't', 8);
    expect(r.shown).toHaveLength(8);
    expect(r.shown.map((s) => s.id)).toContain('s9');
    expect(r.more).toBe(4);
  });

  it('all done: shows the end of the list', () => {
    const r = panelSteps(Array.from({ length: 10 }, (_, i) => st(i, true)), 't', 8);
    expect(r.shown.at(-1)?.id).toBe('s9');
  });
});

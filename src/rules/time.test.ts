import { describe, expect, it } from 'vitest';
import { estimateAccuracy, minutesByTask, sessionMinutes, stoppedMinutes, taskMinutes, timeReport, weekDays, weekStart, type TimedSession } from './time';

const at = (iso: string) => new Date(iso);
// 10:00 India time on 21 Dec 2026 (a Monday) is 04:30 UTC.
const s = (p: Partial<TimedSession> & { started_at: string }): TimedSession => ({ task_id: 'a', planned_min: 25, actual_min: null, ...p });

describe('stoppedMinutes', () => {
  it('is the wall-clock time since start', () => {
    expect(stoppedMinutes(s({ started_at: '2026-12-21T04:30:00Z' }), at('2026-12-21T04:52:00Z'))).toBe(22);
  });
  it('counts +10 min, since it adds to the planned time', () => {
    expect(stoppedMinutes(s({ started_at: '2026-12-21T04:30:00Z', planned_min: 35 }), at('2026-12-21T05:05:00Z'))).toBe(35);
  });
  it('a forgotten timer counts at most 30 min past its planned end', () => {
    expect(stoppedMinutes(s({ started_at: '2026-12-21T04:30:00Z' }), at('2026-12-21T12:00:00Z'))).toBe(55);
  });
  it('never negative (clock skew)', () => {
    expect(stoppedMinutes(s({ started_at: '2026-12-21T04:30:00Z' }), at('2026-12-21T04:00:00Z'))).toBe(0);
  });
});

describe('sessionMinutes', () => {
  it('stopped sessions count their actual minutes', () => {
    expect(sessionMinutes(s({ started_at: '2026-12-21T04:30:00Z', actual_min: 40 }), at('2026-12-22T00:00:00Z'))).toBe(40);
  });
  it('a running session counts the time so far', () => {
    expect(sessionMinutes(s({ started_at: '2026-12-21T04:30:00Z' }), at('2026-12-21T04:40:00Z'))).toBe(10);
  });
  it('deleted sessions count nothing', () => {
    expect(sessionMinutes(s({ started_at: '2026-12-21T04:30:00Z', actual_min: 40, deleted_at: 'x' }), 0)).toBe(0);
  });
});

describe('minutes per task', () => {
  const list = [
    s({ task_id: 'a', started_at: '2026-12-21T04:30:00Z', actual_min: 25 }),
    s({ task_id: 'a', started_at: '2026-12-22T04:30:00Z', actual_min: 10 }),
    s({ task_id: 'b', started_at: '2026-12-21T06:30:00Z', actual_min: 5 }),
    s({ task_id: null, started_at: '2026-12-21T07:30:00Z', actual_min: 50 }),
  ];
  it('adds every session of a task across days, leaves out task-less focus', () => {
    const m = minutesByTask(list, 0);
    expect(m.get('a')).toBe(35);
    expect(m.get('b')).toBe(5);
    expect(m.size).toBe(2);
    expect(taskMinutes(list, 'a', 0)).toBe(35);
    expect(taskMinutes(list, 'zzz', 0)).toBe(0);
  });
});

describe('weeks', () => {
  it('start on Monday', () => {
    expect(weekStart('2026-12-21')).toBe('2026-12-21');
    expect(weekStart('2026-12-27')).toBe('2026-12-21'); // Sunday
    expect(weekStart('2027-01-01')).toBe('2026-12-28'); // across the year
  });
  it('have seven days, Monday first', () => {
    expect(weekDays('2026-12-24')).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']);
  });
});

describe('timeReport', () => {
  const now = at('2026-12-23T12:00:00Z');
  const list = [
    s({ task_id: 'a', started_at: '2026-12-21T04:30:00Z', actual_min: 25 }), // Mon
    s({ task_id: 'b', started_at: '2026-12-21T06:30:00Z', actual_min: 45 }), // Mon
    s({ task_id: 'a', started_at: '2026-12-22T18:00:00Z', actual_min: 20 }), // Tue 23:30 IST → Tuesday
    s({ task_id: 'b', started_at: '2026-12-22T18:45:00Z', actual_min: 10 }), // Wed 00:15 IST → Wednesday (midnight rollover)
    s({ task_id: 'a', started_at: '2026-12-20T04:30:00Z', actual_min: 99 }), // previous week
    s({ task_id: 'b', started_at: '2026-12-23T04:30:00Z', actual_min: 0 }), // nothing recorded
  ];

  it('a day: per task, most time first', () => {
    const r = timeReport({ sessions: list, now, range: 'day', day: '2026-12-21' });
    expect(r.total).toBe(70);
    expect(r.rows).toEqual([
      { taskId: 'b', minutes: 45, sessions: 1 },
      { taskId: 'a', minutes: 25, sessions: 1 },
    ]);
  });

  it('counts a session on the app day it started (midnight rollover)', () => {
    expect(timeReport({ sessions: list, now, range: 'day', day: '2026-12-22' }).total).toBe(20);
    expect(timeReport({ sessions: list, now, range: 'day', day: '2026-12-23' }).total).toBe(10);
    // With a 04:00 rollover chosen in Settings, 00:15 still belongs to Tuesday.
    expect(timeReport({ sessions: list, now, range: 'day', day: '2026-12-22', rolloverMin: 240 }).total).toBe(30);
  });

  it('a week: totals per day and per task, skips other weeks and empty sessions', () => {
    const r = timeReport({ sessions: list, now, range: 'week', day: '2026-12-23' });
    expect(r.days[0]).toBe('2026-12-21');
    expect(r.perDay).toEqual([70, 20, 10, 0, 0, 0, 0]);
    expect(r.total).toBe(100);
    expect(r.rows.map((x) => [x.taskId, x.minutes, x.sessions])).toEqual([
      ['b', 55, 2],
      ['a', 45, 2],
    ]);
  });

  it('includes a running session and focus without a task', () => {
    const r = timeReport({ sessions: [s({ task_id: null, started_at: '2026-12-23T11:30:00Z' })], now, range: 'day', day: '2026-12-23' });
    expect(r.rows).toEqual([{ taskId: null, minutes: 30, sessions: 1 }]);
  });
});

describe('estimate accuracy', () => {
  const t = (id: string, est: number | null, actual: number | null, day = '2026-12-10', status = 'done') => ({
    id, status, completed_at: `${day}T10:00:00Z`, estimate_min: est, actual_min: actual,
  });
  it('compares estimates with what it really took, typed or timed', () => {
    const a = estimateAccuracy([t('a', 10, 12), t('b', 20, null), t('c', 30, 60), t('d', null, 5), t('e', 15, 15, '2026-12-11', 'open')], new Map([['b', 20]]))!;
    expect(a).toMatchObject({ tasks: 3, aboutRight: 2, estimated: 60, actual: 92, ratio: 1.5, line: 'Tasks take about 1.5× your estimate' });
  });
  it('says so when estimates are about right or generous', () => {
    expect(estimateAccuracy([t('a', 30, 31)], new Map())!.line).toBe('Your estimates are about right');
    expect(estimateAccuracy([t('a', 40, 20)], new Map())!.line).toBe('Tasks take about 50% of your estimate');
  });
  it('looks at the last 30 only, and nothing without data', () => {
    const many = Array.from({ length: 40 }, (_, i) => ({ ...t(`x${i}`, 10, i < 10 ? 100 : 10), completed_at: new Date(Date.UTC(2026, 10, 1, i)).toISOString() }));
    // The 10 oldest took 10× as long; they fall outside the last 30.
    expect(estimateAccuracy(many, new Map())).toMatchObject({ tasks: 30, aboutRight: 30, line: 'Your estimates are about right' });
    expect(estimateAccuracy([t('a', null, 10)], new Map())).toBeNull();
  });
});

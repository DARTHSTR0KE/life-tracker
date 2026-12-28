import { describe, expect, it } from 'vitest';
import { THEMES, vocabulary, type ThemeId } from '../theme/vocabulary';
import { widgetPalette } from '../theme/widgetPalette';
import { buildWidgetSnapshot, shortSteps, type WidgetInput } from './widgets';

const task = (id: string, over: Record<string, unknown> = {}) => ({
  id, title: `Task ${id}`, list: 'work' as const, quadrant: 1 as const, status: 'open' as const, due_date: null, completed_at: null, sort_order: 0, plan_day: null, plan_time: null, estimate_min: null, deleted_at: null, ...over,
});
const day = (over: Record<string, unknown>) => ({ id: 'd', kind: 'date_day' as const, group: null, date: '2026-12-23', month: null, day: null, since_year: null, repeat_yearly: false, title: 'Date day', reminders: null, started_at: null, ...over });
const official = day({ id: 'o', kind: 'anniversary', date: null, month: 5, day: 17, since_year: 2026, repeat_yearly: true, title: 'Anniversary: made it official' });

const input = (over: Partial<WidgetInput> = {}, theme: ThemeId = 'vice'): WidgetInput => ({
  theme,
  palette: widgetPalette(theme),
  v: vocabulary[theme],
  now: new Date('2026-12-18T05:30:00Z'), // Fri 11:00 IST
  day: '2026-12-18',
  targets: { steps: 10_000, pages: 10 },
  quietHours: { start: '22:30', end: '07:30' },
  goodnightDay: null,
  nowPin: null,
  habits: { steps: 6260, pushups_done: true, plank_done: false, pages_read: 4 },
  tasks: [task('a'), task('b', { sort_order: 1 })],
  steps: [{ id: 's1', task_id: 'a', title: 'one', done: true, sort_order: 0, est_min: 2 }, { id: 's2', task_id: 'a', title: 'two', done: false, sort_order: 1, est_min: 2 }],
  focus: null,
  gameRunning: false,
  lastPagesAt: null,
  specialDays: [official],
  partner: 'Coony',
  ...over,
});

describe('widget snapshot', () => {
  it('fills the rings, the book and the game', () => {
    const s = buildWidgetSnapshot(input());
    expect(s.habits.map((h) => [h.id, h.text, h.done])).toEqual([['walk', '6.2k', false], ['pushups', 'Push-ups', true], ['plank', 'Plank', false], ['read', 'Read', false]]);
    expect(s.habits[0].progress).toBeCloseTo(0.626);
    expect(shortSteps(940)).toBe('940');
    expect(shortSteps(2000)).toBe('2k');
  });

  it('now is first with its step, and the rest follow for ticking on', () => {
    const [today] = buildWidgetSnapshot(input()).days;
    expect(today.tasks.map((t) => [t.id, t.line])).toEqual([['a', 'Step 2 of 2, two'], ['b', 'Next']]);
  });

  it('a running clock says when it began and when it ends', () => {
    const [today] = buildWidgetSnapshot(input({ focus: { id: 'f', task_id: 'b', started_at: '2026-12-18T05:20:00Z', planned_min: 25 } })).days;
    expect(today.tasks[0]).toEqual({ id: 'b', title: 'Task b', line: 'Now', from: Date.parse('2026-12-18T05:20:00Z'), until: Date.parse('2026-12-18T05:45:00Z') });
  });

  it('a task with a time turns into "Now" by itself', () => {
    const [today, tomorrow] = buildWidgetSnapshot(input({ steps: [], tasks: [task('a', { plan_day: '2026-12-18', plan_time: '14:00', estimate_min: 30 }), task('b', { estimate_min: 20 })] })).days;
    expect(today.tasks.find((t) => t.id === 'a')).toMatchObject({ line: 'Next, at 2:00 pm', from: Date.parse('2026-12-18T08:30:00Z'), until: Date.parse('2026-12-18T09:00:00Z') });
    expect(today.tasks.find((t) => t.id === 'b')).toMatchObject({ line: 'Next, about 20 min', from: null });
    expect(tomorrow.day).toBe('2026-12-19');
  });

  it('tomorrow is already in it, without what was only for today', () => {
    const s = buildWidgetSnapshot(input({ tasks: [task('a', { quadrant: 2, due_date: '2026-12-19' })], steps: [] }));
    expect(s.days.map((d) => d.day)).toEqual(['2026-12-18', '2026-12-19']);
    expect(s.days[0].tasks).toEqual([]);
    expect(s.days[1].tasks.map((t) => t.id)).toEqual(['a']);
  });

  it('on a date day work stays out of sight', () => {
    const s = buildWidgetSnapshot(input({ specialDays: [day({ date: '2026-12-18' })] }));
    expect(s.days[0]).toEqual({ day: '2026-12-18', tasks: [], empty: { title: 'Day out', line: 'Work can wait today' } });
    expect(s.days[1].tasks).toHaveLength(2);
  });

  it('copes with an empty day', () => {
    const s = buildWidgetSnapshot(input({ tasks: [], steps: [], specialDays: [] }));
    expect(s.days[0].tasks).toEqual([]);
    expect(s.days[0].empty.line).toBe('Nothing planned yet');
    expect(buildWidgetSnapshot(input({ tasks: [], allDone: true })).days[0].empty.title).toBe('Free morning');
    expect(s.since).toBeNull();
  });

  it.each([...THEMES])('%s: every colour is an Android colour', (theme) => {
    for (const c of Object.values(buildWidgetSnapshot(input({}, theme)).palette)) expect(c).toMatch(/^#[0-9A-F]{8}$/);
  });
});

import { describe, expect, it } from 'vitest';
import { THEMES, vocabulary, type ThemeId } from '../theme/vocabulary';
import { widgetPalette } from '../theme/widgetPalette';
import { buildWidgetSnapshot, coverFile, shortSteps, type WidgetInput } from './widgets';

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
  book: { title: 'The Book', current_page: 148, pages_total: 320 },
  game: { title: 'The Game', hours_logged: 11, hltb_main_hours: 22, est_hours: null },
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
    expect(s.habits.map((h) => [h.id, h.text, h.done])).toEqual([['walk', '6.2k', false], ['pushups', '', true], ['plank', '60s', false], ['read', '4p', false]]);
    expect(s.habits[0].progress).toBeCloseTo(0.626);
    expect(s.book).toMatchObject({ title: 'The Book', line: 'Page 148', cover: null });
    expect(s.game).toMatchObject({ line: '11 hrs', progress: 0.5 });
    expect(shortSteps(940)).toBe('940');
    // Past the hours to beat is not "finished": the bar stops short of the end.
    expect(buildWidgetSnapshot(input({ game: { title: 'G', hours_logged: 32, hltb_main_hours: 30, est_hours: null } })).game!.progress).toBeLessThan(1);
  });

  it('covers get a stable local file name; none without an https address', () => {
    const url = 'https://covers.openlibrary.org/b/id/1-M.jpg';
    const s = buildWidgetSnapshot(input({ book: { title: 'B', current_page: 10, pages_total: 100, cover_url: url } }));
    expect(s.book?.cover).toMatch(/^cover-[a-z0-9]{1,32}\.png$/);
    expect(coverFile(url)).toBe(s.book?.cover);
    expect(buildWidgetSnapshot(input({ book: { title: 'B', current_page: 1, pages_total: 2, cover_url: 'http://x/y.jpg' } })).book?.cover).toBeNull();
  });

  it('now is first with its step, and the rest follow for ticking on', () => {
    const [today] = buildWidgetSnapshot(input()).days;
    expect(today.tasks.map((t) => [t.id, t.line])).toEqual([['a', 'Now, step 2 of 2'], ['b', 'Now']]);
  });

  it('a running timer says until when, and when that stops being true', () => {
    const [today] = buildWidgetSnapshot(input({ focus: { id: 'f', task_id: 'b', started_at: '2026-12-18T05:20:00Z', planned_min: 25 } })).days;
    expect(today.tasks[0]).toEqual({ id: 'b', title: 'Task b', line: 'Now, until 11:15', until: Date.parse('2026-12-18T05:45:00Z') });
  });

  it('tomorrow is already in it, without what was only for today', () => {
    const s = buildWidgetSnapshot(input({ tasks: [task('a', { quadrant: 2, due_date: '2026-12-19' })], steps: [] }));
    expect(s.days.map((d) => d.day)).toEqual(['2026-12-18', '2026-12-19']);
    expect(s.days[0].tasks).toEqual([]);
    expect(s.days[1].tasks.map((t) => t.id)).toEqual(['a']);
  });

  it('on a date day work stays out of sight', () => {
    const s = buildWidgetSnapshot(input({ specialDays: [day({ date: '2026-12-18' })] }));
    expect(s.days[0]).toEqual({ day: '2026-12-18', tasks: [], empty: { title: 'Date day', line: 'Everything else can wait' } });
    expect(s.days[1].tasks).toHaveLength(2);
  });

  it('copes with an empty day', () => {
    const s = buildWidgetSnapshot(input({ tasks: [], steps: [], book: null, game: null, specialDays: [] }));
    expect(s.days[0].tasks).toEqual([]);
    expect(s.book).toBeNull();
    expect(s.since).toBeNull();
  });

  it.each([...THEMES])('%s: every colour is an Android colour', (theme) => {
    for (const c of Object.values(buildWidgetSnapshot(input({}, theme)).palette)) expect(c).toMatch(/^#[0-9A-F]{8}$/);
  });
});

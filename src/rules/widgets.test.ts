import { describe, expect, it } from 'vitest';
import { THEMES, vocabulary, type ThemeId } from '../theme/vocabulary';
import { widgetPalette } from '../theme/widgetPalette';
import { coverFile, buildWidgetSnapshot, widgetPose, widgetQueue, type WidgetInput } from './widgets';

const task = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  title: `Task ${id}`,
  list: 'work' as const,
  quadrant: 1 as const,
  status: 'open' as const,
  due_date: null,
  completed_at: null,
  sort_order: 0,
  ...over,
});

const input = (over: Partial<WidgetInput> = {}, theme: ThemeId = 'vice'): WidgetInput => ({
  theme,
  look: theme === 'vice' ? 'soft' : 'sharp',
  palette: widgetPalette(theme),
  v: vocabulary[theme],
  now: new Date('2026-12-18T05:30:00Z'), // Fri 11:00 IST
  day: '2026-12-18',
  targets: { steps: 10_000, pages: 10 },
  quietHours: { start: '22:30', end: '07:30' },
  nowPin: null,
  habits: { steps: 6412, pushups_done: true, plank_done: false, pages_read: 4 },
  streak: 23,
  xp: 0,
  pts: 1840,
  tasks: [task('a'), task('b', { quadrant: 2, sort_order: 1 })],
  steps: [{ id: 's1', task_id: 'a', title: 'open last month’s proposal', done: false, sort_order: 0, est_min: 2 }],
  book: { title: 'The Book', current_page: 142, pages_total: 320 },
  game: { title: 'The Game', hours_logged: 21.3, hltb_main_hours: 30, est_hours: null },
  records: [
    { day: '2026-12-14', status: 'full' },
    { day: '2026-12-15', status: 'full' },
    { day: '2026-12-16', status: 'done' },
    { day: '2026-12-17', status: 'missed' },
  ],
  focus: null,
  lines: { morning: ['Morning, {streak} days.'], nudge: ['Just {task}.'], full: ['All four!'], quiet: ['Sleep now.'] },
  ...over,
});

describe('widget snapshot', () => {
  it('fills the numbers and words', () => {
    const s = buildWidgetSnapshot(input());
    expect(s).toMatchObject({ theme: 'vice', streak: 23, money: '1,840 pts', habitsDone: 1, steps: 6412, stepsLine: '3,588 steps to go', date: 'Fri 18 Dec' });
    expect(s.words.ofTarget).toBe('of 10k');
    expect(s.book).toMatchObject({ title: 'The Book', line: 'p. 142 of 320' });
    expect(s.game?.line).toBe('71%');
    // Past the hours to beat is not "finished": no 100%, and the bar stops short of the end.
    const over = buildWidgetSnapshot(input({ game: { title: 'G', hours_logged: 32, hltb_main_hours: 30, est_hours: null } }));
    expect(over.game?.line).toBe('32 h played');
    expect(over.game?.progress).toBeLessThan(1);
    // Covers: a stable local file name and where to fetch it; none without an https URL.
    const withCover = buildWidgetSnapshot(input({ book: { title: 'B', current_page: 10, pages_total: 100, cover_url: 'https://covers.openlibrary.org/b/id/1-M.jpg' } }));
    expect(withCover.book?.cover).toMatch(/^cover-[a-z0-9]{1,32}\.png$/);
    expect(withCover.book?.coverUrl).toBe('https://covers.openlibrary.org/b/id/1-M.jpg');
    expect(coverFile('https://a/x.jpg')).toBe(coverFile('https://a/x.jpg'));
    expect(coverFile('https://a/x.jpg')).not.toBe(coverFile('https://a/y.jpg'));
    expect(over.game?.cover).toBeNull();
    expect(s.character).toEqual({ id: 'ro', pose: 'idle' });
  });

  it('NOW is the top task with its next step; open habits follow, never more than four', () => {
    const q = widgetQueue(input());
    expect(q[0]).toMatchObject({ kind: 'task', id: 'a', sub: 'Next step: open last month’s proposal, 2 min', eyebrow: 'Now, from Matters today' });
    expect(q.slice(1, 3).map((x) => [x.kind, x.id])).toEqual([
      ['habit', 'plank'],
      ['open', 'books'],
    ]);
    expect(q).toHaveLength(4);
  });

  it('habits already done are not offered again', () => {
    const q = widgetQueue(input({ habits: { steps: 10_000, pushups_done: true, plank_done: true, pages_read: 10 } }));
    expect(q.every((x) => x.kind === 'task')).toBe(true);
  });

  it('week strip: filled for four, outline for three, today marked', () => {
    const s = buildWidgetSnapshot(input());
    expect(s.week.map((d) => d.mark)).toEqual(['full', 'full', 'kept', 'missed', 'open', 'future', 'future']);
    expect(s.week[4].today).toBe(true);
  });

  it('pose: wave in the morning with nothing done, cheer after four, sleep in quiet hours', () => {
    const quiet = { start: '22:30', end: '07:30' };
    expect(widgetPose({ now: new Date('2026-12-18T03:00:00Z'), quietHours: quiet, habitsDone: 0 })).toBe('wave');
    expect(widgetPose({ now: new Date('2026-12-18T10:00:00Z'), quietHours: quiet, habitsDone: 4 })).toBe('cheer');
    expect(widgetPose({ now: new Date('2026-12-18T18:00:00Z'), quietHours: quiet, habitsDone: 4 })).toBe('sleep');
    expect(widgetPose({ now: new Date('2026-12-18T10:00:00Z'), quietHours: quiet, habitsDone: 2 })).toBe('idle');
  });

  it('lines are filled in', () => {
    expect(buildWidgetSnapshot(input()).lines).toEqual(['Just Task a.']);
  });

  it('the timer shows only while a focus run is going', () => {
    const focus = { id: 'f', started_at: '2026-12-18T05:20:00Z', planned_min: 25, title: 'Send proposal draft' };
    expect(buildWidgetSnapshot(input({ focus })).timer).toMatchObject({ endsAt: Date.parse('2026-12-18T05:45:00Z'), sessionId: 'f' });
    expect(buildWidgetSnapshot(input({ focus, now: new Date('2026-12-18T06:00:00Z') })).timer).toBeNull();
  });

  it.each([...THEMES])('%s: uses its own words, colours and character', (theme) => {
    const s = buildWidgetSnapshot(input({}, theme));
    expect(s.palette).toEqual(widgetPalette(theme));
    expect(s.words.done).toBe(vocabulary[theme].doneState);
    expect(s.money).toBe(vocabulary[theme].pointsAmount.replace('{n}', '1,840'));
    expect(s.book?.label).toBe(vocabulary[theme].widgets.reading);
  });

  it('copes with an empty day', () => {
    const s = buildWidgetSnapshot(input({ tasks: [], steps: [], book: null, game: null, records: [], habits: { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 } }));
    expect(s.now?.kind).toBe('habit');
    expect(s.doFirst.line).toBe('All clear');
    expect(s.book).toBeNull();
  });
});

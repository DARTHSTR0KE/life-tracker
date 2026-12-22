import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { momentLines, linesFor } from '../content/messages';
import { LAYOUT } from '../theme/layout';
import { THEMES, vocabulary, type ThemeId } from '../theme/vocabulary';
import { widgetPalette } from '../theme/widgetPalette';
import { buildWidgetSnapshot } from './widgets';
import { seedRows } from './specialDays';
import seed from '../../seed/special-days.json';

const SPECIAL = [
  ...seedRows(seed as never).map((r, i) => ({ ...r, id: `s${i}` })),
  { id: 'mn', kind: 'movie_night' as const, group: null, date: '2026-12-18', month: null, day: null, since_year: null, repeat_yearly: false, title: 'Movie night with {partner}', reminders: null, time: '21:00', film: 'Past Lives', started_at: null },
  { id: 'dd', kind: 'date_day' as const, group: null, date: '2026-12-20', month: null, day: null, since_year: null, repeat_yearly: false, title: 'Date day with {partner}', reminders: null, plan: [], plan_final: false },
];

/**
 * One real snapshot per theme, shared with the Android unit tests
 * (android/app/src/test/resources/widget-snapshots/). The Kotlin side parses and renders exactly
 * what the app sends. Run with UPDATE_WIDGET_FIXTURES=1 to rewrite them after a change.
 */
const DIR = 'android/app/src/test/resources/widget-snapshots';

function fixture(theme: ThemeId): string {
  const now = new Date('2026-12-18T05:30:00Z'); // Fri 11:00 IST
  const snap = buildWidgetSnapshot({
    theme,
    look: LAYOUT[theme].look,
    palette: widgetPalette(theme),
    v: vocabulary[theme],
    now,
    day: '2026-12-18',
    targets: { steps: 10_000, pages: 10 },
    quietHours: { start: '22:30', end: '07:30' },
    nowPin: null,
    habits: { steps: 6412, pushups_done: false, plank_done: true, pages_read: 4 },
    streak: 23,
    xp: 7300,
    pts: 1840,
    tasks: [
      { id: 't1', title: 'Send proposal draft', list: 'work', quadrant: 1, status: 'open', due_date: null, completed_at: null, sort_order: 0 },
      { id: 't2', title: 'Book the plumber', list: 'personal', quadrant: 3, status: 'open', due_date: null, completed_at: null, sort_order: 0 },
    ],
    steps: [{ id: 's1', task_id: 't1', title: 'open last month’s proposal', done: false, sort_order: 0, est_min: 2 }],
    book: { title: 'The Long Walk Home', current_page: 142, pages_total: 320 },
    game: { title: 'Harbour Lights', hours_logged: 21.3, hltb_main_hours: 30, est_hours: null },
    records: [
      { day: '2026-12-14', status: 'full' },
      { day: '2026-12-15', status: 'full' },
      { day: '2026-12-16', status: 'done' },
      { day: '2026-12-17', status: 'full' },
    ],
    focus: { id: 'f1', started_at: '2026-12-18T05:20:00Z', planned_min: 25, title: 'Send proposal draft' },
    special: { days: SPECIAL, partner: 'Coony' },
    lines: { morning: linesFor(theme, 'morning'), nudge: linesFor(theme, 'nudge'), full: linesFor(theme, 'full_day'), quiet: momentLines(theme, 'quiet') },
  });
  return JSON.stringify({ ...snap, updatedAt: '2026-12-18T05:30:00.000Z' }, null, 2) + '\n';
}

describe('widget snapshot fixtures for the Android tests', () => {
  it.each([...THEMES])('%s is up to date', (theme) => {
    const path = `${DIR}/${theme}.json`;
    const want = fixture(theme);
    if (process.env.UPDATE_WIDGET_FIXTURES || !existsSync(path)) {
      mkdirSync(DIR, { recursive: true });
      writeFileSync(path, want);
    }
    expect(readFileSync(path, 'utf8')).toBe(want);
  });
});

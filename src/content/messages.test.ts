import { describe, expect, it } from 'vitest';
import { THEMES } from '../theme/vocabulary';
import { linesFor, pickLine, type Said } from './messages';

const ALL: readonly Said[] = ['habit_done', 'task_cleared', 'pages', 'achievement', 'evening', 'late'];
describe('what Ro says', () => {
  it('has lines for everything, in all three worlds', () => {
    for (const theme of THEMES) for (const what of ALL) expect(linesFor(theme, what).length, `${theme} ${what}`).toBeGreaterThan(0);
  });
  it('has no long dashes and no exclamation marks', () => {
    for (const theme of THEMES) for (const what of ALL) for (const line of linesFor(theme, what)) expect(line).not.toMatch(/[—!]/);
  });
  it('fills in the numbers and names, and takes the line it is asked for', () => {
    expect(pickLine(['+{n} for {task}', 'Done.'], { n: 40, task: 'Invoice' }, 0)).toBe('+40 for Invoice');
    expect(pickLine(['+{n} for {task}', 'Done.'], { n: 40 }, 0.9)).toBe('Done.');
    expect(pickLine([], {}, 0)).toBe('');
  });
});

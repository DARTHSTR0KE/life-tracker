import { describe, expect, it } from 'vitest';
import { THEMES } from '../theme/vocabulary';
import { MOMENT_LINES } from '../rules/moments';
import { firstStepLine, linesFor, momentLines, pickLine, stillToDo } from './messages';

describe('character lines', () => {
  it('has lines for every moment in all three themes', () => {
    for (const theme of THEMES) {
      for (const m of ['morning', 'nudge', 'win', 'full_day', 'miss', 'late', 'comeback'] as const) {
        expect(linesFor(theme, m).length).toBeGreaterThan(0);
      }
    }
  });
  it('has lines for every character moment in all three themes', () => {
    for (const theme of THEMES) {
      for (const m of Object.keys(MOMENT_LINES) as (keyof typeof MOMENT_LINES)[]) {
        expect(momentLines(theme, m).length, `${theme} ${m}`).toBeGreaterThan(0);
      }
    }
  });
  it('has a fixed first-step prompt for the steps editor in every theme', () => {
    for (const theme of THEMES) expect(firstStepLine(theme)).toMatch(/2-minute/);
  });
  it('uses original names only: no character ids or mockup placeholder names in the lines', () => {
    const all = JSON.stringify(THEMES.map((t) => momentLines(t, 'greeting')));
    expect(all).not.toMatch(/Pidge|Ember/);
  });
  it('avoids repeating the last 5', () => {
    const lines = ['a', 'b', 'c', 'd', 'e', 'f'];
    for (let i = 0; i < 20; i++) expect(pickLine(lines, ['a', 'b', 'c', 'd', 'e'])!.line).toBe('f');
  });
  it('leaves out a line about a number that is still 0, if there is another', () => {
    const lines = ['Day {streak} of the run.', 'Good morning.'];
    expect(pickLine(lines, [], { streak: 0 }, () => 0)?.line).toBe('Good morning.');
    expect(pickLine(lines, [], { streak: 6 }, () => 0)?.line).toBe('Day 6 of the run.');
    expect(pickLine(lines.slice(0, 1), [], { streak: 0 })?.line).toBe('Day 0 of the run.');
  });

  it('does not ask for something that is done', () => {
    const none = { walk: false, pushups: false, plank: false, read: false };
    const lines = ['Push-ups first?', 'Good morning.'];
    expect(stillToDo(lines, none)).toEqual(lines);
    expect(stillToDo(lines, { ...none, pushups: true })).toEqual(['Good morning.']);
    expect(stillToDo(lines.slice(0, 1), { ...none, pushups: true })).toEqual(['Push-ups first?']);
  });

  it('fills placeholders', () => {
    expect(pickLine(['+{n} for {task}'], [], { n: 40, task: 'Invoice' }, () => 0)!.line).toBe('+40 for Invoice');
  });
});

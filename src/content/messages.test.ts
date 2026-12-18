import { describe, expect, it } from 'vitest';
import { firstStepLine, linesFor, pickLine } from './messages';

describe('character lines', () => {
  it('has lines for every moment in both themes', () => {
    for (const theme of ['vice', 'firstlight'] as const) {
      for (const m of ['morning', 'nudge', 'win', 'full_day', 'miss', 'late', 'comeback'] as const) {
        expect(linesFor(theme, m).length).toBeGreaterThan(0);
      }
    }
  });
  it('has a fixed first-step prompt for the steps editor in both themes', () => {
    expect(firstStepLine('vice')).toMatch(/2-minute/);
    expect(firstStepLine('firstlight')).toMatch(/2-minute/);
  });
  it('avoids repeating the last 5', () => {
    const lines = ['a', 'b', 'c', 'd', 'e', 'f'];
    for (let i = 0; i < 20; i++) expect(pickLine(lines, ['a', 'b', 'c', 'd', 'e'])!.line).toBe('f');
  });
  it('fills placeholders', () => {
    expect(pickLine(['+{n} for {task}'], [], { n: 40, task: 'Invoice' }, () => 0)!.line).toBe('+40 for Invoice');
  });
});

// What the mentor says now, out of the lines for this moment. This device remembers which came last.
import { useMemo } from 'react';
import { fillLine, linesOf, type LineMoment } from '../../content/lines';
import { sharedStore } from '../../platform/shared';
import { lineAbout, UNUSED, type Used } from '../../rules/lines';
import type { ThemeId } from '../../theme/vocabulary';

const [useLines, putLines] = sharedStore<{ said: Record<string, Used> }>('lt-lines', (x) => ({ said: (x as { said?: Record<string, Used> } | null)?.said ?? {} }));
/** What the mentor says to each of his questions. */
export const LINE_OF = { round: 'round', held: 'back', quiet: 'quiet' } as const satisfies Record<string, LineMoment>;
export type LineVars = { task?: string; t?: string; day?: string };

/** The number of the line about `key`, and that it was said. `set`: another device chose it. */
export function lineNumber(world: ThemeId, moment: LineMoment, key: string, set: number | null = null): number {
  const name = `${world} ${moment}`;
  const { said } = useLines.getState();
  const { at, used } = lineAbout(said[name] ?? UNUSED, key, linesOf(world, moment).length, set);
  if (used !== said[name]) putLines({ said: { ...said, [name]: used } });
  return at;
}
export const sayLine = (world: ThemeId, moment: LineMoment, key: string, vars: LineVars = {}, set: number | null = null): string => fillLine(linesOf(world, moment)[lineNumber(world, moment, key, set)] ?? '', vars);

/** On a card: the same line for as long as it is about the same. */
export function useLine(world: ThemeId, moment: LineMoment, key: string, vars: LineVars = {}, set: number | null = null): string {
  const at = useMemo(() => lineNumber(world, moment, key, set), [world, moment, key, set]);
  return fillLine(linesOf(world, moment)[at] ?? '', vars);
}

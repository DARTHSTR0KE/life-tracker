import raw from '../../docs/messages.json';
import type { Moment } from '../data/outcome';
import { MOMENT_LINES, type CharacterMoment } from '../rules/moments';
import type { HabitId } from '../rules/habits';
import type { ThemeId } from '../theme/vocabulary';

type Lines = Record<Moment | 'first_step', string[]>;
const messages = raw as unknown as Record<ThemeId, Lines>;

export function linesFor(theme: ThemeId, moment: Moment): string[] {
  return messages[theme]?.[moment] ?? [];
}

/** Random line for a moment, avoiding the last 5 shown. Placeholders: {n}, {task}, {streak}. */
export function pickLine(
  lines: readonly string[],
  recent: readonly string[],
  vars: Record<string, string | number> = {},
  rand: () => number = Math.random,
): { line: string; template: string } | null {
  if (!lines.length) return null;
  const avoid = new Set(recent.slice(-5));
  // "Day 0 of the run" says nothing: a line about something you don't have yet waits its turn.
  const said = lines.filter((l) => ![...l.matchAll(/\{(\w+)\}/g)].some(([, k]) => k in vars && !vars[k]));
  const fits = said.length ? said : lines;
  const pool = fits.filter((l) => !avoid.has(l));
  const choices = pool.length ? pool : fits;
  const template = choices[Math.floor(rand() * choices.length)];
  const line = template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  return { line, template };
}

const NAMES: Record<HabitId, RegExp> = { walk: /\bsteps\b/i, pushups: /push-ups/i, plank: /\bplank\b/i, read: /\bpages\b/i };

/** Without the lines that ask for something already done today (all of them, if none is left). */
export function stillToDo(lines: readonly string[], done: Record<HabitId, boolean>): readonly string[] {
  const fits = lines.filter((l) => !(Object.keys(NAMES) as HabitId[]).some((h) => done[h] && NAMES[h].test(l)));
  return fits.length ? fits : lines;
}

/** The steps editor's fixed prompt for a tiny first step (not random, not generated). */
export function firstStepLine(theme: ThemeId): string {
  return messages[theme]?.first_step?.[0] ?? '';
}

/** The desktop panel's break reminder lines ({n} = minutes of continuous focus). */
export function breakLines(theme: ThemeId): string[] {
  return (messages[theme] as Partial<Record<string, string[]>> | undefined)?.break ?? [];
}

/** Lines for a character moment (Phase 4c), in the theme's voice. */
export function momentLines(theme: ThemeId, moment: CharacterMoment): string[] {
  return (messages[theme] as Partial<Record<string, string[]>> | undefined)?.[MOMENT_LINES[moment]] ?? [];
}

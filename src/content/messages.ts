import raw from '../../docs/messages.json';
import type { CharacterMoment } from '../rules/moments';
import type { ThemeId } from '../theme/vocabulary';

/** The lines of a world: what Ro says when something is done, and the two notes at night. */
export type Said = CharacterMoment | 'evening' | 'late';
const messages = raw as unknown as Record<ThemeId, Record<Said, string[]>>;

export const linesFor = (theme: ThemeId, what: Said): string[] => messages[theme]?.[what] ?? [];

/** One of the lines, filled in ({n}, {task}); `at` from 0 to 1 says which. */
export function pickLine(lines: readonly string[], vars: Record<string, string | number>, at: number): string {
  const line = lines[Math.floor(at * lines.length)] ?? '';
  return line.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

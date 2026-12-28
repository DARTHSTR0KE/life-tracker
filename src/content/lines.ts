// The mentor's lines for one moment (docs/mentor-lines.json); which of them comes is in rules/lines.ts.
import raw from '../../docs/mentor-lines.json';
import type { ThemeId } from '../theme/vocabulary';

export type LineMoment = 'start' | 'round' | 'back' | 'quiet' | 'call' | 'stuck' | 'came' | 'rest' | 'waits';
export type Recall = 'too_big' | 'boring' | 'came_up' | 'longer';
type World = Record<LineMoment, string[]> & { recall: Record<Recall, string[]> };
const all = raw as unknown as Record<ThemeId, World>;

export const linesOf = (world: ThemeId, moment: LineMoment): readonly string[] => all[world][moment];
export const recallsOf = (world: ThemeId, why: Recall): readonly string[] => all[world].recall[why];
/** {task} is the title as said() writes it, {t} a length, {day} a weekday. */
export const fillLine = (line: string, vars: { task?: string; t?: string; day?: string } = {}): string => line.replace(/\{(task|t|day)\}/g, (all, k: 'task' | 't' | 'day') => vars[k] ?? all);

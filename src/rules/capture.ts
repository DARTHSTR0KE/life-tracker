import { workDay, type WorkHours } from './panel';
import type { TaskList } from './tasks';

/** Work or personal, when nobody asks: work in his work hours, else personal. */
export const listNow = (now: Date | number, workHours: WorkHours): TaskList => (workDay(now, workHours).phase === 'during' ? 'work' : 'personal');

/** A one-line capture: trimmed, inner whitespace collapsed, at most 200 characters. Empty → null. */
export function cleanCapture(text: string, max = 200): string | null {
  const t = text.replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, max) : null;
}

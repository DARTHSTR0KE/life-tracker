// The day's "How's it going?" on all devices: one row of day facts ("asks") that says how many there
// were, when the last one came, and whether it is still waiting for an answer.
import type { NextAsk } from './mentor';

export interface AskNote {
  n: number;
  /** When it came, or when it was answered. ISO; '' before the first one. */
  at: string;
  open: boolean;
  why: NextAsk['why'];
  /** The task it is about. */
  id: string | null;
  /** Which of the mentor's lines it is said with, so that it reads the same everywhere; null: not told. */
  line: number | null;
}
/** A question after a quiet hour stands this long; then it is gone, and the next one has its own time. */
export const STANDS_MIN = 15;
export const NO_ASKS: AskNote = { n: 0, at: '', open: false, why: 'quiet', id: null, line: null };

export const askNoteOf = (a: AskNote): string => [a.n, a.at, a.open ? 'open' : 'closed', a.why, a.id ?? (a.line === null ? '' : '-'), a.line ?? ''].join(' ').trim();
export function askNote(value: string | null | undefined): AskNote {
  const [n, at = '', state, why, id, line] = (value ?? '').split(' ');
  if (!n || Number.isNaN(Number(n))) return NO_ASKS;
  return { n: Number(n), at, open: state === 'open', why: why === 'round' || why === 'held' ? why : 'quiet', id: !id || id === '-' ? null : id, line: line && !Number.isNaN(Number(line)) ? Number(line) : null };
}

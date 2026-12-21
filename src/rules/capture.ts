import { RULES, type Quadrant } from './config';
import { workDay } from './panel';
import type { TaskList } from './tasks';

/**
 * Adding from the brain dump (panel, phone) and Quick note (Phase 4b): before saving, pick a box
 * (Do first / Plan it / Quick hit / Park it) and Work or Personal. Skipping means Park it, in the
 * list that fits the time of day. Nothing typed is ever lost: if the box is full, a skipped note
 * goes to the brain dump to sort later.
 */

export interface CaptureChoice {
  quadrant: Quadrant;
  list: TaskList;
}

/** What the picker starts on: Park it, Work during work hours, else Personal. */
export function captureDefaults(now: Date | number, workHours: { start: string; end: string }): CaptureChoice {
  return {
    quadrant: RULES.capture.defaultQuadrant,
    list: workDay(now, workHours).phase === 'during' ? 'work' : 'personal',
  };
}

export type CaptureResult =
  | { kind: 'task'; quadrant: Quadrant; list: TaskList }
  /** The box picked on purpose is full: ask again (say which box). */
  | { kind: 'full'; quadrant: Quadrant; list: TaskList }
  /** Skipped and the default box is full: keep the text as a brain-dump note. */
  | { kind: 'note' };

/**
 * Where a captured line goes. `picked` is the box tapped (null = skipped / not chosen), `list`
 * the Work/Personal choice (null = default), `hasRoom` asks whether a box has space.
 */
export function captureTarget(
  picked: { quadrant: Quadrant | null; list: TaskList | null },
  defaults: CaptureChoice,
  hasRoom: (list: TaskList, quadrant: Quadrant) => boolean,
): CaptureResult {
  const list = picked.list ?? defaults.list;
  if (picked.quadrant !== null) {
    return hasRoom(list, picked.quadrant) ? { kind: 'task', quadrant: picked.quadrant, list } : { kind: 'full', quadrant: picked.quadrant, list };
  }
  return hasRoom(list, defaults.quadrant) ? { kind: 'task', quadrant: defaults.quadrant, list } : { kind: 'note' };
}

/** A one-line capture: trimmed, inner whitespace collapsed, at most 200 characters. Empty → null. */
export function cleanCapture(text: string, max = 200): string | null {
  const t = text.replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, max) : null;
}

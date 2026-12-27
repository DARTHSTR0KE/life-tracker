import { RULES, type Quadrant } from './config';
import { istClock } from './day';
import { isWorkDay, until, wakingDay } from './myDay';
import { nowStepTask, orderedSteps, type StepLike } from './steps';
import { isLeftover, leftovers, sortBoxTasks, type TaskLike, type TaskList } from './tasks';

/**
 * Pure logic of the pop-up on the laptop and of clocks everywhere: his work day, the pause after a
 * long run, quiet hours, what he picked as Now, and how big the pop-up's window is. All clock times
 * are India time.
 */

const MIN = 60_000;

/** "22:30" → minutes after midnight. Anything unreadable → NaN. */
export function parseHM(hm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m) return Number.NaN;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return Number.NaN;
  return h * 60 + min;
}

/** Minutes after midnight, India time. */
export function istMinutes(ts: Date | number | string): number {
  const { hour, minute } = istClock(ts);
  return hour * 60 + minute;
}

/** Is a clock minute inside [start, end)? Windows may cross midnight (22:30–07:30). start = end means never. */
export function inClockWindow(min: number, start: number, end: number): boolean {
  if (Number.isNaN(start) || Number.isNaN(end) || start === end) return false;
  return start < end ? min >= start && min < end : min >= start || min < end;
}

export function isQuietHours(ts: Date | number | string, quiet: { start: string; end: string }): boolean {
  return inClockWindow(istMinutes(ts), parseHM(quiet.start), parseHM(quiet.end));
}

/** Work hours, with the rest of his day around them when it is known. */
export interface WorkHours {
  start: string;
  end: string;
  wake?: string;
  sleep?: string;
  /** 0 = Sunday. Without it, every day is a working day. */
  days?: readonly number[];
}

export interface WorkDay {
  /** 'off': no work today. */
  phase: 'before' | 'during' | 'after' | 'off';
  /** Minutes until the end of work hours (0 outside them). */
  minutesLeft: number;
  /** 0..1, how much of the work day has gone. */
  fraction: number;
}

const toDate = (ts: Date | number | string) => (typeof ts === 'string' ? new Date(ts) : ts);

/** Where we are in today's work hours (default 10:00–19:00). */
export function workDay(ts: Date | number | string, hours: WorkHours): WorkDay {
  const start = parseHM(hours.start);
  const end = parseHM(hours.end);
  const now = istMinutes(ts);
  const wake = hours.wake ? parseHM(hours.wake) : null;
  if (hours.days && !isWorkDay(wakingDay(toDate(ts), { wake: hours.wake ?? '00:00' }), { workDays: hours.days })) return { phase: 'off', minutesLeft: 0, fraction: 1 };
  if (!inClockWindow(now, start, end)) {
    // Before = later today it starts; for a window crossing midnight, "before" is the gap in the day.
    const before = wake !== null ? until(wake, now) < until(wake, start) : start < end ? now < start : now < start && now >= end;
    return { phase: before ? 'before' : 'after', minutesLeft: 0, fraction: before ? 0 : 1 };
  }
  const length = (end - start + 1440) % 1440;
  const gone = (now - start + 1440) % 1440;
  return { phase: 'during', minutesLeft: length - gone, fraction: length ? gone / length : 1 };
}

/** 200 → "3 h 20 m", 45 → "45 m", 120 → "2 h". */
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r} m`;
  return r ? `${h} h ${r} m` : `${h} h`;
}

export interface FocusLike {
  started_at: string;
  planned_min: number;
  actual_min: number | null;
  deleted_at?: string | null;
}

/**
 * When the current continuous focus run started (ms): the running session, extended back over
 * earlier sessions that ended less than `gapMin` before the next one started. Null when no
 * session is running.
 */
export function focusRunStart(sessions: readonly FocusLike[], gapMin: number = RULES.panel.focusGapMin): number | null {
  const live = sessions.filter((s) => !s.deleted_at);
  const running = live.filter((s) => s.actual_min === null).sort((a, b) => b.started_at.localeCompare(a.started_at))[0];
  if (!running) return null;
  let chainStart = Date.parse(running.started_at);
  const done = live
    .filter((s) => s.actual_min !== null)
    .map((s) => ({ start: Date.parse(s.started_at), end: Date.parse(s.started_at) + (s.actual_min ?? 0) * MIN }))
    .filter((s) => s.start < chainStart)
    .sort((a, b) => b.end - a.end);
  for (const s of done) {
    if (chainStart - s.end > gapMin * MIN) break;
    chainStart = Math.min(chainStart, s.start);
  }
  return chainStart;
}

/** Minutes of continuous focus up to now (see focusRunStart). 0 when no session is running. */
export function continuousFocusMin(sessions: readonly FocusLike[], now: Date | number, gapMin: number = RULES.panel.focusGapMin): number {
  const start = focusRunStart(sessions, gapMin);
  if (start === null) return 0;
  const t = typeof now === 'number' ? now : now.getTime();
  return Math.max(0, Math.floor((t - start) / MIN));
}

/** Break reminder after `breakMin` of continuous focus. Only ever a suggestion. */
export function breakStatus(continuousMin: number, breakMin: number): { due: boolean; inMin: number } {
  if (breakMin <= 0) return { due: false, inMin: 0 };
  return { due: continuousMin >= breakMin, inMin: Math.max(0, breakMin - continuousMin) };
}

/** Box order for picking what to do next: Do first, Plan it, Quick hit, Park it. */
const NEXT_ORDER: readonly Quadrant[] = [1, 2, 3, 4];

/** Open tasks of one list, most important first (box order, then due date / manual order). With `today`, without leftovers. */
export function tasksInNextOrder<T extends TaskLike>(tasks: readonly T[], list: TaskList, today?: string): T[] {
  const open = tasks.filter((t) => !t.deleted_at && t.status === 'open' && t.list === list && !(today && isLeftover(t, today)));
  return NEXT_ORDER.flatMap((q) => sortBoxTasks(open.filter((t) => t.quadrant === q)));
}

/** The task you chose as NOW, on the panel and on Today. Synced in settings (profiles). */
export interface NowPin {
  taskId: string;
  /** When it was pinned (ISO). */
  at: string;
}

/**
 * The pinned task, while it is still open. Once it is done, parked or deleted the pin no longer
 * applies and NOW falls back to the usual order (top Do first task).
 */
export function pinnedTask<T extends TaskLike>(pin: NowPin | null | undefined, tasks: readonly T[]): T | null {
  if (!pin) return null;
  const t = tasks.find((x) => x.id === pin.taskId);
  return t && !t.deleted_at && t.status === 'open' ? t : null;
}

/**
 * What Today shows as NOW: the pinned task (its first open step, or the task itself when it has
 * none left), else the usual pick (the most important task with an open step).
 */
export function todayNow<T extends TaskLike & { title: string }, S extends StepLike>(
  tasks: readonly T[],
  steps: readonly S[],
  pin?: NowPin | null,
): { task: T; step: S | null; index: number; total: number; pinned: boolean } | null {
  const pinned = pinnedTask(pin, tasks);
  if (pinned) {
    const list = orderedSteps(steps, pinned.id);
    const index = list.findIndex((s) => !s.done);
    return { task: pinned, step: index >= 0 ? list[index] : null, index, total: list.length, pinned: true };
  }
  const usual = nowStepTask(tasks, steps);
  return usual ? { ...usual, pinned: false } : null;
}

/**
 * "What else" on the pop-up: open tasks, the current list first, each in box order (Do first
 * first), with the first open step of each. Leftovers come last. Capped so the list stays short.
 */
export function switchChoices<T extends TaskLike & { title: string }, S extends StepLike>(
  tasks: readonly T[],
  steps: readonly S[],
  firstList: TaskList,
  max: number = RULES.panel.switchMax,
  today?: string,
): { task: T; step: S | null }[] {
  const other: TaskList = firstList === 'work' ? 'personal' : 'work';
  return [...tasksInNextOrder(tasks, firstList, today), ...tasksInNextOrder(tasks, other, today), ...(today ? leftovers(tasks, today) : [])]
    .slice(0, max)
    .map((task) => ({ task, step: orderedSteps(steps, task.id).find((s) => !s.done) ?? null }));
}

/* ---- The window of the pop-up ---- */

/** What the window shows: all of it, the strip (with something the mentor says), or their card with so many rows of buttons. */
export type PanelShow = { kind: 'open' } | { kind: 'strip'; talk: boolean } | { kind: 'card'; rows: 0 | 1 | 2 | 3 };

export interface PanelBox {
  width: number;
  height: number;
  /** So much of the height is above the strip, which stays where it is. */
  above: number;
}
/** Room for the shadow under the strip and the cards. */
const SHADOW = 16;
const TALK = 156;
/**
 * The first guess of how big the window is, in logical px. The strip and the cards are then laid out
 * out of sight and measured before they are shown (app/panel/usePanelWindow.ts). Only the open pop-up
 * always has this size; it is also in src-tauri (tauri.conf.json, lib.rs).
 */
export function panelBox(s: PanelShow): PanelBox {
  const box = (height: number, above = 0): PanelBox => ({ width: 390, height, above });
  if (s.kind === 'open') return box(622);
  if (s.kind === 'strip') return s.talk ? box(76 + SHADOW + TALK, TALK) : box(76 + SHADOW);
  return box([98, 156, 208, 260][s.rows] + SHADOW);
}
export const sameBox = (a: PanelBox, b: PanelBox): boolean => a.height === b.height && a.width === b.width;

export type PanelStep = 'resize' | 'draw';
/**
 * From one thing to the next, with one change of size at most: a bigger window first and then what
 * is in it; something smaller is drawn first, and then the window shrinks around it.
 */
export function windowSteps(from: PanelBox, to: PanelBox): PanelStep[] {
  if (sameBox(from, to)) return ['draw'];
  return to.height > from.height ? ['resize', 'draw'] : ['draw', 'resize'];
}

/** Milliseconds left on a running timer; negative once it is over. */
export const endedMsLeft = (startedAt: string, plannedMin: number, now: Date | number): number => Date.parse(startedAt) + plannedMin * 60_000 - Number(now);

/**
 * What the ring shows. With "Start with two minutes" (rules/tries.ts) those come first, then the rest of
 * the round by itself: one clock for the app, two for him.
 */
export function ringLeft(startedAt: string | null, planned: number, first: number | null, now: Date | number): { left: number; of: number } {
  const all = planned * 60_000;
  const part = first && first < planned ? first * 60_000 : 0;
  const left = startedAt ? Math.max(0, endedMsLeft(startedAt, planned, now)) : all;
  if (part && all - left < part) return { left: part - (all - left), of: part };
  return { left, of: all - part };
}

/** How long something has run: "0:25", "1:05". */
export const upTime = (ms: number): string => `${Math.floor(ms / 3_600_000)}:${String(Math.floor(ms / 60_000) % 60).padStart(2, '0')}`;

/** "17:04" */
export function mmss(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

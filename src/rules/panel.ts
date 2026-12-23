import { RULES, type Quadrant } from './config';
import { istClock } from './day';
import { isWorkDay, until, wakingDay } from './myDay';
import type { HabitId } from './habits';
import { nowStepTask, orderedSteps, type StepLike } from './steps';
import { isLeftover, leftovers, sortBoxTasks, type TaskLike, type TaskList } from './tasks';

/**
 * Pure logic for the desktop floating panel and its nudges (Phase 3): what NOW is, the work-day
 * bar, the break reminder, quiet hours and the nudge caps. All clock times are India time.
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

export type NudgeStyleId = keyof typeof RULES.nudges.maxPerDay;

export interface NudgeCheck {
  now: Date | number;
  style: NudgeStyleId;
  /** Times (ISO) of nudges already sent today (the app day). */
  sentToday: readonly string[];
  quiet: { start: string; end: string };
  /** "Pause nudges 1 h" from the tray: no nudges until this moment. */
  pausedUntil?: number | null;
}

/** May a nudge go out now? Outside quiet hours, not paused, under the daily cap, 90+ min since the last. */
export function nudgeAllowed(c: NudgeCheck): boolean {
  const t = typeof c.now === 'number' ? c.now : c.now.getTime();
  if (c.pausedUntil && t < c.pausedUntil) return false;
  if (isQuietHours(t, c.quiet)) return false;
  if (c.sentToday.length >= RULES.nudges.maxPerDay[c.style]) return false;
  const last = Math.max(...c.sentToday.map((s) => Date.parse(s)), -Infinity);
  return t - last >= RULES.nudges.minGapMin * MIN;
}

/** Order the habits are suggested in on the panel (manual ones first, walk last). */
export const PANEL_HABIT_ORDER: readonly HabitId[] = ['pushups', 'plank', 'read', 'walk'];

/** Box order for picking what to do next: Do first, Plan it, Quick hit, Park it. */
const NEXT_ORDER: readonly Quadrant[] = [1, 2, 3, 4];

export type PanelNow<T, S> =
  | { kind: 'task'; task: T; step: S | null; stepIndex: number; stepTotal: number }
  | { kind: 'habit'; habit: HabitId };

export interface PanelPlan<T, S> {
  now: PanelNow<T, S> | null;
  upNext: T[];
  /** Which list the panel is drawing from right now. */
  list: TaskList;
  /** NOW is the task you picked (not the usual order). */
  pinned: boolean;
}

/** Open tasks of one list, most important first (box order, then due date / manual order). With `today`, without leftovers. */
export function tasksInNextOrder<T extends TaskLike>(tasks: readonly T[], list: TaskList, today?: string): T[] {
  const open = tasks.filter((t) => !t.deleted_at && t.status === 'open' && t.list === list && !(today && isLeftover(t, today)));
  return NEXT_ORDER.flatMap((q) => sortBoxTasks(open.filter((t) => t.quadrant === q)));
}

/**
 * The panel's NOW item and Up next. During work hours: the top work task (with its first open
 * step), falling back to the first open habit. Outside work hours: the first open habit, then the
 * top personal task. Up next: the following tasks of the same list.
 */
export function panelPlan<T extends TaskLike & { title: string }, S extends StepLike>(input: {
  tasks: readonly T[];
  steps: readonly S[];
  habitsDone: Record<HabitId, boolean>;
  now: Date | number;
  workHours: WorkHours;
  upNextCount?: number;
  /** The task you chose as NOW (settings.nowPin), if any. */
  pin?: NowPin | null;
  /** The task a focus timer is running on: that is what you are doing, whatever the hour. */
  focusTaskId?: string | null;
  today?: string;
}): PanelPlan<T, S> {
  const count = input.upNextCount ?? RULES.panel.upNextCount;
  const asTask = (task: T): PanelNow<T, S> => {
    const steps = orderedSteps(input.steps, task.id);
    const stepIndex = steps.findIndex((s) => !s.done);
    return { kind: 'task', task, step: stepIndex >= 0 ? steps[stepIndex] : null, stepIndex, stepTotal: steps.length };
  };
  // A running timer, then your pick, wins over work hours and habits; Up next is the rest of its list, in the usual order.
  const pinned = pinnedTask(input.pin, input.tasks);
  const chosen = input.tasks.find((t) => t.id === input.focusTaskId && t.status === 'open' && !t.deleted_at) ?? pinned;
  if (chosen) {
    const rest = tasksInNextOrder(input.tasks, chosen.list, input.today).filter((t) => t.id !== chosen.id);
    return { now: asTask(chosen), upNext: rest.slice(0, count), list: chosen.list, pinned: chosen === pinned };
  }
  const during = workDay(input.now, input.workHours).phase === 'during';
  const list: TaskList = during ? 'work' : 'personal';
  const ordered = tasksInNextOrder(input.tasks, list, input.today);
  const habit = PANEL_HABIT_ORDER.find((h) => !input.habitsDone[h]);
  let now: PanelNow<T, S> | null = null;
  if (during && ordered[0]) now = asTask(ordered[0]);
  else if (habit) now = { kind: 'habit', habit };
  else if (ordered[0]) now = asTask(ordered[0]);
  const rest = now?.kind === 'task' ? ordered.slice(1) : ordered;
  return { now, upNext: rest.slice(0, count), list, pinned: false };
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
 * The panel's Switch list: open tasks, the current list first, each in box order (Do first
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

/** The panel window's largest open size and its one-line size (logical px). */
export const PANEL_SIZE = {
  expanded: { width: 360, height: 640 },
  pill: { width: 360, height: 56 },
} as const;

/** How tall the open panel is for what it shows (logical px), up to its largest size. */
export function panelHeight(p: { item: boolean; steps: number; more: boolean; next: number; message: boolean; buttons: boolean; open: boolean }): number {
  if (p.open) return PANEL_SIZE.expanded.height;
  const px = 150 + 12 + (p.item ? 186 : 44) + p.steps * 36 + (p.more ? 32 : 0) + (p.steps ? 8 : 0) + p.next * 52 + (p.message ? 76 : 0) + (p.buttons ? 32 : 0) + 56 + 30;
  return Math.min(PANEL_SIZE.expanded.height, px);
}

/**
 * The two next things: what has a time today comes first (from any list, plans and dates too), then
 * the rest of the list you are on.
 */
export function panelNext<T extends { id: string; title: string }>(later: readonly { id: string; title: string; time: string | null; task: T | null }[], upNext: readonly T[], nowId: string | null, count = 2): { id: string; title: string; time: string | null; task: T | null }[] {
  const timed = later.filter((s) => s.id !== nowId);
  const rest = upNext.filter((t) => t.id !== nowId && !timed.some((s) => s.id === t.id)).map((t) => ({ id: t.id, title: t.title, time: null, task: t }));
  return [...timed, ...rest].slice(0, count);
}

/**
 * The NOW task's steps as the panel lists them (Phase 4b): in order, done ones included so you
 * see progress, at most `max` shown; `more` is how many are left out.
 */
export function panelSteps<S extends StepLike>(steps: readonly S[], taskId: string, max: number = RULES.panel.stepsShown): { shown: S[]; done: number; total: number; more: number } {
  const all = orderedSteps(steps, taskId);
  const done = all.filter((s) => s.done).length;
  if (all.length <= max) return { shown: all, done, total: all.length, more: 0 };
  // Keep the first open step in view: start the window a step before it when the list is long.
  const open = all.findIndex((s) => !s.done);
  const firstOpen = open < 0 ? all.length - 1 : open;
  const start = Math.min(Math.max(0, firstOpen - 1), all.length - max);
  return { shown: all.slice(start, start + max), done, total: all.length, more: all.length - max };
}

export type PanelMode = keyof typeof PANEL_SIZE;

export type PanelStep =
  | { kind: 'resize'; width: number; height: number }
  | { kind: 'mode'; mode: PanelMode }
  | { kind: 'focusCapture' };

/**
 * What to do, in order, to move the panel from one mode to another. At most one resize per
 * change, and never an in-between size: growing resizes the window first and then draws the
 * bigger view; shrinking draws the pill first and then shrinks the window. `capture` (Ctrl+Shift+
 * Space) always ends expanded with the brain dump focused.
 */
export function panelTransition(from: PanelMode, to: PanelMode, opts: { capture?: boolean } = {}): PanelStep[] {
  const target: PanelMode = opts.capture ? 'expanded' : to;
  const steps: PanelStep[] = [];
  if (from !== target) {
    const resize: PanelStep = { kind: 'resize', ...PANEL_SIZE[target] };
    const mode: PanelStep = { kind: 'mode', mode: target };
    steps.push(...(target === 'expanded' ? [resize, mode] : [mode, resize]));
  }
  if (opts.capture) steps.push({ kind: 'focusCapture' });
  return steps;
}

/** Milliseconds left on a running timer; negative once it is over. */
export const endedMsLeft = (startedAt: string, plannedMin: number, now: Date | number): number => Date.parse(startedAt) + plannedMin * 60_000 - Number(now);

/** "17:04" */
export function mmss(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

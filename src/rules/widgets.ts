import { CAST } from '../characters/cast';
import type { WidgetPalette } from '../theme/widgetPalette';
import { fill, type ThemeId, type Vocabulary } from '../theme/vocabulary';
import { coupleWidgets, type CoupleWidgets } from './coupleWidgets';
import { istClock } from './day';
import { habitCompletion, HABITS, type HabitId, type HabitState, type HabitTargets } from './habits';
import { levelProgress } from './levels';
import { isQuietHours, pinnedTask, tasksInNextOrder, todayNow } from './panel';
import { firstOpenStep, type StepLike } from './steps';
import { playProgress } from './media';
import type { TaskLike } from './tasks';
import { weekDays } from './time';

/**
 * The Android home-screen widgets (Phase 5) are drawn by Glance from one JSON snapshot that the
 * app writes whenever its data changes (src/platform/widgets.ts → WidgetBridge). This file builds
 * that snapshot. It is pure: every word, colour and number is worked out here, so the Kotlin side
 * only lays things out.
 */

export const WIDGET_SNAPSHOT_VERSION = 1;

/** Poses the widgets can show (pre-rendered PNGs: scripts/widget-art.mjs). */
export const WIDGET_POSES = ['idle', 'wave', 'cheer', 'sleep'] as const;
export type WidgetPose = (typeof WIDGET_POSES)[number];

/** Something a widget can show with a Done button (or a link when it can't be ticked there). */
export interface WidgetItem {
  kind: 'habit' | 'task' | 'open';
  /** Habit id (pushups, plank), task id, or for 'open' the route to open. */
  id: string;
  title: string;
  sub: string;
  /** Small label above the title ("Up next, Do first"). */
  eyebrow: string;
}

export interface WidgetHabit {
  id: HabitId;
  label: string;
  done: boolean;
  /** 0..1, for the ring. */
  progress: number;
}

export type WeekMark = 'full' | 'kept' | 'missed' | 'open' | 'future';

/**
 * A book or game card. cover: the file name the phone saves the cover under (the widget can't
 * load a web image); coverUrl: where the phone downloads it from. Both null without a cover.
 */
export interface WidgetMedia {
  label: string;
  title: string;
  line: string;
  progress: number;
  cover: string | null;
  coverUrl: string | null;
}

/** A short, stable file name for a cover URL: cover-<base36 hash>.png. */
export function coverFile(url: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < url.length; i++) {
    h ^= url.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `cover-${h.toString(36)}.png`;
}

function coverFields(url: string | null | undefined): { cover: string | null; coverUrl: string | null } {
  // Only https covers (Open Library, IGDB); anything else shows a plain cover.
  return url && url.startsWith('https://') ? { cover: coverFile(url), coverUrl: url } : { cover: null, coverUrl: null };
}

export interface WidgetSnapshot {
  v: number;
  updatedAt: string;
  day: string;
  theme: ThemeId;
  look: 'soft' | 'sharp';
  palette: WidgetPalette;
  /** The theme's character (the couple waits for Phase 7) and its pose right now. */
  character: { id: string; pose: WidgetPose };
  /** A few lines; the widget shows one per 15 minutes. */
  lines: string[];
  date: string;
  streak: number;
  streakLabel: string;
  money: string;
  level: number;
  levelLabel: string;
  xpProgress: number;
  xpLine: string;
  habits: WidgetHabit[];
  habitsDone: number;
  habitsLine: string;
  steps: number;
  stepsTarget: number;
  stepsLine: string;
  now: WidgetItem | null;
  upNext: WidgetItem[];
  doFirst: { label: string; line: string };
  book: WidgetMedia | null;
  game: WidgetMedia | null;
  week: { label: string; mark: WeekMark; today: boolean }[];
  timer: { endsAt: number; title: string; label: string; sessionId: string } | null;
  /** The special-day widgets (Phase 7): the theme's couple and what the day holds. */
  couple: CoupleWidgets & { theme: ThemeId; partner: string };
  words: {
    done: string;
    later: string;
    stop: string;
    startFocus: string;
    idle: string;
    yourDay: string;
    habitsTitle: string;
    thisWeek: string;
    todayOf: string;
    weekNote: string;
    upNextLabel: string;
    upNextOf: string;
    brainDump: string;
    dumpLine: string;
    tapToLog: string;
    ofTarget: string;
    focusLeft: string;
    allClear: string;
    /** For the background steps update on the widget: '{n} steps to go' and the done line. */
    stepsToGo: string;
    stepsDone: string;
  };
}

export interface WidgetInput {
  theme: ThemeId;
  look: 'soft' | 'sharp';
  palette: WidgetPalette;
  v: Vocabulary;
  now: Date;
  day: string;
  targets: HabitTargets;
  quietHours: { start: string; end: string };
  nowPin?: { taskId: string; at: string } | null;
  habits: HabitState & { steps_source?: 'health_connect' | 'manual' };
  streak: number;
  xp: number;
  pts: number;
  tasks: readonly (TaskLike & { title: string })[];
  steps: readonly StepLike[];
  book: { title: string; current_page: number; pages_total: number | null; cover_url?: string | null } | null;
  game: { title: string; hours_logged: number; hltb_main_hours: number | null; est_hours: number | null; cover_url?: string | null } | null;
  /** Settled days (status other than open), any range; the week strip picks this week's. */
  records: readonly { day: string; status: string }[];
  focus: { id: string; started_at: string; planned_min: number; title: string } | null;
  lines: { morning: readonly string[]; nudge: readonly string[]; full: readonly string[]; quiet: readonly string[] };
  /** Special days and the partner's name (Phase 7). */
  special?: { days: Parameters<typeof coupleWidgets>[0]; partner: string };
}

const DATE = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short' });
const n = (x: number) => x.toLocaleString('en-IN');
const clamp01 = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);

/** Habits a widget can tick by itself (steps come from the watch; pages are counted in the app). */
export const WIDGET_TICKABLE: readonly HabitId[] = ['pushups', 'plank'];

export function widgetPose(input: { now: Date; quietHours: { start: string; end: string }; habitsDone: number }): WidgetPose {
  if (isQuietHours(input.now, input.quietHours)) return 'sleep';
  if (input.habitsDone >= 4) return 'cheer';
  if (input.habitsDone === 0 && istClock(input.now).hour < 12) return 'wave';
  return 'idle';
}

function habitItems(i: WidgetInput, done: Record<HabitId, boolean>): WidgetItem[] {
  const out: WidgetItem[] = [];
  for (const h of ['pushups', 'plank'] as const) {
    if (!done[h]) out.push({ kind: 'habit', id: h, title: i.v.habitShort[h], sub: i.v.habits, eyebrow: '' });
  }
  if (!done.read) {
    const left = Math.max(0, i.targets.pages - i.habits.pages_read);
    out.push({ kind: 'open', id: 'books', title: i.v.habitShort.read, sub: fill(i.v.books.habitLeft, { n: left }), eyebrow: '' });
  }
  return out;
}

function taskItem(i: WidgetInput, t: TaskLike & { title: string }): WidgetItem {
  const step = firstOpenStep(i.steps, t.id);
  return {
    kind: 'task',
    id: t.id,
    title: t.title,
    sub: step ? `${i.v.nextStep}: ${step.title}${step.est_min ? `, ${step.est_min} min` : ''}` : i.v.boxes[t.quadrant - 1],
    eyebrow: '',
  };
}

/** Up to four things to do next: the NOW task first, then open habits and the next tasks. */
export function widgetQueue(i: WidgetInput): WidgetItem[] {
  const done = habitCompletion(i.habits, i.targets);
  const open = i.tasks.filter((t) => t.status === 'open' && !t.deleted_at);
  const now = todayNow(open, i.steps, i.nowPin);
  const tasks: WidgetItem[] = [];
  const seen = new Set<string>();
  const push = (t: TaskLike & { title: string }) => {
    if (seen.has(t.id)) return;
    seen.add(t.id);
    tasks.push(taskItem(i, t));
  };
  if (now) push(now.task);
  const pinned = pinnedTask(i.nowPin, open);
  const list = pinned?.list ?? 'work';
  for (const t of tasksInNextOrder(open, list)) push(t);
  for (const t of tasksInNextOrder(open, list === 'work' ? 'personal' : 'work')) push(t);
  const habits = habitItems(i, done);
  // The NOW task leads; habits come right after it so they're never buried.
  const queue = [...tasks.slice(0, 1), ...habits, ...tasks.slice(1)].slice(0, 4);
  return queue.map((x) => ({
    ...x,
    eyebrow: x.kind === 'task' ? fill(i.v.nowFrom, { box: i.v.boxes[(open.find((t) => t.id === x.id)?.quadrant ?? 1) - 1] }) : i.v.habits,
  }));
}

function weekStrip(i: WidgetInput): WidgetSnapshot['week'] {
  const byDay = new Map(i.records.map((r) => [r.day, r.status]));
  const todayDone = Object.values(habitCompletion(i.habits, i.targets)).filter(Boolean).length;
  const letters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return weekDays(i.day).map((d, k) => {
    let mark: WeekMark;
    if (d > i.day) mark = 'future';
    else if (d === i.day) mark = todayDone >= 4 ? 'full' : todayDone >= 3 ? 'kept' : 'open';
    else {
      const s = byDay.get(d);
      mark = s === 'full' ? 'full' : s === 'done' || s === 'frozen' || s === 'repaired' ? 'kept' : 'missed';
    }
    return { label: letters[k], mark, today: d === i.day };
  });
}

/** The lines the widgets rotate through, filled in ({streak}, {task}). */
export function widgetLines(i: WidgetInput, pose: WidgetPose, next: WidgetItem | null): string[] {
  const source = pose === 'sleep' ? i.lines.quiet : pose === 'cheer' ? i.lines.full : pose === 'wave' ? [...i.lines.morning, ...i.lines.nudge] : i.lines.nudge;
  const task = next?.title ?? i.v.habitShort.pushups;
  const out = source.map((l) => fill(l, { streak: i.streak, task, n: i.streak }));
  return out.length ? out.slice(0, 8) : [i.v.ruleLine];
}

export function buildWidgetSnapshot(i: WidgetInput): WidgetSnapshot {
  const v = i.v;
  const w = v.widgets;
  const done = habitCompletion(i.habits, i.targets);
  const habitsDone = HABITS.filter((h) => done[h]).length;
  const pose = widgetPose({ now: i.now, quietHours: i.quietHours, habitsDone });
  const queue = widgetQueue(i);
  const level = levelProgress(i.xp);
  const open = i.tasks.filter((t) => t.status === 'open' && !t.deleted_at);
  const doFirst = tasksInNextOrder(open, 'work').filter((t) => t.quadrant === 1);
  const doFirstAll = i.tasks.filter((t) => t.quadrant === 1 && t.list === 'work' && !t.deleted_at && t.status !== 'parked');
  const stepsLeft = Math.max(0, i.targets.steps - i.habits.steps);
  const gameHours = i.game ? (i.game.hltb_main_hours ?? i.game.est_hours ?? 0) : 0;
  const focusEnds = i.focus ? new Date(i.focus.started_at).getTime() + i.focus.planned_min * 60_000 : 0;
  const cast = CAST[i.theme];

  return {
    v: WIDGET_SNAPSHOT_VERSION,
    updatedAt: i.now.toISOString(),
    day: i.day,
    theme: i.theme,
    look: i.look,
    palette: i.palette,
    character: { id: cast.companion, pose },
    lines: widgetLines(i, pose, queue[0] ?? null),
    date: DATE.format(i.now).replace(',', ''),
    streak: i.streak,
    streakLabel: v.streakDays,
    money: fill(v.pointsAmount, { n: n(i.pts) }),
    level: level.level,
    levelLabel: `${v.level} ${level.level}`,
    xpProgress: clamp01(level.needed ? level.into / level.needed : 1),
    xpLine: fill(w.xpToNext, { n: n(Math.max(0, level.needed - level.into)), next: level.level + 1 }),
    habits: HABITS.map((h) => ({
      id: h,
      label: v.habitShort[h],
      done: done[h],
      progress: done[h] ? 1 : h === 'walk' ? clamp01(i.habits.steps / i.targets.steps) : h === 'read' ? clamp01(i.habits.pages_read / i.targets.pages) : 0,
    })),
    habitsDone,
    habitsLine: fill(w.todayOf, { n: habitsDone }),
    steps: i.habits.steps,
    stepsTarget: i.targets.steps,
    stepsLine: stepsLeft > 0 ? fill(w.stepsToGo, { n: n(stepsLeft) }) : w.stepsDone,
    now: queue[0] ?? null,
    upNext: queue,
    doFirst: {
      label: v.boxes[0],
      line: doFirst.length ? fill(w.openSome, { n: doFirst.length, total: doFirstAll.length, title: doFirst[0].title }) : w.allClear,
    },
    book: i.book
      ? {
          label: w.reading,
          title: i.book.title,
          line: i.book.pages_total ? `p. ${n(i.book.current_page)} of ${n(i.book.pages_total)}` : `p. ${n(i.book.current_page)}`,
          progress: clamp01(i.book.pages_total ? i.book.current_page / i.book.pages_total : 0),
          ...coverFields(i.book.cover_url),
        }
      : null,
    game: i.game
      ? {
          label: w.playing,
          title: i.game.title,
          line: playProgress(i.game.hours_logged, gameHours).line,
          progress: playProgress(i.game.hours_logged, gameHours).pct,
          ...coverFields(i.game.cover_url),
        }
      : null,
    week: weekStrip(i),
    couple: { ...coupleWidgets(i.special?.days ?? [], i.day, i.now, i.special?.partner ?? 'Coony'), theme: i.theme, partner: i.special?.partner ?? 'Coony' },
    timer: i.focus && focusEnds > i.now.getTime() ? { endsAt: focusEnds, title: i.focus.title, label: w.focusRun, sessionId: i.focus.id } : null,
    words: {
      done: v.doneState,
      later: w.later,
      stop: w.stop,
      startFocus: v.startFocus,
      idle: w.idle,
      yourDay: w.yourDay,
      habitsTitle: v.ringsTitle,
      thisWeek: w.thisWeek,
      todayOf: fill(w.todayOf, { n: habitsDone }),
      weekNote: w.weekNote,
      upNextLabel: w.upNextLabel,
      upNextOf: w.upNextOf,
      brainDump: v.brainDump,
      dumpLine: w.dumpLine,
      tapToLog: w.tapToLog,
      ofTarget: fill(w.ofTarget, { n: i.targets.steps >= 1000 ? `${Math.round(i.targets.steps / 1000)}k` : n(i.targets.steps) }),
      focusLeft: w.focusLeft,
      stepsToGo: w.stepsToGo,
      stepsDone: w.stepsDone,
      allClear: w.allClear,
    },
  };
}

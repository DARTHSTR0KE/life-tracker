import type { WidgetPalette } from '../theme/widgetPalette';
import type { ThemeId, Vocabulary } from '../theme/vocabulary';
import { addDays, dayFrom, dayStart, istClock, minuteOfDay, type DayRule } from './day';
import type { CalEvent, EventPlan } from './calendar';
import { dayOff, shortName } from './planTime';
import type { MyDay } from './myDay';
import type { EveningDay } from './evening';
import { habitCompletion, HABITS, type HabitId, type HabitState, type HabitTargets } from './habits';
import type { Note, WatchAsk, WatchClock } from './notes';
import { partOfDay, spell } from './deck';
import { dayRoute, minutesLeft, type RouteTask } from './route';
import { officialDay } from './specialDays';
import { isMeeting } from './meetings';
import type { Lunches } from './lunch';
import { isLunch } from './scene';
import type { RemotePart } from './remote';
import { orderedSteps, type StepLike } from './steps';
import type { LightMode } from './sun';
import { BUSY, buildWatchPart, type Ended, type WatchPart } from './watch';
import { watchNow } from './watchNow';
import { nextPlanMoments, sceneMoments, type NextPlanMoment, type SceneAhead, type SceneMoment, type WidgetDay } from './widgetMoments';
import { time12 } from './clock12';

/**
 * The Android home-screen widgets (docs/DESIGN.md "Widgets") are drawn from one JSON snapshot
 * that the app writes whenever its data changes (src/platform/widgets.ts → WidgetBridge). This
 * file builds that snapshot. It is pure: every word, colour and number is worked out here, so
 * the Kotlin side only picks what is due and lays it out.
 */
export const WIDGET_SNAPSHOT_VERSION = 3;

/** Habits a widget can tick by itself (steps come from the watch; pages are counted in the app). */
export const WIDGET_TICKABLE: readonly HabitId[] = ['pushups', 'plank'];

export interface WidgetHabit {
  id: HabitId;
  label: string;
  /** Under the dial: "2k", "Push-ups". */
  text: string;
  done: boolean;
  /** 0..1, for the ring. */
  progress: number;
}
export interface WidgetTask {
  id: string;
  title: string;
  /** Before its time: "Next, at 14:00", "Step 2 of 4, open the draft". */
  line: string;
  /** From then on it is "Now", and until then "Now, 38 min left". */
  from: number | null;
  until: number | null;
}
/** What one day has to do. The snapshot holds today and tomorrow, so nothing old shows after midnight. */
export interface WidgetTasks {
  day: string;
  /** The first few in order: a tick on the widget moves on to the next. */
  tasks: WidgetTask[];
  /** Said when there are none. */
  empty: { title: string; line: string };
}
export interface WidgetSnapshot {
  v: number;
  updatedAt: string;
  day: string;
  theme: ThemeId;
  palette: WidgetPalette;
  habits: WidgetHabit[];
  steps: number;
  stepsTarget: number;
  days: WidgetTasks[];
  /** What Ro does on the Now widget, from now on. */
  scene: SceneMoment[];
  /** The next plan, from now on. */
  next: NextPlanMoment[];
  /** The first day of "days together" (YYYY-MM-DD). */
  since: string | null;
  /** For the watch face (docs/FEATURE-WATCH-FACE.md). */
  watch: WatchPart;
  /** The evening reminders ahead: the phone puts the words together when one is due (Evening.kt). */
  evening: EveningDay[];
  /** The notes ahead (notes.ts); the phone rings at their time by itself (Notes.kt). */
  notes: NotePart;
  /** For the 15-minute job, which reads the calendar by itself. busy: the word instead of every title, or null. */
  calendar: { busy: string | null; skip: string[] };
  words: { stale: string; staleLine: string; noSince: string; noSinceLine: string };
  /** Made with "Only my own things" on: with the app closed the phone asks for the same kind (live/Live.kt). */
  onlyMine: boolean;
  /** "Show the running clock": the quiet card on the phone (ClockCard.kt), from `watch.clock`. */
  clockCard: boolean;
}

export interface NotePart {
  /** How many a day at most, and how many questions were asked today already, on any device. */
  max: number;
  asked: number;
  list: Note[];
}

export interface WidgetInput {
  theme: ThemeId;
  palette: WidgetPalette;
  v: Vocabulary;
  now: Date;
  day: string;
  rolloverMin?: DayRule;
  targets: HabitTargets;
  quietHours: { start: string; end: string };
  myDay?: MyDay | null;
  goodnightDay: string | null;
  nowPin?: { taskId: string } | null;
  habits: HabitState;
  tasks: readonly (RouteTask & { title: string })[];
  steps: readonly StepLike[];
  focus: { id: string; task_id: string | null; started_at: string; planned_min: number } | null;
  gameRunning: boolean;
  lastPagesAt: string | null;
  specialDays: readonly WidgetDay[];
  plans?: SceneAhead['plans'];
  /** From the phone's calendar: only their scene, while they are on. */
  events?: readonly EventPlan[];
  hideTitles?: boolean;
  /** "I was there". */
  there?: (e: CalEvent) => boolean;
  /** What he said is over (plans, events, lunch): not on the widgets any more. */
  gone?: ReadonlySet<string>;
  light?: LightMode;
  /** What else decides the picture: his lunch, nothing chosen yet, all of it done, a game or a book last. */
  lunch?: Lunches;
  unplanned?: boolean;
  allDone?: boolean;
  lastFun?: 'game' | 'read' | null;
  /** The same events, for the watch, and the ones that are a plan or task ("event@begin"). */
  calendar?: readonly CalEvent[];
  calendarSkip?: readonly string[];
  evening?: readonly EveningDay[];
  notes?: NotePart | null;
  /** The world of the watch, when it has its own; what it asks, and the clock that runs. */
  watchWorld?: ThemeId | null;
  watchAsks?: readonly WatchAsk[];
  watchClock?: WatchClock | null;
  /** What the watch needs to be a remote (remote.ts). */
  remote?: RemotePart | null;
  /** The clock of a book, a film or a walk: its picture and its end. */
  clock?: SceneAhead['clock'];
  round?: number;
  /** A date day or film ended by hand. */
  ended?: Ended | null;
  partner: string;
  /** "Only my own things" is on (rules/onlyMine.ts): the rows come without the two of them already. */
  onlyMine?: boolean;
  clockCard?: boolean;
}

const clamp01 = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);
const clockOf = (ms: number) => {
  const c = istClock(ms);
  return c.hour * 60 + c.minute;
};
/** 2000: "2k", 3540: "3.5k" (WidgetModel.shortSteps). */
export const shortSteps = (n: number): string => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1).replace('.0', '')}k` : String(n));

/** How many tasks a day carries: enough to tick a few in a row with the app closed. */
const QUEUE = 5;

function tasksOf(i: WidgetInput, day: string): WidgetTasks {
  const today = day === i.day;
  if (i.specialDays.some((d) => !d.deleted_at && d.kind === 'date_day' && d.date === day)) return { day, tasks: [], empty: { title: 'Day out', line: 'Work can wait today' } };
  const plan = dayOff(i.plans ?? [], today ? i.now : dayStart(day, i.rolloverMin), i.rolloverMin);
  if (plan) return { day, tasks: [], empty: { title: shortName(plan), line: 'The rest can wait' } };
  const from = dayFrom(day, i.rolloverMin);
  const nowMin = today ? clockOf(i.now.getTime()) : undefined;
  const r = dayRoute({ tasks: i.tasks, steps: i.steps, events: [], today: day, nowId: (today ? i.focus?.task_id : null) ?? i.nowPin?.taskId ?? null, doneToday: [], nowMin, from });
  const list = [r.now, ...r.whenever.map((s) => s.task), ...r.later.map((s) => s.task)].filter((t) => !!t).slice(0, QUEUE);
  const start = dayStart(day, i.rolloverMin).getTime();
  return {
    day,
    tasks: list.map((t): WidgetTask => {
      const f = today && i.focus?.task_id === t.id ? i.focus : null;
      if (f) return { id: t.id, title: t.title, line: 'Now', from: Date.parse(f.started_at), until: Date.parse(f.started_at) + f.planned_min * 60_000 };
      const steps = orderedSteps(i.steps, t.id);
      const done = steps.filter((s) => s.done).length;
      const len = t.estimate_min ?? minutesLeft(t, i.steps);
      const at = t.plan_day === day && t.plan_time ? start + (minuteOfDay(t.plan_time, from) - from) * 60_000 : null;
      const open = steps.find((s) => !s.done);
      const line = at !== null ? `Next, at ${time12(t.plan_time!)}` : open ? `Step ${done + 1} of ${steps.length}, ${open.title}` : steps.length ? 'All steps done' : len ? `Next, about ${spell(len)}` : 'Next';
      return { id: t.id, title: t.title, line, from: at, until: at !== null && len ? at + len * 60_000 : null };
    }),
    empty: today && i.allDone ? { title: `Free ${partOfDay(istClock(i.now).hour)}`, line: 'All done for today' } : { title: 'One small thing is enough', line: 'Nothing planned yet' },
  };
}

export function buildWidgetSnapshot(i: WidgetInput): WidgetSnapshot {
  const done = habitCompletion(i.habits, i.targets);
  const part: Record<HabitId, number> = { walk: i.habits.steps / i.targets.steps, pushups: 0, plank: 0, read: i.habits.pages_read / i.targets.pages };
  const official = officialDay(i.specialDays);
  const now = i.now.getTime();
  const shared = { now, rolloverMin: i.rolloverMin, myDay: i.myDay, specialDays: i.specialDays, partner: i.partner, light: i.light, onlyMine: i.onlyMine };
  const on = (p: object) => !('id' in p) || !i.gone?.has(p.id as string);
  const running = i.focus?.task_id ? (i.tasks.find((t) => t.id === i.focus!.task_id)?.title ?? '') : 'Reading';
  const ahead: SceneAhead = {
    ...shared,
    plans: [...(i.plans ?? []), ...(i.events ?? [])].filter(on),
    hideTitles: i.hideTitles,
    quiet: i.quietHours,
    goodnightDay: i.goodnightDay,
    clock: i.clock,
    focus: i.focus ? { title: running, ends: Date.parse(i.focus.started_at) + i.focus.planned_min * 60_000 } : null,
    gameRunning: i.gameRunning,
    lastPagesAt: i.lastPagesAt,
    lunch: i.lunch,
    lunchDays: new Set(i.tasks.filter((t) => t.plan_day && isLunch(t.title)).map((t) => t.plan_day!)),
    unplanned: i.unplanned,
    allDone: i.allDone,
    stepsMissing: !done.walk,
    lastFun: i.lastFun,
  };
  return {
    v: WIDGET_SNAPSHOT_VERSION,
    updatedAt: i.now.toISOString(),
    day: i.day,
    theme: i.theme,
    palette: i.palette,
    habits: HABITS.map((h) => ({ id: h, label: i.v.habitShort[h], text: h === 'walk' ? shortSteps(i.habits.steps) : i.v.habitShort[h], done: done[h], progress: done[h] ? 1 : clamp01(part[h]) })),
    steps: i.habits.steps,
    stepsTarget: i.targets.steps,
    days: [tasksOf(i, i.day), tasksOf(i, addDays(i.day, 1))],
    scene: sceneMoments(ahead),
    next: nextPlanMoments({ ...shared, plans: (i.plans ?? []).filter(on) }),
    since: official ? `${official.since_year}-${String(official.month).padStart(2, '0')}-${String(official.day).padStart(2, '0')}` : null,
    watch: buildWatchPart({ now: i.now, pictures: watchNow(ahead), day: i.day, rolloverMin: i.rolloverMin, myDay: i.myDay, theme: i.watchWorld ?? i.theme, asks: i.watchAsks, clock: i.watchClock, round: i.round, remote: i.remote, tasks: i.tasks, plans: i.plans ?? [], specialDays: i.specialDays, events: i.calendar, meetings: (i.events ?? []).filter((p) => on(p) && isMeeting(p.cal) && !i.there?.(p.cal)), hideTitles: i.hideTitles, ended: i.ended, partner: i.partner, onlyMine: i.onlyMine }),
    evening: [...(i.evening ?? [])],
    notes: i.notes ?? { max: 0, asked: 0, list: [] },
    calendar: { busy: i.hideTitles ? BUSY : null, skip: [...(i.calendarSkip ?? [])] },
    words: { stale: 'A new day', staleLine: 'Open the app to plan it', noSince: i.onlyMine ? 'Nothing planned yet' : 'The two of you', noSinceLine: 'Add a plan' },
    onlyMine: !!i.onlyMine,
    clockCard: i.clockCard ?? true,
  };
}

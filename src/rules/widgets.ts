import { coverLook } from '../scenes/coverLooks';
import type { WidgetPalette } from '../theme/widgetPalette';
import type { ThemeId, Vocabulary } from '../theme/vocabulary';
import { addDays, dayFrom, dayStart, istClock, minuteOfDay, type DayRule } from './day';
import type { CalEvent, EventPlan } from './calendar';
import { dayOff, shortName, type TimedPlan } from './planTime';
import type { MyDay } from './myDay';
import type { EveningDay } from './evening';
import { habitCompletion, HABITS, type HabitId, type HabitState, type HabitTargets } from './habits';
import { playProgress } from './media';
import { dayRoute, minToHm, type RouteTask } from './route';
import { officialDay } from './specialDays';
import { orderedSteps, type StepLike } from './steps';
import { BUSY, buildWatchPart, type Ended, type WatchPart } from './watch';
import { dateMoments, sceneMoments, type DateMoment, type SceneMoment, type WidgetDay } from './widgetMoments';

/**
 * The Android home-screen widgets (docs/DESIGN.md "Widgets") are drawn from one JSON snapshot
 * that the app writes whenever its data changes (src/platform/widgets.ts → WidgetBridge). This
 * file builds that snapshot. It is pure: every word, colour and number is worked out here, so
 * the Kotlin side only picks what is due and lays it out.
 */
export const WIDGET_SNAPSHOT_VERSION = 2;

/** Habits a widget can tick by itself (steps come from the watch; pages are counted in the app). */
export const WIDGET_TICKABLE: readonly HabitId[] = ['pushups', 'plank'];

export interface WidgetHabit {
  id: HabitId;
  label: string;
  /** In the ring: "6.2k", "60s". */
  text: string;
  done: boolean;
  /** 0..1, for the ring. */
  progress: number;
}
export interface WidgetTask {
  id: string;
  title: string;
  /** "Now, step 3 of 4". */
  line: string;
  /** The line is only true until then (a timer); after it, just "Now". */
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
/**
 * A book or game. cover: the file name the phone saves the cover under (the widget can't load a
 * web image); coverUrl: where the phone downloads it from. Both null without a cover: then the
 * drawn one (wcover_<look>).
 */
export interface WidgetMedia {
  title: string;
  line: string;
  progress: number;
  look: number;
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
function coverFields(title: string, url: string | null | undefined): Pick<WidgetMedia, 'look' | 'cover' | 'coverUrl'> {
  // Only https covers (Open Library, IGDB); anything else shows the drawn one.
  return { look: coverLook(title), ...(url && url.startsWith('https://') ? { cover: coverFile(url), coverUrl: url } : { cover: null, coverUrl: null }) };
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
  book: WidgetMedia | null;
  game: WidgetMedia | null;
  /** What Ro does on the Today widget, from now on. */
  scene: SceneMoment[];
  /** What the Date day widget says, from now on. */
  date: DateMoment[];
  /** The first day of "days together" (YYYY-MM-DD). */
  since: string | null;
  /** For the watch face (docs/FEATURE-WATCH-FACE.md). */
  watch: WatchPart;
  /** The evening reminders ahead: the phone puts the words together when one is due (Evening.kt). */
  evening: EveningDay[];
  /** For the 15-minute job, which reads the calendar by itself. busy: the word instead of every title, or null. */
  calendar: { busy: string | null; skip: string[] };
  words: { now: string; stale: string; staleLine: string; noBook: string; noGame: string; ask: string; noSince: string; noSinceLine: string };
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
  book: { title: string; current_page: number; pages_total: number | null; cover_url?: string | null } | null;
  game: { title: string; hours_logged: number; hltb_main_hours: number | null; est_hours: number | null; cover_url?: string | null } | null;
  focus: { id: string; task_id: string | null; started_at: string; planned_min: number } | null;
  gameRunning: boolean;
  lastPagesAt: string | null;
  specialDays: readonly WidgetDay[];
  plans?: readonly TimedPlan[];
  /** From the phone's calendar: only their scene, while they are on. */
  events?: readonly EventPlan[];
  hideTitles?: boolean;
  /** The same events, for the watch, and the ones that are a plan or task ("event@begin"). */
  calendar?: readonly CalEvent[];
  calendarSkip?: readonly string[];
  evening?: readonly EveningDay[];
  /** A date day or film ended by hand. */
  ended?: Ended | null;
  partner: string;
}

const clamp01 = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);
const clockOf = (ms: number) => {
  const c = istClock(ms);
  return c.hour * 60 + c.minute;
};
/** "6.2k" */
export const shortSteps = (n: number): string => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1)}k` : String(n));

/** How many tasks a day carries: enough to tick a few in a row with the app closed. */
const QUEUE = 5;

function tasksOf(i: WidgetInput, day: string): WidgetTasks {
  const today = day === i.day;
  if (i.specialDays.some((d) => !d.deleted_at && d.kind === 'date_day' && d.date === day)) return { day, tasks: [], empty: { title: 'Date day', line: 'Everything else can wait' } };
  const plan = dayOff(i.plans ?? [], today ? i.now : dayStart(day, i.rolloverMin), i.rolloverMin);
  if (plan) return { day, tasks: [], empty: { title: shortName(plan), line: 'The rest can wait' } };
  const from = dayFrom(day, i.rolloverMin);
  const nowMin = today ? clockOf(i.now.getTime()) : undefined;
  const r = dayRoute({ tasks: i.tasks, steps: i.steps, events: [], today: day, nowId: (today ? i.focus?.task_id : null) ?? i.nowPin?.taskId ?? null, doneToday: [], nowMin, from });
  const list = [r.now, ...r.whenever.map((s) => s.task), ...r.later.map((s) => s.task)].filter((t) => !!t).slice(0, QUEUE);
  return {
    day,
    tasks: list.map((t) => {
      const steps = orderedSteps(i.steps, t.id);
      const done = steps.filter((s) => s.done).length;
      const ends = today && i.focus?.task_id === t.id ? Date.parse(i.focus.started_at) + i.focus.planned_min * 60_000 : 0;
      const timer = ends > i.now.getTime();
      const planned = t.plan_day === day && t.plan_time && (nowMin === undefined || minuteOfDay(nowMin, from) < minuteOfDay(t.plan_time, from)) ? t.plan_time : null;
      const line = timer ? `Now, until ${minToHm(clockOf(ends))}` : planned ? `At ${planned}` : done < steps.length ? `Now, step ${done + 1} of ${steps.length}` : 'Now';
      return { id: t.id, title: t.title, line, until: timer ? ends : null };
    }),
    empty: today && i.tasks.some((t) => t.status === 'done' && t.completed_at && t.completed_at >= new Date(i.now.getTime() - 12 * 3_600_000).toISOString()) ? { title: 'All done for today', line: 'The evening is yours' } : { title: 'Nothing planned yet', line: 'Add something, or enjoy the walk' },
  };
}

export function buildWidgetSnapshot(i: WidgetInput): WidgetSnapshot {
  const done = habitCompletion(i.habits, i.targets);
  const text: Record<HabitId, string> = { walk: shortSteps(i.habits.steps), pushups: '', plank: '60s', read: `${i.habits.pages_read}p` };
  const part: Record<HabitId, number> = { walk: i.habits.steps / i.targets.steps, pushups: 0, plank: 0, read: i.habits.pages_read / i.targets.pages };
  const gameHours = i.game ? (i.game.hltb_main_hours ?? i.game.est_hours ?? 0) : 0;
  const official = officialDay(i.specialDays);
  const now = i.now.getTime();
  const shared = { now, rolloverMin: i.rolloverMin, myDay: i.myDay, specialDays: i.specialDays, plans: i.plans };
  return {
    v: WIDGET_SNAPSHOT_VERSION,
    updatedAt: i.now.toISOString(),
    day: i.day,
    theme: i.theme,
    palette: i.palette,
    habits: HABITS.map((h) => ({ id: h, label: i.v.habitShort[h], text: text[h], done: done[h], progress: done[h] ? 1 : clamp01(part[h]) })),
    steps: i.habits.steps,
    stepsTarget: i.targets.steps,
    days: [tasksOf(i, i.day), tasksOf(i, addDays(i.day, 1))],
    book: i.book ? { title: i.book.title, line: `Page ${i.book.current_page.toLocaleString('en-IN')}`, progress: clamp01(i.book.pages_total ? i.book.current_page / i.book.pages_total : 0), ...coverFields(i.book.title, i.book.cover_url) } : null,
    game: i.game ? { title: i.game.title, line: `${Number(i.game.hours_logged.toFixed(1))} hr${i.game.hours_logged === 1 ? '' : 's'}`, progress: playProgress(i.game.hours_logged, gameHours).pct, ...coverFields(i.game.title, i.game.cover_url) } : null,
    scene: sceneMoments({ ...shared, plans: [...(i.plans ?? []), ...(i.events ?? [])], hideTitles: i.hideTitles, quiet: i.quietHours, goodnightDay: i.goodnightDay, focusEndsAt: i.focus ? Date.parse(i.focus.started_at) + i.focus.planned_min * 60_000 : null, gameRunning: i.gameRunning, lastPagesAt: i.lastPagesAt }),
    date: dateMoments({ ...shared, partner: i.partner }),
    since: official ? `${official.since_year}-${String(official.month).padStart(2, '0')}-${String(official.day).padStart(2, '0')}` : null,
    watch: buildWatchPart({ now: i.now, day: i.day, rolloverMin: i.rolloverMin, myDay: i.myDay, theme: i.theme, tasks: i.tasks, plans: i.plans ?? [], specialDays: i.specialDays, events: i.calendar, hideTitles: i.hideTitles, ended: i.ended, partner: i.partner }),
    evening: [...(i.evening ?? [])],
    calendar: { busy: i.hideTitles ? BUSY : null, skip: [...(i.calendarSkip ?? [])] },
    words: { now: 'Now', stale: 'A new day', staleLine: 'Open the app to plan it', noBook: 'No book yet', noGame: 'No game yet', ask: 'Free on Sunday?', noSince: 'The two of you', noSinceLine: 'Pick a date day' },
  };
}

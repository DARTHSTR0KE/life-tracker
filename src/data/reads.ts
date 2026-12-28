// The reads almost every screen starts with. Each keeps its last answer, so a screen opens with
// what is known instead of an empty list that fills a moment later. Read once before the app is
// drawn (warmUp), they are right from the first picture.
import { dayKey } from '../rules/day';
import { habitsDoneCount } from '../rules/habits';
import { eveningOf } from '../rules/myDay';
import { streakView } from '../rules/streak';
import { choiceOf, targetArgs, targetsFrom, targetsOn, type TargetArgs } from './targets';
import { now } from './base';
import { namelessPlan } from '../rules/planKinds';
import { db, ME } from './db';
import { CALENDARS, type CalendarState } from './calendarState';
import { ruleOf, withDefaults } from './settings';

const added = <T extends { created_at: string }>(rows: T[]) => rows.sort((a, b) => a.created_at.localeCompare(b.created_at));
const alive = <T extends { deleted_at?: string | null }>(r: T) => !r.deleted_at;

const reads = {
  settings: async () => withDefaults((await db.profiles.get(ME))?.settings),
  tasks: async () => added(await db.tasks.filter(alive).toArray()),
  steps: () => db.task_steps.filter(alive).toArray(),
  notes: async () => added(await db.brain_dump.filter((n) => !n.deleted_at && !n.sorted_at).toArray()),
  rewards: async () => (await db.rewards.filter(alive).toArray()).sort((a, b) => a.cost - b.cost),
  achievements: () => db.achievements.toArray(),
  books: () => db.books.filter(alive).toArray(),
  series: async () => added(await db.series.filter(alive).toArray()),
  currentBook: () => db.books.where('status').equals('reading').filter(alive).first(),
  games: () => db.games.filter(alive).toArray(),
  session: () => db.game_sessions.filter((s) => !s.deleted_at && !s.ended_at).first(),
  specialDays: () => db.special_days.filter(alive).toArray(),
  plans: async () => (await db.plans.filter(alive).toArray()).map(namelessPlan),
  events: () => db.calendar_events.orderBy('starts_at').toArray(),
  calendars: async () => ((await db.meta.get(CALENDARS))?.value ?? null) as CalendarState | null,
  partnerNotes: async () => added(await db.partner_notes.filter(alive).toArray()),
  secrets: () => db.secrets.toArray(),
  /** When a clock was last started. */
  lastStart: async () => (await db.focus_sessions.filter(alive).toArray()).map((f) => f.started_at).sort().at(-1) ?? null,
  focus: async () => {
    const f = await db.focus_sessions.filter((s) => s.actual_min === null && !s.deleted_at).first();
    if (!f) return null;
    const task = f.task_id ? await db.tasks.get(f.task_id) : undefined;
    return { ...f, title: task?.title ?? 'Focus' };
  },
  balances: async () => {
    let xp = 0;
    let pts = 0;
    let weekPts = 0;
    const weekAgo = new Date(now().getTime() - 7 * 86_400_000).toISOString();
    await db.ledger.each((r) => {
      xp += r.xp_delta;
      pts += r.pts_delta;
      if (r.ts >= weekAgo && r.pts_delta > 0) weekPts += r.pts_delta;
    });
    return { xp, pts, weekPts };
  },
  habitDay: (day: string) => db.habit_days.where('day').equals(day).first(),
  /** `night`: yesterday, while he is still up (rules/myDay.ts lastNight), else ''. */
  /** What a day asks for: his targets, or half of them after a break. */
  targets: (day: string, ...args: TargetArgs) => targetsOn(day, choiceOf(args)),
  streak: async (day: string, steps: number, pages: number, small: string, night = '') => {
    const days = await db.habit_days.toArray();
    const count = (on: string) => {
      const row = days.find((d) => d.day === on);
      return row ? habitsDoneCount(row, targetsFrom(choiceOf([steps, pages, small]), days, on)) : 0;
    };
    const { streak, best, repairable } = streakView(days, day, count(day), night ? { day: night, count: count(night) } : null);
    return { streak, best, doneCount: count(day), repairable };
  },
};
export type Reads = typeof reads;
export type Read<K extends keyof Reads> = Awaited<ReturnType<Reads[K]>>;

const answers = new Map<string, unknown>();
/** Only once the app has started: tests always begin from nothing. */
let warm = false;

export function kept<K extends keyof Reads>(name: K, args: Parameters<Reads[K]>) {
  const key = [name, ...args].join(' ');
  return {
    last: answers.get(key) as Read<K> | undefined,
    run: async (): Promise<Read<K>> => {
      const answer = await (reads[name] as (...a: unknown[]) => Promise<Read<K>>)(...args);
      if (warm) answers.set(key, answer);
      return answer;
    },
  };
}

/** Reads everything once. Never holds the app back for long, and never stops it. */
export async function warmUp(maxMs = 1500): Promise<void> {
  warm = true;
  const all = async () => {
    const settings = await kept('settings', []).run();
    const args = targetArgs(settings);
    const day = dayKey(now(), ruleOf(settings));
    const night = eveningOf(now(), ruleOf(settings), settings.myDay);
    const lists = (Object.keys(reads) as (keyof Reads)[]).filter((k) => k !== 'habitDay' && k !== 'streak' && k !== 'targets');
    await Promise.all([...lists.map((k) => kept(k, [] as never).run()), kept('habitDay', [day]).run(), kept('targets', [day, ...args]).run(), kept('streak', [day, ...args, night < day ? night : '']).run()]);
  };
  await Promise.race([all().catch(() => undefined), new Promise((r) => setTimeout(r, maxMs))]);
}

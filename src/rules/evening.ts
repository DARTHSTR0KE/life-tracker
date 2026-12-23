// The evening reminder (docs/FEATURE-ROUND-2.md § 7): at 21:30, what is still open today. When it
// comes and what may be in it is worked out here; the words are put together when it fires, by
// `eveningText` on the laptop and by android/…/Evening.kt on the phone, so a tick in a widget
// counts. Both are tested with the same examples.
import { addDays, type DayRule } from './day';
import { asleepAt, type MyDay } from './myDay';
import { istAt, occurrences, type SpecialDayLike } from './notify';
import { noNudgeSpans, type TimedPlan } from './planTime';
import { todayTasks, type RouteTask } from './route';
import { MOVIE_PAUSE_MIN } from './specialDays';
import { leftovers, type TaskLike } from './tasks';

const MIN = 60_000;
/** Said at most this much late (the laptop was asleep, Android was busy); after that not at all. */
export const EVENING_LATE_MIN = 45;
/** How many days the phone can go on by itself. */
const DAYS = 7;
/** So many tasks by name. */
const NAMES = 3;

export interface EveningDay {
  day: string;
  at: number;
  /** Its open tasks, in the order of Today. */
  open: { id: string; title: string }[];
  /** The ones from before. */
  before: string[];
  /** A friendly line in the theme's voice. */
  line: string;
}
export interface EveningInput {
  now: number;
  day: string;
  /** 'HH:MM', or null when it is off. */
  time: string | null;
  rolloverMin?: DayRule;
  myDay?: MyDay | null;
  tasks: readonly (RouteTask & TaskLike)[];
  plans: readonly TimedPlan[];
  specialDays: readonly SpecialDayLike[];
  /** "Pause nudges", or a film that was started. */
  pausedUntil?: number | null;
  lines: readonly string[];
}

/** The evenings it may come: never on a date day, during a film or a show, on the way, or asleep. */
export function eveningDays(i: EveningInput): EveningDay[] {
  const { time } = i;
  if (!time) return [];
  const films = i.specialDays.filter((d) => !d.deleted_at && d.kind === 'movie_night') as readonly (SpecialDayLike & { time?: string | null })[];
  return Array.from({ length: DAYS }, (_, n) => addDays(i.day, n)).flatMap((day): EveningDay[] => {
    const at = istAt(day, time);
    if (at + EVENING_LATE_MIN * MIN <= i.now || (i.pausedUntil && at < i.pausedUntil)) return [];
    if (i.myDay && asleepAt(at, i.myDay)) return [];
    if (i.specialDays.some((d) => !d.deleted_at && d.kind === 'date_day' && occurrences(d, day, day).length)) return [];
    if (films.some((d) => d.time && occurrences(d, day, day).length && at >= istAt(day, d.time) && at < istAt(day, d.time) + MOVIE_PAUSE_MIN * MIN)) return [];
    if (noNudgeSpans(i.plans, at, i.rolloverMin).some((s) => s.from <= at)) return [];
    return [
      {
        day,
        at,
        open: todayTasks(i.tasks, day).map((t) => ({ id: t.id, title: t.title })),
        before: leftovers(i.tasks, day).map((t) => t.id),
        line: i.lines.length ? i.lines[Number(day.replace(/-/g, '')) % i.lines.length] : '',
      },
    ];
  });
}

const and = (l: readonly string[]): string => (l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** What it says, or null when nothing of today is open. `habits`: the open ones, by name. */
export function eveningText(e: { open: readonly { title: string }[]; before: readonly string[]; line: string }, habits: readonly string[]): { title: string; body: string } | null {
  if (!e.open.length && !habits.length) return null;
  const names = e.open.slice(0, NAMES).map((t) => t.title.trim());
  const more = e.open.length - names.length;
  const parts = [and(more ? [...names, `${more} more`] : names), habits.length ? (names.length ? `Habits: ${and(habits)}` : and(habits)) : ''].filter(Boolean);
  const what = `${parts.join('. ')}${e.before.length ? `, and ${e.before.length} from before` : ''}.`;
  return { title: `Still open today: ${e.open.length ? count(e.open.length, 'task') : count(habits.length, 'habit')}`, body: [what, e.line].filter(Boolean).join('\n') };
}

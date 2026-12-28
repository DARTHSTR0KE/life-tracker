import type { What } from '../rules/outing';
import type { Who } from '../rules/who';
import { DEFAULT_APP_ICON, withIconDefaults, type AppIconSettings } from '../rules/appIcon';
import { RULES } from '../rules/config';
import type { RestDay } from '../rules/again';
import { dayKey, type DayRule, type RolloverPast } from '../rules/day';
import { bedtimeOf, type MyDay } from '../rules/myDay';
import type { NowPin, WorkHours } from '../rules/panel';
import { DEFAULT_PARTNER_NAME } from '../rules/partner';
import { FORGOT } from '../rules/remote';
import type { LightMode } from '../rules/sun';
import { toTheme, type ThemeId } from '../theme/vocabulary';

export type NudgeStyle = 'gentle' | 'normal' | 'persistent';

/** "How's it going?": when it asks, how often, and where. */
export interface AskSettings {
  on: boolean;
  /** Times a day at most; his notes on the phone keep to it too. */
  max: number;
  /** Never before this, 'HH:MM'. */
  from: string;
  /** Not in a meeting. */
  meetings: boolean;
  laptop: boolean;
  watch: boolean;
  /** Only when the laptop and the watch are away. */
  phone: boolean;
}
export interface WatchSettings {
  /** The world of the watch; null: the same as the phone. */
  world: ThemeId | null;
  /** Buzz when it's time to leave, and when a clock ends. */
  leave: boolean;
  clock: boolean;
  /** Tasks with a time ring there too. */
  tasks: boolean;
}

export interface CalendarSettings {
  /** What he switched on or off, by the calendar's key; the others are as they came. */
  show: Record<string, boolean>;
  /** Where new plans go: a calendar's key, 'ask', or null for his first own one. */
  newPlans: string | null;
  /** "Flight to Delhi" gets the plane. */
  scene: boolean;
  /** No event titles on the widgets and the lock screen. */
  hideTitles: boolean;
}

export interface Settings {
  theme: ThemeId;
  targets: { steps: number; pages: number };
  /** A missed day of the week that doesn't end the streak, or null: none. */
  restDay: RestDay | null;
  /** "Start small again": since when missed days count for it, or null: switched off. */
  smallAgain: string | null;
  /** Day and night in the pictures, whether they move, bigger words, and the little secrets in them. */
  light: LightMode;
  picturesMove: boolean;
  bigWords: boolean;
  secrets: boolean;
  /** Push-ups in his daily set. Only written down (factsRepo.ts); it changes no points. */
  pushupsADay: number;
  /** How long the plank's timer runs, in seconds. */
  plankS: number;
  /** "Sleep from my watch": the start of the night comes from Health Connect. */
  sleepFromWatch: boolean;
  /** Until Phase 12. The number of notes a day is `asks.max` now. */
  nudgeStyle: NudgeStyle;
  asks: AskSettings;
  /** "Five minutes": the weekday of the talk about what slipped, 0 is Sunday; null: never. */
  talkDay: number | null;
  watch: WatchSettings;
  /** The short clock in minutes; null: 20, or his own focus timer from before. Read it with `clockOf`. */
  clockMin: number | null;
  /** No reminders in here. Follows My day: sleep to wake, or never (00:00 to 00:00). */
  quietHours: { start: string; end: string };
  focusMin: number;
  breakMin: number;
  workHours: { start: string; end: string };
  /** When a new day starts, in minutes after midnight: 0 since round 2. Read it with `ruleOf`. */
  rolloverMin: number;
  /** Day starts that held before, so nothing already done moves to another day. */
  rolloverPast: RolloverPast[];
  /** His hours; null until "Is this your day?" was answered. */
  myDay: MyDay | null;
  /** Lunch, 'HH:MM', or null: not on his day. */
  lunch: string | null;
  /** How much of the free time a day's plan may take, in per cent. */
  planPart: number;
  /** "Done with the day by", 'HH:MM'; null: when work ends. Read it with `stopOf`. */
  stop: string | null;
  /** "Not for me, every time": the series of the event and what it is called (rules/meetings.ts). */
  notMine: Record<string, string>;
  /** "Time to get there", in minutes, by the event's series. */
  travel: Record<string, number>;
  /** "5 minutes before a meeting", on the watch, else on the phone. */
  meetingBuzz: boolean;
  /** The phone rings when the watch can't. */
  watchFallback: boolean;
  /** "Ask me to close the day", 'HH:MM'. */
  closeAt: string;
  /** "Quiet while I sleep". */
  quietAsleep: boolean;
  /** Which reminders the phone sends. */
  remind: { bedtime: boolean; plans: boolean; special: boolean; /** What is still open today, at `eveningAt`. */ evening: boolean; eveningAt: string; /** A quiet card on the phone while a clock runs. */ clock: boolean };
  reduceMotion: boolean;
  sounds: boolean;
  treatFactor: number;
  yearBookGoal: number;
  /** The task you chose as NOW (panel and Today). Lives here so it syncs with the profile. */
  nowPin: NowPin | null;
  /** The day "Goodnight" was said for: Ro sleeps until the next day starts. */
  goodnightDay: string | null;
  /** A date day or film you ended yourself: the watch goes back to its everyday face and stays there. */
  liveEnded: { id: string; day: string } | null;
  /** Lunch, a plan or an event he pressed Done on: the day goes on without it. */
  passed: { day: string; ids: string[] } | null;
  /** The task that waits for him: the minutes left on its clock, where he was (null: the start), and since when. Read it with `waitingOf`. */
  focusPaused: { taskId: string; leftMin: number; line?: string | null; at?: string } | null;
  /** [42] How long he plays at most, in minutes; 0: no end. The last one he chose. */
  playMin: number;
  /** When the running game timer has its question. */
  playLimit: { session: string; at: string } | null;
  /** "Read for 20 min": the book, and when it began. From the watch the clock runs up (`min` null), and `run` is its name there. */
  reading: { book: string; started_at: string; min: number | null; run?: string } | null;
  /** A film or a walk whose clock runs, from the watch: how long it takes, and since when it is paused. Read it with `outingOf`. */
  outing: Outing | null;
  /** Who he said goes along, the last time for each kind of plan. */
  whoFor: Partial<Record<What, Who>>;
  /** The film they watch each at home: paused since when, and the minutes lost to pauses before. */
  film: { id: string; pausedAt: string | null; lostMin: number } | null;
  /** Partner's name, used for notes, special days and notifications (blank → Coony). */
  partnerName: string;
  /** The phone's calendars (docs/SPEC.md "Calendar"). */
  calendar: CalendarSettings;
  /** App icon on the phone: follow the theme, change on special days. */
  appIcon: AppIconSettings;
}

export interface Outing {
  k: 'film' | 'walk';
  run: string;
  /** The plan or film night, when it is one of his. */
  id: string | null;
  title: string;
  started_at: string;
  min: number | null;
  paused?: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'vice',
  targets: { ...RULES.defaultTargets },
  restDay: null,
  smallAgain: RULES.smallAgainFrom,
  light: 'sun',
  picturesMove: true,
  bigWords: false,
  secrets: true,
  pushupsADay: 20,
  plankS: 60,
  sleepFromWatch: false,
  nudgeStyle: 'gentle',
  asks: { on: true, max: 6, from: '09:30', meetings: true, laptop: true, watch: true, phone: false },
  watch: { world: null, leave: true, clock: false, tasks: true },
  clockMin: null,
  quietHours: { start: '22:30', end: '07:30' },
  focusMin: 25,
  breakMin: 50,
  workHours: { start: '10:00', end: '19:00' },
  rolloverMin: RULES.defaultRolloverMin,
  rolloverPast: [],
  myDay: null,
  lunch: '13:30',
  planPart: 70,
  stop: null,
  notMine: {},
  travel: {},
  meetingBuzz: true,
  watchFallback: true,
  closeAt: '23:15',
  talkDay: 0,
  quietAsleep: true,
  remind: { bedtime: true, plans: true, special: true, evening: true, eveningAt: RULES.notifications.evening, clock: true },
  reduceMotion: false,
  sounds: true,
  treatFactor: RULES.treatFactor,
  yearBookGoal: 12,
  nowPin: null,
  goodnightDay: null,
  liveEnded: null,
  passed: null,
  focusPaused: null,
  playMin: 60,
  playLimit: null,
  reading: null,
  outing: null,
  whoFor: {},
  film: null,
  partnerName: DEFAULT_PARTNER_NAME,
  calendar: { show: {}, newPlans: null, scene: true, hideTitles: false },
  appIcon: DEFAULT_APP_ICON,
};

export function withDefaults(s: Partial<Settings> | undefined): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    theme: toTheme(s?.theme),
    targets: { ...DEFAULT_SETTINGS.targets, ...s?.targets },
    quietHours: { ...DEFAULT_SETTINGS.quietHours, ...s?.quietHours },
    workHours: { ...DEFAULT_SETTINGS.workHours, ...s?.workHours },
    asks: { ...DEFAULT_SETTINGS.asks, ...s?.asks },
    watch: { ...DEFAULT_SETTINGS.watch, ...s?.watch },
    remind: { ...DEFAULT_SETTINGS.remind, ...s?.remind },
    calendar: { ...DEFAULT_SETTINGS.calendar, ...s?.calendar },
    appIcon: withIconDefaults(s?.appIcon),
  };
}

const rules = new WeakMap<object, { min: number; past: readonly RolloverPast[] }>();
/** When days start, with what held before. The same object as long as nothing changed. */
export function ruleOf(s: Pick<Settings, 'rolloverMin' | 'rolloverPast'>): DayRule {
  if (!s.rolloverPast.length) return s.rolloverMin;
  let rule = rules.get(s.rolloverPast);
  if (rule?.min !== s.rolloverMin) rules.set(s.rolloverPast, (rule = { min: s.rolloverMin, past: s.rolloverPast }));
  return rule!;
}

/** The film or walk that runs. One that nobody ended is over after its length and a bit, a walk after two hours. */
export const outingOf = (s: Pick<Settings, 'outing'>, now: number): (Outing & { ends: number }) | null => {
  if (!s.outing) return null;
  const ends = Date.parse(s.outing.started_at) + (s.outing.k === 'film' ? (s.outing.min ?? FORGOT.film) + FORGOT.after : FORGOT.walk) * 60_000;
  return now < ends ? { ...s.outing, ends } : null;
};

/** His hours. Until he has answered, what the old quiet and work hours say, every day alike. */
export function hoursOf(s: Pick<Settings, 'myDay' | 'quietHours' | 'workHours'>): MyDay {
  return s.myDay ?? { wake: s.quietHours.end, sleep: s.quietHours.start, work: s.workHours, workDays: [0, 1, 2, 3, 4, 5, 6], weekend: 'out' };
}
export const bedtimeAt = (s: Settings): string => (s.myDay ? bedtimeOf(s.myDay) : RULES.notifications.bedtime);
export function workOf(s: Settings): WorkHours {
  const my = hoursOf(s);
  return { ...my.work, wake: my.wake, sleep: my.sleep, days: my.workDays };
}
/** The clock on a task: his number, or 20 minutes. The 25 of before was nobody's choice. */
export const clockOf = (s: Pick<Settings, 'clockMin' | 'focusMin'>): number => s.clockMin ?? (s.focusMin === DEFAULT_SETTINGS.focusMin ? RULES.clockMin : s.focusMin);
/** When a pause is suggested: after an hour, or his own number. */
export const breakOf = (s: Pick<Settings, 'breakMin'>): number => (s.breakMin === DEFAULT_SETTINGS.breakMin ? RULES.breakAfterMin : s.breakMin);
/** The task that waits, on the day he left it: the next day it is an open task like any other. `days`: today, and last night while he is up. */
export const waitingOf = (s: Pick<Settings, 'focusPaused' | 'rolloverMin' | 'rolloverPast'>, days: readonly string[]): Settings['focusPaused'] =>
  s.focusPaused && (!s.focusPaused.at || days.includes(dayKey(s.focusPaused.at, ruleOf(s)))) ? s.focusPaused : null;
/** When he wants to be done with the day. */
export const stopOf = (s: Pick<Settings, 'stop' | 'myDay' | 'quietHours' | 'workHours'>): string => s.stop ?? hoursOf(s).work.end;

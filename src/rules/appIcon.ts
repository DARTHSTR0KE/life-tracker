// The phone's app icon for a day (docs/DESIGN.md "App icons"). Pure: date, settings, special days
// and streak in, icon id out. Android applies it through AppIconPlugin. The laptop and the web
// always show Ro's face, so nothing here applies to them.
import { addDays, istClock } from './day';
import { THEMES, type ThemeId } from '../theme/vocabulary';

/** What takes the sun's place on a special day (file endings in public art and Android). */
export const OCCASIONS = ['date', 'movie', 'birthday', 'milestone', 'diwali', 'holi', 'christmas', 'newyear'] as const;
export type Occasion = (typeof OCCASIONS)[number];
export type Festival = 'diwali' | 'holi' | 'christmas' | 'newyear';
/** "vice" on ordinary days, "vice-date" on special ones. Same names as design/round-3/icons/phone. */
export type IconId = ThemeId | `${ThemeId}-${Occasion}`;

export const iconId = (theme: ThemeId, occasion: Occasion | null = null): IconId => (occasion ? `${theme}-${occasion}` : theme);

/** The 27 icons the phone ships. */
export const ALL_ICONS: IconId[] = THEMES.flatMap((t) => [iconId(t), ...OCCASIONS.map((o) => iconId(t, o))]);

export interface AppIconSettings {
  /** The icon follows the theme (off: it stays Vice Nights). */
  followTheme: boolean;
  /** The sun changes on special days. */
  specialDays: boolean;
}

export const DEFAULT_APP_ICON: AppIconSettings = { followTheme: true, specialDays: true };

/** Settings from any version: the old picker's modes, mixes and festival ticks are dropped. */
export function withIconDefaults(s: unknown): AppIconSettings {
  const o = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
  const flag = (x: unknown) => (typeof x === 'boolean' ? x : undefined);
  return {
    followTheme: flag(o.followTheme) ?? DEFAULT_APP_ICON.followTheme,
    specialDays: flag(o.specialDays) ?? flag(o.occasions) ?? DEFAULT_APP_ICON.specialDays,
  };
}

/**
 * Festival days (India). Diwali and Holi move with the lunar calendar, so they come from this
 * table; add a year when it runs out. Christmas and New Year are fixed dates (see below).
 */
export const FESTIVAL_DATES: Record<'diwali' | 'holi', string[]> = {
  diwali: ['2026-11-08', '2027-10-29', '2028-10-17', '2029-11-05', '2030-10-26'],
  // Sources differ by a day, so both Holika Dahan and Rangwali Holi show the icon.
  holi: ['2026-03-03', '2026-03-04', '2027-03-22', '2027-03-23', '2028-03-10', '2028-03-11', '2029-02-28', '2029-03-01', '2030-03-19', '2030-03-20'],
};

/** Wedding and relationship anniversaries (MM-DD). */
export const ANNIVERSARIES = ['05-17', '10-18'];
export const STREAK_MILESTONES = [100, 200, 365];
/** Movie night's icon shows from 17:00. */
export const MOVIE_FROM_MIN = 17 * 60;

/** What the special days say about a day. */
export interface SpecialDayFlags {
  dateDay?: boolean;
  movieNight?: boolean;
  partnerBirthday?: boolean;
  friendBirthday?: boolean;
}

export interface IconInput {
  /** Now, for the movie-night hour. */
  now: Date | number | string;
  /** The app day (YYYY-MM-DD). */
  day: string;
  theme: ThemeId;
  settings: AppIconSettings;
  /** Streak as of today (100, 200 and 365 show the star on the day they are reached). */
  streak: number;
  special?: SpecialDayFlags;
  /** Tomorrow's special days, for the plan Android follows while the app is closed. */
  specialTomorrow?: SpecialDayFlags;
  /** "Only my own things": nothing on the icon points to the two of them. */
  onlyMine?: boolean;
}

export function festivalOn(day: string): Festival | null {
  const md = day.slice(5);
  if (FESTIVAL_DATES.diwali.includes(day)) return 'diwali';
  if (FESTIVAL_DATES.holi.includes(day)) return 'holi';
  if (md === '12-24' || md === '12-25') return 'christmas';
  if (md === '12-31' || md === '01-01') return 'newyear';
  return null;
}

/** The occasion for the day, or null. Order: date, movie, partner's birthday, friend's birthday, anniversary, milestone, festival. */
export function occasionFor(i: Pick<IconInput, 'now' | 'day' | 'streak' | 'special' | 'onlyMine'>): Occasion | null {
  const sp: SpecialDayFlags = i.onlyMine ? { friendBirthday: i.special?.friendBirthday } : (i.special ?? {});
  if (sp.dateDay) return 'date';
  if (sp.movieNight) {
    const c = istClock(i.now);
    if (c.hour * 60 + c.minute >= MOVIE_FROM_MIN) return 'movie';
  }
  if (sp.partnerBirthday || sp.friendBirthday) return 'birthday';
  if (!i.onlyMine && ANNIVERSARIES.includes(i.day.slice(5))) return 'date';
  if (STREAK_MILESTONES.includes(i.streak)) return 'milestone';
  return festivalOn(i.day);
}

/** The icon to show now. */
export function iconFor(i: IconInput): IconId {
  return iconId(i.settings.followTheme ? i.theme : 'vice', i.settings.specialDays ? occasionFor(i) : null);
}

export interface PlanEntry {
  fromMs: number;
  id: IconId;
}

/**
 * The icons for the rest of today and tomorrow, which Android switches to on its own while the
 * app is closed: now, movie night at 17:00 if it changes things, and tomorrow from the start of
 * the day. The app sends a fresh plan whenever it opens.
 */
export function iconPlan(i: IconInput, dayStartMs: (day: string) => number): PlanEntry[] {
  const nowMs = new Date(i.now).getTime();
  const entries: PlanEntry[] = [{ fromMs: 0, id: iconFor(i) }];
  const movieMs = dayStartMs(i.day) + MOVIE_FROM_MIN * 60_000;
  if (movieMs > nowMs) {
    const later = iconFor({ ...i, now: movieMs });
    if (later !== entries[0].id) entries.push({ fromMs: movieMs, id: later });
  }
  const tomorrow = addDays(i.day, 1);
  const startMs = dayStartMs(tomorrow);
  entries.push({ fromMs: startMs, id: iconFor({ ...i, day: tomorrow, now: startMs, special: i.specialTomorrow ?? {} }) });
  return entries;
}

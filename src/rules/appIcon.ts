// App icon for a day (docs/FEATURE-APP-ICONS.md). Pure: date, settings, special days and streak
// in, icon id out. The platforms (Android activity-alias, Windows window/tray icon, web favicon)
// only apply what this returns.
import { addDays, istClock } from './day';
import { THEMES, type ThemeId } from '../theme/vocabulary';

export const EVERYDAY_STYLES = ['ring', 'companion', 'monogram'] as const;
export const OCCASION_STYLES = ['date', 'couple', 'movie', 'bday', 'friend', 'anniv', 'streak', 'diwali', 'holi', 'xmas', 'newyear'] as const;
export const FESTIVALS = ['diwali', 'holi', 'xmas', 'newyear'] as const;

export type EverydayStyle = (typeof EVERYDAY_STYLES)[number];
export type OccasionStyle = (typeof OCCASION_STYLES)[number];
export type IconStyle = EverydayStyle | OccasionStyle;
export type Festival = (typeof FESTIVALS)[number];
/** `${style}-${theme}`, the same names as design/app-icons/svg/. */
export type IconId = `${IconStyle}-${ThemeId}`;

export const iconId = (style: IconStyle, theme: ThemeId): IconId => `${style}-${theme}`;

export const ALL_ICONS: IconId[] = [...EVERYDAY_STYLES, ...OCCASION_STYLES].flatMap((st) => THEMES.map((t) => iconId(st, t)));
export const EVERYDAY_ICONS: IconId[] = EVERYDAY_STYLES.flatMap((st) => THEMES.map((t) => iconId(st, t)));

/** The icon the installer, the first launch and anything unknown fall back to. */
export const DEFAULT_ICON: IconId = 'ring-vice';

export const isIconId = (x: unknown): x is IconId => typeof x === 'string' && (ALL_ICONS as string[]).includes(x);

export interface AppIconSettings {
  /** theme: the chosen everyday style in the current theme. fixed: one icon. daily: surprise me. */
  mode: 'theme' | 'fixed' | 'daily';
  style: EverydayStyle;
  fixed: IconId;
  /** Icons in the Surprise me daily mix. */
  mix: IconId[];
  /** Occasion icons win on special days. */
  occasions: boolean;
  /** Festivals only show when ticked. */
  festivals: Festival[];
  /** Date day: both characters with a heart, or just the heart. */
  dateIcon: 'couple' | 'date';
  /** A one-time note about the home-screen shortcut was shown (Surprise me daily on Android). */
  shortcutNoteSeen: boolean;
}

export const DEFAULT_APP_ICON: AppIconSettings = {
  mode: 'theme',
  style: 'ring',
  fixed: DEFAULT_ICON,
  mix: [...EVERYDAY_ICONS],
  occasions: true,
  festivals: [],
  dateIcon: 'couple',
  shortcutNoteSeen: false,
};

export function withIconDefaults(s: Partial<AppIconSettings> | undefined): AppIconSettings {
  const merged = { ...DEFAULT_APP_ICON, ...s };
  return {
    ...merged,
    fixed: isIconId(merged.fixed) ? merged.fixed : DEFAULT_ICON,
    mix: Array.isArray(merged.mix) ? merged.mix.filter(isIconId) : [...EVERYDAY_ICONS],
    festivals: Array.isArray(merged.festivals) ? merged.festivals.filter((f): f is Festival => (FESTIVALS as readonly string[]).includes(f)) : [],
    style: (EVERYDAY_STYLES as readonly string[]).includes(merged.style) ? merged.style : 'ring',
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

/**
 * The New Year icon shows the year it welcomes (31 Dec 2027 and 1 Jan 2028 → "2028"). Android can
 * only show pictures drawn in advance, so npm run icons:art draws one per year in this list; add
 * years when it runs out (after that the New Year icon is skipped, like a festival table).
 */
export const NEW_YEAR_YEARS = [2027, 2028, 2029, 2030, 2031];

/** The year a New Year day welcomes. */
export const newYearOf = (day: string): number => Number(day.slice(0, 4)) + (day.slice(5, 7) === '12' ? 1 : 0);

/** The year the next (or current) New Year icon will show, for previews. */
function upcomingNewYear(day: string): number {
  const y = day.slice(5) === '01-01' ? Number(day.slice(0, 4)) : Number(day.slice(0, 4)) + 1;
  return Math.min(Math.max(y, NEW_YEAR_YEARS[0]), NEW_YEAR_YEARS[NEW_YEAR_YEARS.length - 1]);
}

/**
 * The picture to show for an icon: the id itself, except New Year, which has one picture per year
 * ("newyear-vice-2028"). Files: public/app-icons/<asset>.png, Android alias .icon.NewyearVice2028.
 */
export function iconAsset(id: IconId, day: string, preview = false): string {
  if (!id.startsWith('newyear-')) return id;
  const y = preview ? upcomingNewYear(day) : newYearOf(day);
  return `${id}-${NEW_YEAR_YEARS.includes(y) ? y : upcomingNewYear(day)}`;
}

/** Every picture the app ships (what npm run icons:art draws). */
export const ALL_ASSETS: string[] = ALL_ICONS.flatMap((id) => (id.startsWith('newyear-') ? NEW_YEAR_YEARS.map((y) => `${id}-${y}`) : [id]));

/** Wedding and relationship anniversaries (MM-DD). */
export const ANNIVERSARIES = ['05-17', '10-18'];
export const STREAK_MILESTONES = [100, 200, 365];
/** Movie night's icon shows from 17:00. */
export const MOVIE_FROM_MIN = 17 * 60;

/** What Phase 7's special days say about the day (all optional until then). */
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
  /** Streak as of today (100, 200 and 365 show the flame on the day they are reached). */
  streak: number;
  special?: SpecialDayFlags;
  /** Tomorrow's special days, for the plan Android follows while the app is closed. */
  specialTomorrow?: SpecialDayFlags;
}

export function festivalOn(day: string): Festival | null {
  const md = day.slice(5);
  if (FESTIVAL_DATES.diwali.includes(day)) return 'diwali';
  if (FESTIVAL_DATES.holi.includes(day)) return 'holi';
  if (md === '12-24' || md === '12-25') return 'xmas';
  if ((md === '12-31' || md === '01-01') && NEW_YEAR_YEARS.includes(newYearOf(day))) return 'newyear';
  return null;
}

/** The occasion style for the day, or null. Order: date day, movie night, birthdays, anniversary, streak, festival. */
export function occasionFor(i: Pick<IconInput, 'now' | 'day' | 'settings' | 'streak' | 'special'>): OccasionStyle | null {
  const sp = i.special ?? {};
  if (sp.dateDay) return i.settings.dateIcon;
  if (sp.movieNight) {
    const c = istClock(i.now);
    if (c.hour * 60 + c.minute >= MOVIE_FROM_MIN) return 'movie';
  }
  if (sp.partnerBirthday) return 'bday';
  if (sp.friendBirthday) return 'friend';
  if (ANNIVERSARIES.includes(i.day.slice(5))) return 'anniv';
  if (STREAK_MILESTONES.includes(i.streak)) return 'streak';
  const f = festivalOn(i.day);
  if (f && i.settings.festivals.includes(f)) return f;
  return null;
}

/** FNV-1a: a stable number for a day, the same on every device. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** Surprise me daily counts from here; every device walks the same chain of days. */
const DAILY_FROM = '2025-01-01';

/**
 * Surprise me daily: a random-looking icon from the mix, the same on every device, never the
 * same two days running (for the same mix). Walks day by day from DAILY_FROM, a few thousand
 * cheap steps at most.
 */
export function dailyIcon(day: string, mix: readonly IconId[]): IconId {
  if (mix.length === 0) return DEFAULT_ICON;
  if (mix.length === 1) return mix[0];
  const raw = (d: string) => hash(d) % mix.length;
  if (day <= DAILY_FROM) return mix[raw(day)];
  let d = DAILY_FROM;
  let prev = raw(d);
  while (d < day) {
    d = addDays(d, 1);
    let idx = raw(d);
    if (idx === prev) idx = (idx + 1 + (hash(`${d}+`) % (mix.length - 1))) % mix.length;
    prev = idx;
  }
  return mix[prev];
}

/** The icon without occasions: follow the theme, the one kept, or today's surprise. */
export function baseIcon(day: string, theme: ThemeId, s: AppIconSettings): IconId {
  if (s.mode === 'fixed') return s.fixed;
  if (s.mode === 'daily') return dailyIcon(day, s.mix);
  return iconId(s.style, theme);
}

/**
 * The icon to show now. Occasion icons use the current theme's colours, except when one icon is
 * kept on purpose and it belongs to a theme: then the occasion follows that icon's theme.
 */
export function iconFor(i: IconInput): IconId {
  const base = baseIcon(i.day, i.theme, i.settings);
  if (!i.settings.occasions) return base;
  const occ = occasionFor(i);
  if (!occ) return base;
  const theme = i.settings.mode === 'fixed' ? (base.split('-')[1] as ThemeId) : i.theme;
  return iconId(occ, theme);
}

/** Occasion icons may switch a second time in a day (movie night from 17:00); everyday ones may not. */
export const isOccasionIcon = (id: IconId) => (OCCASION_STYLES as readonly string[]).includes(id.split('-')[0]);

export interface PlanEntry {
  fromMs: number;
  /** The picture (see iconAsset), e.g. "ring-vice" or "newyear-skyline-2028". */
  id: string;
}

/**
 * The icons for the rest of today and tomorrow, for platforms that switch later on their own
 * (Android, while the app is closed): now, movie night at 17:00 if it changes things, and
 * tomorrow from the start of the day. Tomorrow uses today's streak and tomorrow's special days; the app
 * sends a fresh plan whenever it opens.
 */
export function iconPlan(i: IconInput, dayStartMs: (day: string) => number): PlanEntry[] {
  const nowMs = new Date(i.now).getTime();
  const entries: PlanEntry[] = [{ fromMs: 0, id: iconAsset(iconFor(i), i.day) }];
  const movieMs = dayStartMs(i.day) + MOVIE_FROM_MIN * 60_000;
  if (movieMs > nowMs) {
    const later = iconAsset(iconFor({ ...i, now: movieMs }), i.day);
    if (later !== entries[0].id) entries.push({ fromMs: movieMs, id: later });
  }
  const tomorrow = addDays(i.day, 1);
  const startMs = dayStartMs(tomorrow);
  entries.push({ fromMs: startMs, id: iconAsset(iconFor({ ...i, day: tomorrow, now: startMs, special: i.specialTomorrow ?? {} }), tomorrow) });
  return entries;
}

/**
 * Icon switching is off for now: one fixed icon (the Vice Nights everyday ring) on Android,
 * Windows and the web, and the picker in Settings is hidden. The final icon comes later.
 */
export const APP_ICON_SWITCHING = false;

/** The icon to show now: the fixed default while switching is off. */
export function appIconNow(i: IconInput): string {
  return APP_ICON_SWITCHING ? iconAsset(iconFor(i), i.day) : DEFAULT_ICON;
}

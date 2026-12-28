import { RULES } from './config';
import { addDays, dayKey, dayStart } from './day';
import { asleepAt, mins as clockMinutes, until, wakingDay } from './myDay';
import type { AwardSlot } from './types';

export function bookFinishAward(bookId: string, day: string): AwardSlot {
  return { kind: 'book_finished', refType: 'book', refId: bookId, day, ...RULES.book };
}

/** hours × 40, rounded to the nearest 50, clamped to 300–2,500. */
export function gameFinishPoints(hoursToBeat: number): number {
  const { ptsPerHour, roundTo, min, max } = RULES.game;
  const raw = Math.round((Math.max(0, hoursToBeat) * ptsPerHour) / roundTo) * roundTo;
  return Math.min(max, Math.max(min, raw));
}

/** Hours-to-beat: HowLongToBeat main story if known, else the user's estimate. */
export function hoursToBeat(hltbMain: number | null | undefined, estimate: number | null | undefined): number {
  return hltbMain ?? estimate ?? 0;
}

export function gameFinishAward(gameId: string, hours: number, day: string): AwardSlot {
  const n = gameFinishPoints(hours);
  return { kind: 'game_finished', refType: 'game', refId: gameId, day, pts: n };
}

/**
 * Projected finish day for a book at the reading pace (10 pages a day by default).
 * Returns the day key (YYYY-MM-DD) on which the last page would be read, or null without a page count.
 */
export function bookFinishDay(currentPage: number, pagesTotal: number | null | undefined, today: string, pagesPerDay: number = RULES.booksPagesPerDay): string | null {
  if (!pagesTotal || pagesTotal <= 0 || pagesPerDay <= 0) return null;
  const left = Math.max(0, pagesTotal - Math.max(0, currentPage));
  if (left === 0) return today;
  const days = Math.ceil(left / pagesPerDay) - 1;
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Pages read in a page change (moving the bookmark back never removes pages already logged). */
export function pagesGained(fromPage: number, toPage: number): number {
  return Math.max(0, Math.round(toPage) - Math.round(fromPage));
}

/** Minutes a play session counts for: whole minutes, never negative, capped for a forgotten timer. */
export function sessionMinutes(startedAt: string, endedAt: string): number {
  const min = Math.round((Date.parse(endedAt) - Date.parse(startedAt)) / 60_000);
  return Math.min(RULES.game.sessionCapMin, Math.max(0, min));
}

const QUICK_START = '12:00:01';
/** Saved by "+30 min" or "+1 h": its day counts, but it says nothing about late nights. */
export const isQuickPlay = (startedAt: string): boolean => Date.parse(startedAt) === Date.parse(`${dayKey(startedAt, 0)}T${QUICK_START}+05:30`);

/** Hours logged after adding minutes, to one decimal place. */
export function addPlayHours(hoursLogged: number, minutes: number): number {
  return Math.round((Math.max(0, hoursLogged) + Math.max(0, minutes) / 60) * 10) / 10;
}

/**
 * The evening (day key) a play session ran late on, or null. Late means it was still going after
 * he should be asleep: started between sleep and waking up (that counts for the evening before), or
 * started before and ended after. Until My day is set: 00:00 to 05:00.
 */
export function lateSessionDay(startedAt: string, endedAt: string | null, my: { wake: string; sleep: string } = RULES.game.lateHours): string | null {
  const start = Date.parse(startedAt);
  const evening = wakingDay(start, my);
  if (asleepAt(start, my)) return evening;
  const woke = dayStart(evening, 0).getTime() + clockMinutes(my.wake) * 60_000;
  const sleepAt = woke + until(clockMinutes(my.wake), clockMinutes(my.sleep)) * 60_000;
  return endedAt && Date.parse(endedAt) >= sleepAt ? evening : null;
}

/** Hours logged after taking minutes away (editing or undoing Add time), never below 0. */
export function removePlayHours(hoursLogged: number, minutes: number): number {
  return Math.max(0, Math.round((hoursLogged - Math.max(0, minutes) / 60) * 10) / 10);
}

/**
 * When an "Add time" entry is stored: from 12:00 India time on the day picked, for its minutes,
 * so it always lands on that day and never counts as a late night (Night owl reformed).
 * quick: from "+30 min" or "+1 h". It starts one second later, so isQuickPlay can tell.
 */
export function addedSessionTimes(day: string, minutes: number, quick = false): { started_at: string; ended_at: string; minutes: number } {
  const m = Math.max(1, Math.min(RULES.game.addTimeMaxMin, Math.round(minutes)));
  const start = new Date(`${day}T${quick ? QUICK_START : '12:00:00'}+05:30`);
  return { started_at: start.toISOString(), ended_at: new Date(start.getTime() + m * 60_000).toISOString(), minutes: m };
}

/**
 * The bar and words for play time against hours to beat. Past the hours to beat is still
 * "playing", not finished: the bar stops short of the end and the line gives the hours played.
 * Only "Finished it" finishes a game.
 */
export function playProgress(hoursLogged: number, toBeat: number): { pct: number; over: boolean; line: string } {
  const h = Math.max(0, hoursLogged);
  const hText = Number.isInteger(h) ? String(h) : h.toFixed(1);
  if (!toBeat) return { pct: 0, over: false, line: `${Math.round(h)} h` };
  if (h >= toBeat) return { pct: 0.92, over: true, line: `${hText} h played` };
  return { pct: Math.min(0.92, h / toBeat), over: false, line: `${Math.round((h / toBeat) * 100)}%` };
}

/** What he plays a game for. */
export const AIMS = ['story', 'plus', 'all'] as const;
export type Aim = (typeof AIMS)[number];
export const AIM_WORDS: Record<Aim, string> = { story: 'The story', plus: 'And extras', all: 'Everything' };
/** The hours of what he plays for; one the look-up doesn't know falls back to the next shorter. */
export function aimHours(g: { hltb_main_hours: number | null; plus_hours: number | null; all_hours: number | null; aim: Aim | null }): number | null {
  const by = [g.hltb_main_hours, g.plus_hours, g.all_hours];
  for (let i = AIMS.indexOf(g.aim ?? 'story'); i >= 0; i--) if (by[i]) return by[i];
  return null;
}

/** At the pace of the last two weeks, the day he is through with `left` hours; null without a pace, or more than a year away. */
export function gameFinishDay(left: number, sessions: readonly { started_at: string; minutes: number | null }[], today: string): string | null {
  const from = addDays(today, -13);
  const hours = sessions.filter((s) => dayKey(s.started_at) >= from).reduce((n, s) => n + (s.minutes ?? 0), 0) / 60;
  if (left <= 0 || hours <= 0) return null;
  const days = Math.ceil(left / (hours / 14));
  return days > 365 ? null : addDays(today, days);
}

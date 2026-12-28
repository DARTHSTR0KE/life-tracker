// Manga, manhwa and comics he follows (docs/FEATURE-COMICS.md): a series goes on, and he follows many.
// What is next, what is new, what a chapter counts for, and what the app says about it. Never a count of
// what he is behind.
import { RULES } from './config';
import { addDays } from './day';
import type { AwardSlot } from './types';

export type SeriesKind = 'manga' | 'manhwa' | 'manhua' | 'comic';
export type SeriesStatus = 'following' | 'aside' | 'finished';
export const SERIES_KINDS: readonly { value: SeriesKind; label: string }[] = [
  { value: 'manga', label: 'Manga' },
  { value: 'manhwa', label: 'Manhwa' },
  { value: 'manhua', label: 'Manhua' },
  { value: 'comic', label: 'Comic' },
];
export const kindName = (k: SeriesKind): string => SERIES_KINDS.find((x) => x.value === k)?.label ?? 'Manga';

/** What the rules need to know of one. */
export interface Followed {
  kind: SeriesKind;
  status: SeriesStatus;
  /** Read up to here. Half ones exist (12.5). */
  chapter: number;
  /** The newest one that is out; null: nobody knows. */
  chapters_out: number | null;
  /** The newest one the look-up has ever named; null: it doesn't know this one, or he typed it in. */
  source_out: number | null;
  /** When the newest one was seen first. */
  out_day: string | null;
  /** 1 Monday to 7 Sunday; null: no fixed day. */
  weekday: number | null;
  ended: boolean;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const dayName = (weekday: number): string => DAYS[weekday - 1];
export const weekdayNo = (day: string): number => new Date(`${day}T12:00:00Z`).getUTCDay() || 7;
/** The last time it was this weekday, up to and with `day`. */
const lastOn = (weekday: number, day: string): string => addDays(day, -((weekdayNo(day) - weekday + 7) % 7));

/** One decimal place, never below nothing. */
export const chapterNo = (n: number): number => Math.max(0, Math.round(n * 10) / 10);
/** "12.5" or "12,5" as he types it; null: no number. */
export function parseChapter(text: string): number | null {
  const t = text.trim().replace(',', '.');
  return /^\d{1,5}(\.\d*)?$/.test(t) ? chapterNo(Number(t)) : null;
}

/** The one after where he is: the next whole one, or a half one when that is the newest. */
export function nextChapter(s: Pick<Followed, 'chapter' | 'chapters_out'>): number {
  const next = Math.floor(s.chapter) + 1;
  return s.chapters_out !== null && s.chapters_out > s.chapter ? Math.min(next, s.chapters_out) : next;
}
/** How many are waiting; 0 when he is up to date or nobody knows. Only for choosing the words. */
export const waiting = (s: Pick<Followed, 'chapter' | 'chapters_out'>): number => (s.chapters_out !== null && s.chapters_out > s.chapter ? Math.ceil(s.chapters_out) - Math.floor(s.chapter) : 0);
export const hasNew = (s: Followed): boolean => s.status === 'following' && waiting(s) > 0;
/** Something to read: a new one, or a series nobody knows the newest one of. */
export const canRead = (s: Followed): boolean => s.status === 'following' && (waiting(s) > 0 || (s.chapters_out === null && !s.ended));

/** Worked out from his weekday, not seen by the look-up. */
const guessed = (s: Followed): boolean => s.source_out === null && !!s.weekday && !!s.out_day && weekdayNo(s.out_day) === s.weekday;
/**
 * The look-up doesn't know this one: on its day there should be a new one. Only while he is up to date, so
 * the number never runs away from him.
 */
export function guessOut(s: Followed, today: string): { chapters_out: number; out_day: string } | null {
  if (s.status !== 'following' || s.ended || !s.weekday || s.source_out !== null || s.chapters_out === null || waiting(s)) return null;
  const last = lastOn(s.weekday, today);
  return s.out_day && last <= s.out_day ? null : { chapters_out: Math.floor(Math.max(s.chapter, s.chapters_out)) + 1, out_day: last };
}
/** What the look-up says now. A number he set himself holds until it has a higher one. */
export function heard(s: Followed, now: { out: number | null; ended: boolean | null }, today: string): Partial<Followed> {
  const patch: Partial<Followed> = now.ended !== null && now.ended !== s.ended ? { ended: now.ended } : {};
  const out = now.out === null ? null : chapterNo(now.out);
  if (out === null || out <= (s.source_out ?? 0)) return patch;
  if (s.chapters_out !== null && out <= s.chapters_out) return { ...patch, source_out: out };
  return { ...patch, source_out: out, chapters_out: out, out_day: s.chapters_out === null ? s.out_day : today };
}
/** AniList gives a name and a cover, but doesn't know the newest one of a running series. */
const KNOWS = new Set(['mangaupdates', 'comicvine']);
/** Asked for again now? */
export const askAgain = (s: Pick<Followed, 'status'> & { source: string | null; checked_at: string | null }, now: number): boolean =>
  s.status === 'following' && KNOWS.has(s.source ?? '') && (!s.checked_at || now - Date.parse(s.checked_at) >= RULES.comic.askHours * 3_600_000);

/** Its next day, from today on; null: no fixed day, or it has ended. */
export function nextOn(s: Followed, today: string): string | null {
  if (!s.weekday || s.ended) return null;
  const last = lastOn(s.weekday, today);
  return last === today && !(s.out_day && s.out_day >= today) ? today : addDays(last, 7);
}
/** What is new first (the newest on top), then what he can just read on, then the rest by its next day. */
export function inShelfOrder<T extends Followed & { title: string }>(list: readonly T[], today: string): T[] {
  const group = (s: T) => (hasNew(s) ? 0 : canRead(s) ? 1 : 2);
  return [...list].sort((a, b) => {
    const [g, h] = [group(a), group(b)];
    if (g !== h) return g - h;
    const by = g === 0 ? (b.out_day ?? '').localeCompare(a.out_day ?? '') : g === 2 ? (nextOn(a, today) ?? '9').localeCompare(nextOn(b, today) ?? '9') : 0;
    return by || a.title.localeCompare(b.title);
  });
}

export const wordFor = (s: Pick<Followed, 'kind'>): string => (s.kind === 'comic' ? 'Issue' : 'Chapter');
/** "Chapter 214" */
export const nextName = (s: Followed): string => `${wordFor(s)} ${nextChapter(s)}`;
/** The one line under its name. */
export function seriesLine(s: Followed, today: string): string {
  const n = waiting(s);
  if (!n) {
    if (s.ended) return 'You have read all of it';
    if (s.chapters_out === null) return `${nextName(s)} is next`;
    const on = nextOn(s, today);
    return on ? `Up to date. Next ${on === today ? 'one today' : `on ${dayName(s.weekday!)}`}` : 'Up to date';
  }
  if (s.ended || n > RULES.comic.few) return `${nextName(s)} is next`;
  if (n === 1) return `${nextName(s)} ${guessed(s) ? 'should be' : 'is'} out`;
  return `${wordFor(s)}s ${nextChapter(s)} to ${s.chapters_out} are out`;
}

/** What one counts for in the reading habit. */
export const chapterPages = (k: SeriesKind): number => (k === 'comic' ? RULES.comic.pages.issue : RULES.comic.pages.chapter);
/** "about five minutes", "about ten minutes": about a minute a page. */
export const chapterTime = (k: SeriesKind): string => `about ${k === 'comic' ? 'ten' : 'five'} minutes`;

/** The two lines on its own page: where he is, and one friendly thing about it. */
export function pageWords(s: Followed, today: string, evening: boolean): { line: string; say: string } {
  const n = waiting(s);
  const time = `A${chapterTime(s.kind).slice(1)}.`;
  const enough = `One is enough for ${evening ? 'tonight' : 'today'}.`;
  if (!n) {
    const line = seriesLine(s, today).split('. ')[0];
    if (s.ended) return { line, say: `That was the last ${wordFor(s).toLowerCase()}.` };
    if (s.chapters_out === null) return { line, say: time };
    const on = nextOn(s, today);
    return { line, say: on ? `The next one comes ${on === today ? 'today' : `on ${dayName(s.weekday!)}`}.` : s.source_out !== null ? 'I say when there is a new one.' : 'Set the day new ones come on, and I say when.' };
  }
  const line = `${nextName(s)} is next`;
  if (s.ended) return { line, say: `It has ended, so there is no hurry. ${enough}` };
  if (n > RULES.comic.few) return { line, say: enough };
  if (n > 1) return { line, say: `${n} are out. ${enough}` };
  const came = cameOn(s, today);
  return { line, say: came ? `It ${guessed(s) ? 'should have come' : 'came'} out ${came}. ${time}` : time };
}
/** "on Tuesday", "today": on its own day when it has one, else when it was seen; a week later nobody needs to know. */
function cameOn(s: Followed, today: string): string | null {
  if (!s.out_day) return null;
  const day = s.weekday ? lastOn(s.weekday, s.out_day) : s.out_day;
  if (day === today) return 'today';
  if (day === addDays(today, -1)) return 'yesterday';
  return day > addDays(today, -7) ? `on ${dayName(weekdayNo(day))}` : null;
}

/** 10 for each one read here, at least 50, at most 500. */
export function seriesFinishPoints(chapters: number): number {
  const { each, min, max } = RULES.comic.finish;
  return Math.min(max, Math.max(min, Math.round(Math.max(0, chapters)) * each));
}
/** Once for a series; it isn't a book, so it counts for no badge and no year goal. */
export function seriesFinishAward(id: string, chapters: number, day: string): AwardSlot {
  const n = seriesFinishPoints(chapters);
  return { kind: 'series_finished', refType: 'series', refId: id, day, xp: n, pts: n };
}

/** The reading log holds every page of a day; without the ones from chapters it is what he read in books. */
export function withoutComics<T extends { day: string; pages: number }>(logs: readonly T[], comics: readonly { day: string; pages: number }[]): T[] {
  if (!comics.length) return [...logs];
  const left = new Map<string, number>();
  for (const c of comics) left.set(c.day, (left.get(c.day) ?? 0) + c.pages);
  return logs.map((l) => {
    const off = Math.min(l.pages, left.get(l.day) ?? 0);
    if (off) left.set(l.day, left.get(l.day)! - off);
    return off ? { ...l, pages: l.pages - off } : l;
  });
}

/** "https://…" as he pasted it, or null. Nothing else opens from the app. */
export function safeLink(text: string): string | null {
  try {
    const u = new URL(text.trim());
    return u.protocol === 'https:' && u.hostname.includes('.') && !u.username && !u.password ? u.href : null;
  } catch {
    return null;
  }
}

/** Whose names and numbers these are, and its page there; null: typed in. */
export function sourcePage(s: { source: string | null; source_id: string | null }): { name: string; url: string } | null {
  if (!s.source_id || !/^\d{1,20}$/.test(s.source_id)) return null;
  // Their addresses have the number with 36 digits.
  if (s.source === 'mangaupdates') return { name: 'MangaUpdates', url: `https://www.mangaupdates.com/series/${BigInt(s.source_id).toString(36)}` };
  if (s.source === 'anilist') return { name: 'AniList', url: `https://anilist.co/manga/${s.source_id}` };
  if (s.source === 'comicvine') return { name: 'Comic Vine', url: `https://comicvine.gamespot.com/volume/4050-${s.source_id}/` };
  return null;
}

/** For a free half hour without a task that fits: the first one with something new. */
export function forAGap<T extends Followed & { id: string; title: string }>(list: readonly T[], today: string): { id: string; title: string; name: string; line: string; min: number } | null {
  const s = inShelfOrder(list, today).find(hasNew);
  return s ? { id: s.id, title: s.title, name: nextName(s), line: `${nextName(s)} of ${s.title} takes ${chapterTime(s.kind)}.`, min: chapterPages(s.kind) } : null;
}

export interface ToTell extends Followed {
  id: string;
  title: string;
  tell: boolean;
}
export interface ComicNews {
  day: string;
  ids: string[];
  title: string;
  body: string;
}
/** One note a day for all he wants to hear about: what came out that day. The ones that go by their weekday are known a week ahead. */
export function comicNews(list: readonly ToTell[], today: string, ahead = 6): ComicNews[] {
  const out: ComicNews[] = [];
  for (let i = 0; i <= ahead; i++) {
    const day = addDays(today, i);
    const of = list
      .filter((s) => s.tell && s.status === 'following' && !s.ended)
      .map((s) => (i ? { ...s, ...guessOut(s, day) } : s))
      .filter((s) => waiting(s) > 0 && s.out_day === day);
    if (!of.length) continue;
    const names = inShelfOrder(of, day).map((s) => s.title);
    out.push({
      day,
      ids: inShelfOrder(of, day).map((s) => s.id),
      title: of.length === 1 ? seriesLine(of[0], day) : `${['Two', 'Three', 'Four', 'Five', 'Six'][of.length - 2] ?? of.length} new chapters`,
      body: of.length === 1 ? `${names[0]}. A${chapterTime(of[0].kind).slice(1)}.` : `${names.length < 4 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`}.`,
    });
  }
  return out;
}

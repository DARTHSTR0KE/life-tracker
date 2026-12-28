// Manga, manhwa and comics through the Supabase Edge Function comic-search (supabase/functions/). It asks
// MangaUpdates (or AniList, or Comic Vine when its key is there); the app itself never asks these sites.
import { askAgain, SERIES_KINDS, type SeriesKind } from '../rules/comics';
import { RULES } from '../rules/config';
import { now } from '../data/clock';
import { db } from '../data/db';
import { guessChapters, takeNumbers } from '../data/seriesRepo';
import { getSupabase } from '../data/sync/supabase';

export interface ComicHit {
  source: string;
  sourceId: string;
  title: string;
  kind: SeriesKind;
  author: string | null;
  year: number | null;
  coverUrl: string | null;
  /** The newest one it knows. */
  out: number | null;
  ended: boolean;
  /** 1 Monday to 7 Sunday, from the last ones that came out; only a suggestion. */
  weekday: number | null;
}
const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const number = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
const https = (v: unknown): string | null => (typeof v === 'string' && v.startsWith('https://') ? v : null);

export function parseComicHit(json: unknown): ComicHit | null {
  const r = (json ?? {}) as Record<string, unknown>;
  const [source, sourceId, title] = [text(r.source), text(r.sourceId), text(r.title)];
  const kind = SERIES_KINDS.find((k) => k.value === r.kind)?.value;
  if (!source || !sourceId || !title || !kind) return null;
  const day = number(r.weekday);
  return { source, sourceId, title, kind, author: text(r.author), year: number(r.year), coverUrl: https(r.coverUrl), out: number(r.out), ended: r.ended === true, weekday: day && Number.isInteger(day) && day <= 7 ? day : null };
}
export function parseNumbers(json: unknown): { id: string; out: number | null; ended: boolean | null }[] {
  const rows = (json as { numbers?: unknown[] } | null)?.numbers;
  if (!Array.isArray(rows)) return [];
  return rows
    .map((r) => (r ?? {}) as Record<string, unknown>)
    .filter((r) => typeof r.id === 'string')
    .map((r) => ({ id: r.id as string, out: number(r.out), ended: typeof r.ended === 'boolean' ? r.ended : null }));
}

/** null: not signed in, offline, or no answer. Never throws. */
async function ask(body: object): Promise<unknown> {
  const sb = getSupabase();
  if (!sb || (typeof navigator !== 'undefined' && navigator.onLine === false)) return null;
  try {
    if (!(await sb.auth.getSession()).data.session) return null;
    const { data, error } = await sb.functions.invoke('comic-search', { body });
    return error ? null : data;
  } catch {
    return null;
  }
}
/** Hits for a name; null: it didn't answer (typing it in always works). */
export async function searchComics(q: string): Promise<ComicHit[] | null> {
  const data = (await ask({ q })) as { results?: unknown[] } | null;
  return Array.isArray(data?.results) ? data.results.map(parseComicHit).filter((h): h is ComicHit => !!h) : null;
}
/** The rest about one he picked: its day, and whether it has ended. */
export async function aboutComic(hit: ComicHit): Promise<ComicHit | null> {
  const data = (await ask({ about: { source: hit.source, id: hit.sourceId } })) as { result?: unknown } | null;
  return parseComicHit(data?.result);
}

/** The newest one of each hit: the list of hits comes without. */
export async function comicNumbers(hits: readonly ComicHit[]): Promise<Map<string, { out: number | null; ended: boolean | null }>> {
  const data = hits.length ? await ask({ check: hits.map((h) => ({ id: `${h.source}${h.sourceId}`, source: h.source, sourceId: h.sourceId })) }) : null;
  return new Map(parseNumbers(data).map((n) => [n.id, n]));
}

const WAIT_MS = 10 * 60_000;
let asked = 0;
/** Tests begin from nothing. */
export const forgetAsking = () => void (asked = 0);
/**
 * When the app opens or comes to the front: new chapters of the ones he follows, each at most every six
 * hours, all in one request. No answer: what was known stays, and nothing is said.
 */
export async function checkChapters(): Promise<void> {
  await guessChapters();
  const at = now().getTime();
  if (at - asked < WAIT_MS && at >= asked) return;
  const due = (await db.series.where('status').equals('following').toArray())
    .filter((s) => !s.deleted_at && askAgain(s, at))
    .sort((a, b) => (a.checked_at ?? '').localeCompare(b.checked_at ?? ''))
    .slice(0, RULES.comic.askMax);
  if (!due.length) return;
  asked = at;
  const data = await ask({ check: due.map((s) => ({ id: s.id, source: s.source, sourceId: s.source_id })) });
  if (data) await takeNumbers(due.map((s) => s.id), parseNumbers(data));
}

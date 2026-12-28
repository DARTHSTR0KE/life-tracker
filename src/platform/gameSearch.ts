// Game search (IGDB) and hours-to-beat (HowLongToBeat) through the Supabase Edge Functions
// igdb-search and hltb-lookup (supabase/functions/). The Twitch keys never reach the app.
import { getSupabase } from '../data/sync/supabase';

export interface GameHit {
  igdbId: number;
  title: string;
  year: number | null;
  coverUrl: string | null;
  platforms: string[];
}

/** Why a search gave nothing: the screen shows a plain line and always offers typing it in. */
export type SearchProblem = 'offline' | 'signed_out' | 'not_set_up' | 'failed';

export type GameSearch = { ok: true; results: GameHit[] } | { ok: false; problem: SearchProblem };

export function parseGameHits(json: unknown): GameHit[] {
  const rows = (json as { results?: unknown[] })?.results;
  if (!Array.isArray(rows)) return [];
  return rows
    .map((r) => r as Record<string, unknown>)
    .filter((r) => typeof r.igdbId === 'number' && typeof r.title === 'string')
    .map((r) => ({
      igdbId: r.igdbId as number,
      title: (r.title as string).trim(),
      year: typeof r.year === 'number' ? r.year : null,
      coverUrl: typeof r.coverUrl === 'string' ? r.coverUrl : null,
      platforms: Array.isArray(r.platforms) ? r.platforms.filter((p): p is string => typeof p === 'string') : [],
    }));
}

/** The story, with extras, everything: hours, null where nobody has said. */
export interface Lengths {
  hltb_main_hours: number;
  plus_hours: number | null;
  all_hours: number | null;
}
/** From hltb-lookup, or null for anything else (not found, site changed, bad answer). */
export function parseHltb(json: unknown): Lengths | null {
  const r = (json ?? {}) as { hours?: unknown; plus?: unknown; all?: unknown };
  const h = (x: unknown) => (typeof x === 'number' && x > 0 && x < 10_000 ? x : null);
  const main = h(r.hours);
  return main ? { hltb_main_hours: main, plus_hours: h(r.plus), all_hours: h(r.all) } : null;
}

async function signedIn(): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  return !!(await sb.auth.getSession()).data.session;
}

/** Search PS5 games (or every platform). Never throws. */
export async function searchGames(q: string, platform: 'ps5' | 'any' = 'ps5'): Promise<GameSearch> {
  const sb = getSupabase();
  if (!sb) return { ok: false, problem: 'not_set_up' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, problem: 'offline' };
  if (!(await signedIn())) return { ok: false, problem: 'signed_out' };
  try {
    const { data, error } = await sb.functions.invoke('igdb-search', { body: { q, platform } });
    if (error) {
      const status = (error as { context?: { status?: number } }).context?.status;
      return { ok: false, problem: status === 503 ? 'not_set_up' : status === 401 ? 'signed_out' : 'failed' };
    }
    return { ok: true, results: parseGameHits(data) };
  } catch {
    return { ok: false, problem: 'failed' };
  }
}

/** HowLongToBeat's lengths, or null. Never throws and never blocks adding a game. */
export async function lookupHours(title: string): Promise<Lengths | null> {
  const sb = getSupabase();
  if (!sb || !(await signedIn())) return null;
  try {
    const { data, error } = await sb.functions.invoke('hltb-lookup', { body: { q: title } });
    return error ? null : parseHltb(data);
  } catch {
    return null;
  }
}

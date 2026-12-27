// "Only my own things": what the app says and shows while everything about the two of them is hidden
// (docs/FEATURE-ROUND-3.md § 9). Nothing is deleted or changed; only what is on the screen.
import type { Picture } from './scene';

export type OnlyMine = 'off' | 'half' | 'hour' | 'tomorrow';

/** Until when, in ms. `wake`: when he gets up next. */
export const endsAt = (m: OnlyMine, now: number, wake: number): number | null => (m === 'off' ? null : m === 'half' ? now + 30 * 60_000 : m === 'hour' ? now + 60 * 60_000 : wake);
/**
 * Still hidden? The time being over is not enough: it comes back when the app is opened again (or was
 * out of sight), never while someone is looking at it.
 */
export const stillHidden = (until: number | null, now: number, openedAt: number): boolean => until !== null && (now < until || openedAt < until);

/** The same moment with only him in the picture. */
const SOLO: Partial<Record<Picture, Picture>> = {
  date: 'walk', movie: 'movie_1', apart: 'movie_1', wedding_2: 'wedding_1', dinner: 'eat', cinema_2: 'cinema_1', show_2: 'show', comic_2: 'comic',
  flight_2: 'flight', train_2: 'train', bus_2: 'bus', car_2: 'car', ferry_2: 'ferry', bike_2: 'bike',
};
export const soloOf = (p: Picture): Picture => SOLO[p] ?? p;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * A title without the two of them: "Date day" is a day out, "Movie night" a film, and the name he
 * keeps for his partner goes, with the "with" before it. What is left of nothing: the plain word.
 */
export function plainTitle(title: string, partner: string, what?: string): string {
  if (/^(date day|date night|date)$/i.test(title.trim())) return 'Day out';
  if (/^movie night\b/i.test(title.trim())) return 'Film';
  const names = [partner.trim(), 'Ar'].filter(Boolean).map(esc).join('|');
  const t = title.replace(new RegExp(`\\s*[,&+]?\\s*\\b(with|and|for)\\s+(${names})\\b(’s|'s)?`, 'gi'), '').replace(new RegExp(`\\b(${names})(’s|'s)?\\b\\s*`, 'gi'), '').replace(/\s{2,}/g, ' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : what === 'movie_night' ? 'Film' : 'Plan';
}

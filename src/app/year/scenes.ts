// Which picture each card of the wrap has, in which light, what stands under it and what it needs to load
// (art/wrap/tones.json: the ground and the letters that can be read on it).
import tones from '../../../art/wrap/tones.json';
import type { Picture } from '../../rules/scene';
import type { Light } from '../../rules/sun';
import type { WrapCard, Year } from '../../rules/year';
import { RULES } from '../../rules/config';
import { aboutPicture, art, filmOf, stillOf, WORLD, type PictureName } from '../../scenes/pictures';
import { lightOf } from '../../rules/scene';
import type { ThemeId } from '../../theme/vocabulary';
import type { FilmOut } from './WrapFilm';

export interface Tone {
  floor: string;
  ink: string;
  /** A darker ground where the floor alone is not calm enough for letters. */
  shade?: string;
}
type Scene = { film: PictureName; light: Light; once?: boolean } | { own: 'lights' | 'rocks' | 'books'; light: Light } | { flat: 'wall' | 'paper'; light: Light };

const SCENES: Record<Exclude<WrapCard, 'day'>, Scene> = {
  open: { film: 'wr_open', light: 'day' },
  world: { film: 'walk', light: 'day' },
  lights: { own: 'lights', light: 'night' },
  work: { film: 'work', light: 'day' },
  rocks: { own: 'rocks', light: 'day' },
  slabs: { film: 'wr_slabs', light: 'day' },
  back: { film: 'steps', light: 'night' },
  map: { film: 'wr_map', light: 'day', once: true },
  push: { film: 'pushups', light: 'night' },
  sleep: { film: 'sleep', light: 'night' },
  game: { film: 'game', light: 'night' },
  books: { own: 'books', light: 'day' },
  out: { flat: 'wall', light: 'night' },
  name: { film: 'wr_hero', light: 'day' },
  next: { film: 'chai', light: 'night' },
  keep: { flat: 'paper', light: 'day' },
};
export function sceneOf(card: WrapCard, y: Year): Scene {
  if (card !== 'day') return SCENES[card];
  const picture = y.day?.picture ?? 'date';
  return { film: picture, light: lightOf(picture, 'day') };
}

const FLAT: Record<'wall' | 'paper', Record<ThemeId, Tone>> = {
  wall: { vice: { floor: '#3d1c57', ink: '#fff6e6' }, skyline: { floor: '#1d315c', ink: '#fff6e6' }, firstlight: { floor: '#1f3f45', ink: '#fff6e6' } },
  paper: { vice: { floor: '#ffdcc8', ink: '#241433' }, skyline: { floor: '#dcebf8', ink: '#101c33' }, firstlight: { floor: '#eef0e2', ink: '#14272a' } },
};
export function toneOf(s: Scene, world: ThemeId): Tone {
  if ('flat' in s) return FLAT[s.flat][world];
  const all = tones[WORLD[world] as keyof typeof tones] as Record<string, Tone>;
  return all['own' in s ? s.own : `${s.light}/${s.film}`] ?? { floor: '#241433', ink: '#fff2e4' };
}

/** He walks from Mumbai to Goa between these two moments of the film; a shorter way ends earlier. */
const WAY = { from: 0.36, to: 4.44 };
/** The film goes slower at both ends: at which moment has he done this part of the way? */
const partOfWay = (x: number): number => 0.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, Math.max(0, x))) / 3);
export function filmOut(name: PictureName, light: Light, world: ThemeId, once?: boolean, km?: number): FilmOut {
  const part = km === undefined ? 1 : km / RULES.wrap.wayKm;
  return {
    still: stillOf('phone', world, light, name),
    film: filmOf('phone', world, light, name),
    stillAt: aboutPicture(name).stillAt,
    once,
    until: part < 1 ? WAY.from + (WAY.to - WAY.from) * partOfWay(part) : undefined,
  };
}
export const ownFile = (world: ThemeId, file: string): string => art(`wrap/${WORLD[world]}/${file}`);
export const ROCKS = (world: ThemeId): FilmOut => ({ still: ownFile(world, 'rocks-ro.webp'), film: ownFile(world, 'rocks-ro.webm'), stillAt: 0, once: true });

/** How each kind of day hangs on the wall: the light, and where the picture is cut. */
export const ON_WALL: Partial<Record<Picture, { light: Light; top: number }>> = { cinema_2: { light: 'night', top: 176 }, ferry_2: { light: 'day', top: 140 }, dinner: { light: 'night', top: 150 }, bike_2: { light: 'night', top: 170 } };
export const onWall = (p: Picture): { light: Light; top: number } => ON_WALL[p] ?? { light: lightOf(p, 'day'), top: 150 };

/** What to fetch while the card before is on. */
export function needs(card: WrapCard, y: Year): { films: string[]; stills: string[] } {
  const s = sceneOf(card, y);
  const w = y.world;
  const outs: FilmOut[] = card === 'world' ? y.worlds.map((x) => filmOut('walk', 'day', x.id)) : card === 'out' ? y.out.kinds.map((k) => filmOut(k.picture, onWall(k.picture).light, w)) : card === 'keep' ? [filmOut('wr_hero', 'day', w)] : 'film' in s ? [filmOut(s.film, s.light, w, s.once)] : 'own' in s && s.own === 'rocks' ? [ROCKS(w)] : [];
  const stills = 'own' in s && s.own === 'lights' ? ['lights.webp', 'lights-front.webp'] : 'own' in s && s.own === 'books' ? ['books-room.webp', 'books-ro.webp', 'books-ro-hold.webp'] : [];
  return { films: outs.flatMap((o) => (o.film ? [o.film] : [])), stills: [...outs.map((o) => o.still), ...stills.map((f) => ownFile(w, f))] };
}

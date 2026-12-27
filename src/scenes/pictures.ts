// Where the pictures are, and what is known about each: how long its film is, which frame the still
// picture shows, and whether it moves on the laptop (art/scenes.json).
import scenes from '../../art/scenes.json';
import { lightOf, type Picture } from '../rules/scene';
import type { Light } from '../rules/sun';
import type { ThemeId } from '../theme/vocabulary';

/** The pictures of the wrap and of Sunday evening are played the same way. */
export type PictureName = Picture | 'wr_open' | 'wr_slabs' | 'wr_map' | 'wr_hero' | 'wk_rocks';
export type Device = 'phone' | 'laptop';

export const WORLD: Record<ThemeId, string> = { vice: 'vice', skyline: 'skyline', firstlight: 'first-light' };
export const art = (path: string): string => `${import.meta.env.BASE_URL}art/${path}`;
/** A little drawing that every world has its own of: `worldArt('mentor', 'vice', '-calm')`. */
export const worldArt = (what: string, theme: ThemeId, more = ''): string => art(`ui/${what}-${WORLD[theme]}${more}.webp`);
/** Small and round, for the strip of the pop-up. */
export const roundArt = (name: Picture, theme: ThemeId, light: Light): string => art(`round/${theme}-${name === 'mentor' ? 'chai' : name}-${lightOf(name, light)}.webp`);

interface About {
  seconds: number;
  stillAt: number;
  laptop: string | null;
}
const ALL = scenes.scenes as Record<string, About>;
export const aboutPicture = (name: PictureName): About => ALL[name];

/** By day or by night, as far as this picture exists. */
export const litAs = (name: PictureName, light: Light): Light => (name.startsWith('wr_') ? 'day' : name.startsWith('wk_') ? 'night' : lightOf(name as Picture, light));
const file = (device: Device, theme: ThemeId, light: Light, name: PictureName, end: string) => art(`${device}/${WORLD[theme]}/${litAs(name, light)}/${name}.${end}`);
export const stillOf = (device: Device, theme: ThemeId, light: Light, name: PictureName): string => file(device, theme, light, name, 'webp');
/** Its film, or null where the picture stands still. */
export const filmOf = (device: Device, theme: ThemeId, light: Light, name: PictureName): string | null =>
  device === 'laptop' && ALL[name].laptop !== 'moves' ? null : file(device, theme, light, name, 'webm');

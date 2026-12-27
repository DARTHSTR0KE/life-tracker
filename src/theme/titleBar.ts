// The title bar of the Windows app has the colour of the page's top edge (docs/FEATURE-ROUND-3.md § 1).
import type { Light } from '../rules/sun';
import type { ThemeId } from './vocabulary';
import streets from './titleBar.json';

export interface TitleBar {
  bg: string;
  ink: string;
}
/** The rooms, and everything the table of the pictures doesn't name. */
const ROOM: Record<ThemeId, Record<Light, TitleBar>> = {
  vice: { day: { bg: '#fdf0e5', ink: '#2c2140' }, night: { bg: '#251840', ink: '#fff8f0' } },
  skyline: { day: { bg: '#f1f5f8', ink: '#15233a' }, night: { bg: '#13223d', ink: '#fff8f0' } },
  firstlight: { day: { bg: '#f7f3e9', ink: '#1c2b2e' }, night: { bg: '#16252c', ink: '#fff8f0' } },
};
/** What is on top: which picture, blurred behind a list, or under a card page. scripts/title-bar.mjs measured them. */
export function titleBarOf(theme: ThemeId, light: Light, seen: { name: string; blur?: boolean; card?: boolean } | null): TitleBar {
  const room = ROOM[theme][light];
  const known = streets[theme][light] as Record<string, string>;
  if (!seen) return room;
  const bg = seen.blur ? known[`${seen.name}~`] : ((seen.card ? known[`${seen.name}^`] : undefined) ?? known[seen.name]);
  return bg ? { bg, ink: room.ink } : room;
}

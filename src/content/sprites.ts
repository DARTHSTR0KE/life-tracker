import raw from '../../design/characters/sprites.json';
import type { ThemeId } from '../theme/vocabulary';

/**
 * The pixel characters from design/characters/sprites.json (the single source of truth: never
 * redraw them by hand). Each frame is 15 × 22 pixels, one string per row, '.' transparent, every
 * other letter a colour from the character's palette.
 */
export type CharacterId = keyof typeof raw.characters;
export type CharacterMode = 'idle' | 'walk' | 'cheer' | 'wave' | 'sleep' | 'hop';

interface CharacterDef {
  theme?: string;
  name: string;
  palette: Record<string, string>;
  frames: Record<string, string[]>;
}

const characters = raw.characters as unknown as Record<CharacterId, CharacterDef>;
const animations = raw.animations as unknown as Record<CharacterMode, { frames: string[] }>;

export const SPRITE_SIZE = { w: raw.size.w, h: raw.size.h } as const;

/** The default character for each theme: Rio (Vice Nights), Ash (First Light). */
export const THEME_CHARACTER: Record<ThemeId, CharacterId> = { vice: 'rio', firstlight: 'ash' };

export function characterName(id: CharacterId): string {
  return characters[id].name;
}

/** The still frame for a mode: its first frame (what Reduce motion shows, and all Phase 3 shows). */
export function stillFrameName(mode: CharacterMode): string {
  return animations[mode]?.frames[0] ?? 'idleA';
}

export interface Pixel {
  x: number;
  y: number;
  color: string;
}

/** Coloured pixels of one frame; unknown letters and '.' are transparent. */
export function framePixels(id: CharacterId, frame: string): Pixel[] {
  const c = characters[id];
  const rows = c.frames[frame] ?? c.frames.idleA ?? [];
  const out: Pixel[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = c.palette[row[x]];
      if (color) out.push({ x, y, color });
    }
  });
  return out;
}

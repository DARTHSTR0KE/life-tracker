import type { ThemeId } from './vocabulary';

/**
 * The few layout choices that differ per theme (docs/DESIGN-THEMES-V2.md). Everything else is
 * tokens (src/theme/*.css) and words (vocabulary.ts). Screens read this instead of checking a theme id.
 */
export interface ThemeLayout {
  /** 'soft' = Vice's rounded look; 'sharp' = the square-cornered look the other three share. */
  look: 'soft' | 'sharp';
  /** Bottom nav: Vice keeps five tabs (with Shop); the others end with More. */
  nav: 'five' | 'more';
  /** Today's hero: Vice sunset, First Light big number, Skyline red block, Frontier chapter page. */
  hero: 'sunset' | 'cover' | 'bar' | 'chapter';
  /** Habits on Today: rings (Vice, Skyline) or tick rows (First Light, Frontier). */
  habits: 'rings' | 'rows';
  /** Level shown with leading zeros ("Clearance 004"). */
  padLevel: boolean;
  /** Segmented level bar under the hero ("004 of 007"). */
  levelSegments: boolean;
  /** Row icons: round (Vice) or square. */
  rowIcon: 'round' | 'rounded';
  /** Pictures shown in black and white (Frontier). */
  mono: boolean;
  /** Screen titles: plain, with a small eyebrow label (First Light), or in a red top bar (Skyline). */
  title: 'plain' | 'eyebrow' | 'bar';
  /** Browser / status-bar colour. */
  colour: string;
}

export const LAYOUT: Record<ThemeId, ThemeLayout> = {
  vice: { look: 'soft', nav: 'five', hero: 'sunset', habits: 'rings', padLevel: false, levelSegments: false, rowIcon: 'round', mono: false, title: 'plain', colour: '#111222' },
  firstlight: { look: 'sharp', nav: 'more', hero: 'cover', habits: 'rows', padLevel: true, levelSegments: true, rowIcon: 'rounded', mono: false, title: 'eyebrow', colour: '#0E0B09' },
  skyline: { look: 'sharp', nav: 'more', hero: 'bar', habits: 'rings', padLevel: false, levelSegments: false, rowIcon: 'rounded', mono: false, title: 'bar', colour: '#0A1A22' },
  frontier: { look: 'sharp', nav: 'more', hero: 'chapter', habits: 'rows', padLevel: false, levelSegments: false, rowIcon: 'rounded', mono: true, title: 'plain', colour: '#0E0E0E' },
};

/** A level as the theme writes it: "12", or "012" where the theme pads it. */
export function levelLabel(theme: ThemeId, level: number): string {
  return LAYOUT[theme].padLevel ? String(level).padStart(3, '0') : String(level);
}

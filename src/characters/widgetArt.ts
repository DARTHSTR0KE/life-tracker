import type { CharacterId, Pose } from './draw';

/**
 * The character pictures the Android widgets use (pre-rendered PNGs, scripts/widget-art.mjs):
 * each theme's character in the widget poses, plus a round avatar. The couple waits for Phase 7.
 */
// Kept as a plain list (no imports) so scripts/widget-art.mjs can run it under Node; a test checks
// it matches each theme's character in CAST.
export const WIDGET_ART_IDS: readonly CharacterId[] = ['rio', 'ash', 'kai', 'cole'];
export const WIDGET_ART_POSES: readonly Pose[] = ['idle', 'wave', 'cheer', 'sleep'];

/** A short hash of a picture's markup (FNV-1a), so a test can tell when a PNG is out of date. */
export function artHash(markup: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < markup.length; i++) {
    h ^= markup.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** The couples per theme for the special-day widgets (companion, partner), as in CAST. */
export const COUPLE_ART: Readonly<Record<string, readonly [CharacterId, CharacterId]>> = {
  vice: ['rio', 'mia'],
  firstlight: ['ash', 'noor'],
  skyline: ['kai', 'zara'],
  frontier: ['cole', 'rose'],
};
/** The scenes, as in src/rules/coupleWidgets.ts COUPLE_SCENES. */
export const COUPLE_ART_SCENES = ['sway', 'highfive', 'movie', 'together'] as const;
/** Each scene's pose and prop for both characters. */
export const COUPLE_POSE: Record<(typeof COUPLE_ART_SCENES)[number], { pose: Pose; prop?: 'popcorn' }> = {
  sway: { pose: 'idle' },
  highfive: { pose: 'cheer' },
  movie: { pose: 'hold', prop: 'popcorn' },
  together: { pose: 'idle' },
};

const HEART = '<path d="M12 21s-7-4.4-9.5-9C.8 8.6 2.6 4 6.6 4c2.3 0 3.8 1.3 5.4 3.2C13.6 5.3 15.1 4 17.4 4c4 0 5.8 4.6 4.1 8-2.5 4.6-9.5 9-9.5 9z" fill="#FF7AA2"/>';

/** One still picture of the couple: the companion, the partner mirrored, leaning in a little. */
export function coupleMarkup(companion: string, partner: string, scene: (typeof COUPLE_ART_SCENES)[number]): string {
  const tilt = scene === 'sway' ? 4 : 0;
  const gap = scene === 'movie' ? 150 : 120;
  const width = 200 + gap;
  const heart = scene === 'together' || scene === 'sway' ? `<g transform="translate(${width / 2 - 18} 2) scale(1.5)">${HEART}</g>` : '';
  const spark = scene === 'highfive' ? `<text x="${width / 2}" y="34" text-anchor="middle" font-size="34" fill="#FFD37A">✦</text>` : '';
  return (
    `<g transform="rotate(${-tilt} 100 320)">${companion}</g>` +
    `<g transform="translate(${width} 0) scale(-1 1) rotate(${-tilt} 100 320)">${partner}</g>` +
    heart +
    spark
  );
}
export const coupleWidth = (scene: (typeof COUPLE_ART_SCENES)[number]) => 200 + (scene === 'movie' ? 150 : 120);

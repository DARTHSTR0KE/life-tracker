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

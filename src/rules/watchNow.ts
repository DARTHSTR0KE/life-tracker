// What the watch face shows from now on: the same picture and the same light as the phone, worked out
// ahead (docs/FEATURE-ROUND-3.md § 11), so the face changes by itself while nothing wakes up.
import { pictureNumber } from './watchPictures';
import { sceneAt, sceneTimes, type SceneAhead } from './widgetMoments';

export interface WatchNow {
  /** From when (ms); the first one: since before. */
  from: number;
  /** Which picture (watchPictures.ts). */
  n: number;
  night: boolean;
}
/** How far ahead. */
export const NOW_HOURS = 36;
/** Looked at this often, besides the moments at which something is known to change. */
const STEP = 5 * 60_000;
const HOUR = 3_600_000;

/** The changes, and until when they are known. The end is a round one: the same day again gives the same list, and the watch hears nothing new. */
export function watchNow(i: SceneAhead): { list: WatchNow[]; to: number } {
  const to = Math.ceil((i.now + NOW_HOURS * HOUR) / (6 * HOUR)) * 6 * HOUR;
  const steps = Array.from({ length: Math.floor((to - i.now) / STEP) + 1 }, (_, k) => (Math.floor(i.now / STEP) + k + 1) * STEP);
  const times = [...new Set([...sceneTimes(i), ...steps])].filter((t) => t < to).sort((a, b) => a - b);
  const list: WatchNow[] = [];
  for (const t of times) {
    const { picture, light } = sceneAt(i, t);
    const next = { from: list.length ? t : 0, n: pictureNumber(picture), night: light === 'night' };
    const last = list.at(-1);
    if (last?.n !== next.n || last.night !== next.night) list.push(next);
  }
  return { list, to };
}

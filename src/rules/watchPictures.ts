// The pictures of the watch face (art/watch/now/now.json): their numbers, and which of the two faces
// of a world can move them (docs/FEATURE-ROUND-3.md § 11).
import { PICTURES, type Picture } from './scene';
import type { WatchKind } from './watchHours';

/** He asks nothing on his wrist: tea with him instead. */
const ON_WATCH: Partial<Record<Picture, Picture>> = { mentor: 'chai' };
const NUMBERED = PICTURES.filter((p) => !ON_WATCH[p]);
export const pictureNumber = (p: Picture): number => NUMBERED.indexOf(ON_WATCH[p] ?? p) + 1;
/** These move on the face for special days only; everything together is more than a face may hold. */
export const SPECIAL: readonly Picture[] = ['date', 'movie', 'apart', 'movie_1'];
const SPECIAL_NUMBERS = SPECIAL.map(pictureNumber);
export const faceOf = (n: number): WatchKind => (SPECIAL_NUMBERS.includes(n) ? 'special' : '');

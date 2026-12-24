// The watch face's day, in one place (docs/FEATURE-WATCH-FACE.md § 1 to 3): the road, and what Ro
// does by the clock. Used by the snapshot for the watch and by scripts/watch-faces.mjs, which
// draws the faces from it, so this file imports nothing.

/** The road runs from here to here (26 is 02:00). In between the car moves; the rest it stands at the end. */
export const ROAD = { from: 9, to: 26, angle: 210, sweep: 300 } as const;
/** The face for the hours, first match wins. `days`: 1 is Sunday, as the Watch Face Format counts. */
export const SCENES = {
  sleep: { from: 2, to: 9 },
  walk: { from: 9, to: 11 },
  /** Monday to Friday. After sunset the lamp is on (`evening`). */
  work: { from: 11, to: 23 },
  /** Saturday and Sunday, then he plays. */
  read: { from: 11, to: 13 },
} as const;
export const WEEKEND: readonly number[] = [1, 7];

export type WatchScene = 'walk' | 'work' | 'evening' | 'read' | 'game' | 'sleep' | 'date' | 'datenight' | 'movie' | 'apart';
/** The special faces; '' is every day. */
export type WatchKind = '' | 'date' | 'movie' | 'apart';
export const WATCH_KINDS: readonly WatchKind[] = ['', 'date', 'movie', 'apart'];
/** Bright pictures: the words on them are dark. On the others they are light. */
export const BRIGHT: readonly WatchScene[] = ['walk', 'work', 'read', 'date'];

/**
 * Sunset in Mumbai in minutes after midnight, from the day of the year alone: `at[0] + at[1] cos x +
 * at[2] sin x + at[3] cos 2x + at[4] sin 2x`, with x = `year` × the day. A face can work out this
 * much by itself. It is `sunTimes` (sun.ts) to within two minutes; the test says so.
 */
export const SUNSET = { year: 0.0172142, at: [1122.74, -33.73, 12.88, 2.81, 9.4] } as const;
/** Before this hour it is still last night. */
export const DAWN = 6;
export function sunsetOn(dayOfYear: number): number {
  const x = SUNSET.year * dayOfYear;
  const [a, b, c, d, e] = SUNSET.at;
  return a + b * Math.cos(x) + c * Math.sin(x) + d * Math.cos(2 * x) + e * Math.sin(2 * x);
}
export const isNight = (hour: number, minute: number, dayOfYear: number): boolean => hour < DAWN || hour * 60 + minute >= sunsetOn(dayOfYear);

/** The hour on the road: 00:30 is 24.5, while it is still last night. */
export const roadHour = (hour: number, minute = 0): number => (hour < ROAD.to - 24 ? hour + 24 : hour) + minute / 60;
export const parked = (hour: number): boolean => hour >= ROAD.to - 24 && hour < ROAD.from;
/** Clock angle, 0 at the top. Before the road starts: its start; after it: its end. */
export const roadAngle = (h: number): number => ROAD.angle + ((Math.min(ROAD.to, Math.max(ROAD.from, h)) - ROAD.from) / (ROAD.to - ROAD.from)) * ROAD.sweep;

/** What Ro does on the everyday face. weekday: 1 (Sunday) to 7; night: the sun has set. */
export function watchScene(hour: number, weekday: number, night = false): WatchScene {
  const is = (s: { from: number; to: number }) => hour >= s.from && hour < s.to;
  if (is(SCENES.sleep)) return 'sleep';
  if (is(SCENES.walk)) return 'walk';
  if (WEEKEND.includes(weekday)) return is(SCENES.read) ? 'read' : 'game';
  return !is(SCENES.work) ? 'game' : night ? 'evening' : 'work';
}

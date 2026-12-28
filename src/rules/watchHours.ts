// The watch face's day, in one place (docs/FEATURE-WATCH-FACE.md § 1 to 3): the road, and what Ro
// does by the clock while the phone has said nothing (docs/FEATURE-ROUND-3.md § 11). Used by the snapshot for the watch and by scripts/watch-faces.mjs, which
// draws the faces from it, so this file imports nothing.

/** The road runs from here to here (26 is 02:00). In between the car moves; the rest it stands at the end. */
export const ROAD = { from: 9, to: 26, angle: 210, sweep: 300 } as const;
/** What he does by the clock, first match wins; the rest of the time he plays. */
export const SCENES = {
  sleep: { from: 2, to: 9 },
  walk: { from: 9, to: 11 },
  /** Monday to Friday. */
  work: { from: 11, to: 23 },
  /** Saturday and Sunday. */
  read: { from: 11, to: 13 },
} as const;

/** A world has two faces with the same pictures: '' moves what is on every day, the other a day out or a film for two. */
export type WatchKind = '' | 'special';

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
/** Clock angle, 0 at the top. Before the road starts: its start; after it: its end. */
export const roadAngle = (h: number): number => ROAD.angle + ((Math.min(ROAD.to, Math.max(ROAD.from, h)) - ROAD.from) / (ROAD.to - ROAD.from)) * ROAD.sweep;

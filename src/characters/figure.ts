// Ro and Ar, drawn in code (ported from design/final/source; checked against design/final/cast
// in figure.test.ts). A figure stands in a 200 × 320 box with its feet at 306.
import type { ThemeId } from '../theme/vocabulary';
import { glasses, mouthShape, type Mood, type Mouth } from './face';
import { hair, sunHat } from './hair';
import { earring, LOOKS, LOOSE_TIE, rimOf, shade, shoe, type Look, type Who } from './looks';
import { circle, dark, ellipse, group, limb, path, rect, stroke } from './svg';

export type { Mood, Mouth } from './face';
export type { Who } from './looks';

type Joint = readonly [upper: number, lower: number];
/** Angles in degrees for left/right arm and leg, and how far the body lifts. */
export interface Pose {
  la: Joint;
  ra: Joint;
  ll: Joint;
  rl: Joint;
  bob?: number;
}
const STAND: Pose = { la: [8, -10], ra: [-8, 10], ll: [3, 0], rl: [-3, 0] };
const pose = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });
export const POSES = {
  stand: STAND,
  cool: pose({ la: [26, -78], ra: [-10, 14], ll: [6, 0], rl: [-8, 4] }),
  wave: pose({ la: [10, -14], ra: [-128, -34] }),
  cheer: pose({ la: [142, 24], ra: [-142, -24], ll: [12, -10], rl: [-12, 10], bob: -10 }),
  walk0: pose({ la: [-30, -24], ra: [30, -30], ll: [-26, 4], rl: [24, 22] }),
  walk1: pose({ la: [-12, -20], ra: [12, -24], ll: [-8, 2], rl: [4, 40], bob: -4 }),
  walk2: pose({ la: [30, -30], ra: [-30, -24], ll: [24, 22], rl: [-26, 4] }),
  walk3: pose({ la: [12, -24], ra: [-12, -20], ll: [4, 40], rl: [-8, 2], bob: -4 }),
  hold: pose({ la: [14, -96], ra: [-14, 96] }),
  reach: pose({ la: [8, -10], ra: [-96, 6], ll: [8, 0], rl: [-6, 0] }),
  sit: pose({ la: [18, -80], ra: [-18, 80], ll: [-74, 74], rl: [-86, 86] }),
  swing: pose({ la: [168, 6], ra: [150, 30], ll: [26, 46], rl: [-34, 60] }),
  pairLeft: pose({ ra: [-78, -14], ll: [8, 4], rl: [-14, 16] }),
  pairRight: pose({ la: [14, -20], ra: [-70, -20], ll: [16, -4], rl: [-6, 22] }),
  dance: pose({ la: [110, 40], ra: [-60, -50], ll: [18, 10], rl: [-22, 30], bob: -3 }),
  climb: pose({ la: [172, 4], ra: [176, -4], ll: [20, 30], rl: [-16, 40] }),
  /** Hanging from a line by both hands (the Skyline route mark). */
  line: pose({ la: [172, 4], ra: [176, -4], ll: [20, 30], rl: [-16, 40] }),
  hang: pose({ la: [20, -90], ra: [-20, 90], ll: [20, -40], rl: [-20, 40] }),
} as const satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;

export interface FigureOptions {
  pose?: PoseName;
  mood?: Mood;
  mouth?: Mouth;
  /** Degrees the head tilts. */
  tilt?: number;
  shadow?: boolean;
  legs?: boolean;
  /** First Light after 20:00: Ro's bow tie comes loose. */
  looseTie?: boolean;
}

/** The mouth that goes with a mood when only the face shows (icons, avatars). */
export const mouthFor = (mood: Mood): Mouth =>
  mood === 'focus' || mood === 'ring' || mood === 'sleep' ? 'flat' : mood === 'happy' || mood === 'star' || mood === 'play' ? 'open' : mood === 'wink' ? 'smirk' : mood === 'wow' ? 'none' : 'smile';

const [THIGH, SHIN, HEAD] = [46, 42, 0.9];
const SCALE = 306 / 327;

export function skinOf(who: Who, theme: ThemeId): string {
  return LOOKS[theme][who].skin;
}

export function figure(who: Who, theme: ThemeId, o: FigureOptions = {}): string {
  const look: Look = o.looseTie && who === 'ro' && theme === 'firstlight' ? LOOSE_TIE : LOOKS[theme][who];
  const { mood = 'open', mouth = 'smile', tilt = 0, shadow = true, legs = true } = o;
  const p: Pose = POSES[o.pose ?? 'stand'];
  const bob = p.bob ?? 0;
  const rim = rimOf(theme);
  const turn = 5;
  const skin = shade(look.skin, rim, 0.3);
  const { kind = 'trouser', c: legColour, w = 22, flare = 17 } = look.leg;

  const leg = (x: number, [upper, lower]: Joint, far: boolean) => {
    const s = far ? dark(look.skin, 0.26) : look.skin;
    const c = far ? dark(legColour, 0.28) : legColour;
    const foot = group(shoe(look.shoe[0], look.shoe[1], look.shoe[2], far), 0, SHIN + 4, -lower - upper);
    const shin = limb(SHIN, kind === 'trouser' ? w - 3 : 14, kind === 'trouser' ? flare : 12, kind === 'trouser' ? c : s);
    const knee = group(shin + foot, 0, THIGH, lower);
    const thigh = kind === 'shorts'
      ? limb(THIGH, 15, 14, s) + path(`M${-w / 2 - 1},0 A${w / 2 + 1},${w / 2 + 1} 0 0 1 ${w / 2 + 1},0 L${w / 2 + 3},${THIGH - 6} H${-w / 2 - 3}Z`, c)
      : limb(THIGH, w, w - 3, kind === 'bare' ? s : c);
    return group(kind === 'shorts' ? knee + thigh : thigh + knee, x, 222 + bob, upper);
  };
  const arm = (x: number, [upper, lower]: Joint, far: boolean) => {
    const f = (c: string) => (far ? dark(c, 0.24) : c);
    const [sleeve, fore, cuff] = look.arm;
    const elbow = limb(24, 16, 13, f(fore)) + (cuff ? rect(-8, 18, 16, 6, 3, cuff) : '') + circle(0, 31, 9.5, f(look.skin));
    return group(group(elbow, 0, 28, lower) + limb(28, 21, 18, f(sleeve)), x, 166 + bob, upper);
  };

  let body = skin.defs + (shadow ? ellipse(102, 239 + THIGH + SHIN, 46, 6, '#000', 'opacity=".28"') : '');
  if (legs) body += leg(91, p.ll, true) + leg(111, p.rl, false);
  if (legs && look.skirt) body += group(look.skirt(THIGH + SHIN - 68), 0, bob);
  body += arm(68, p.la, true) + group(look.torso(skin.fill, rim), 0, bob);

  const [hairBack, hairFront] = hair(look.hair[0], shade(look.hair[1], rim, 0.3));
  const face =
    ellipse(49, 102, 8, 11, dark(look.skin, 0.15)) + ellipse(152, 102, 7, 10, look.skin) + path('M50,92 C50,58 72,42 101,42 C130,42 152,58 152,92 C152,128 132,152 102,154 C70,152 50,128 50,92Z', skin.fill) +
    stroke(`M${104 + turn},112 q7,8 -2,10`, dark(look.skin, 0.35), 3.5) + mouthShape(mouth, turn, look.lip) +
    ellipse(66 + turn, 134, 9, 5, '#FF5C6E', 'opacity=".28"') + ellipse(136 + turn * 0.4, 134, 8, 5, '#FF5C6E', 'opacity=".28"');
  const front = face + earring(look.ear) + glasses(theme, look.frame[0], look.frame[1], 72 + turn, 132 + turn, mood) + hairFront + (look.sunHat ? sunHat('#FFF1DC', '#FF4F8B', dark('#FFF1DC', 0.16)) : '');
  const head = (s: string) => `<g transform="translate(${(101 * (1 - HEAD)).toFixed(2)} ${(152 * (1 - HEAD) + bob).toFixed(2)}) scale(${HEAD}) rotate(${tilt} 101 150)">${s}</g>`;

  return `<g transform="translate(${(102 * (1 - SCALE)).toFixed(2)} 0) scale(${SCALE.toFixed(4)})">${head(hairBack)}${body}${head(front)}${arm(134, p.ra, false)}</g>`;
}

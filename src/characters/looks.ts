// What Ro and Ar wear in each world. Same two people everywhere: same skin and hair.
import type { ThemeId } from '../theme/vocabulary';
import { petals, RIM, type Frame } from './face';
import type { HairStyle } from './hair';
import { circle, dark, each, light, linear, mix, n, path, radial, rect, stroke } from './svg';

export type Who = 'ro' | 'ar';

/** A volume gradient for a colour: ready defs, the fill and the highlight. */
export interface Shade {
  defs: string;
  fill: string;
  high: string;
}
export function shade(c: string, rim: string, k = 0.34): Shade {
  const [defs, fill] = radial([[0, light(c, 0.12)], [0.55, c], [0.88, dark(c, k * 0.7)], [0.96, mix(dark(c, 0.15), rim, 0.4)], [1, mix(c, rim, 0.7)]], 0.36, 0.36, 0.78);
  return { defs, fill, high: light(c, 0.5) };
}

type ShoeKind = 'slide' | 'sandal' | 'sneaker' | 'high' | 'loafer' | 'heel';
export function shoe(kind: ShoeKind, a: string, b: string, far: boolean): string {
  const c = far ? dark(a, 0.18) : a;
  switch (kind) {
    case 'slide': return rect(-12, 9, 39, 6, 3, b) + path('M0,9 Q4,-3 14,-2 Q22,2 22,9Z', c);
    case 'sandal': return rect(-12, 10, 38, 4.5, 2, c) + stroke('M-2,10 Q8,-6 18,10', b, 4.5);
    case 'sneaker': return path('M-11,-6 L10,-6 Q26,0 27,11 L-12,11Z', c) + rect(-13, 9, 41, 5, 2.5, b);
    case 'high': return path('M-12,-22 H10 L12,-6 Q27,0 28,11 L-13,11Z', c) + rect(-14, 9, 43, 5, 2.5, b) + stroke('M2,-16 h7 M2,-10 h8', b, 2.4);
    case 'loafer': return path('M-11,-2 L9,-3 Q27,2 28,12 L-12,12Z', c) + rect(-13, 11, 42, 3, 1.5, b) + stroke('M6,1 l9,3', b, 2.6);
    case 'heel': return path('M-8,-2 L6,-2 Q22,6 26,13 L10,13 L-2,5 L-6,14 L-9,14Z', c);
  }
}

export interface Look {
  skin: string;
  hair: [HairStyle, string];
  frame: [Frame, string];
  lip?: string;
  ear?: 'stud';
  sunHat?: boolean;
  leg: { kind?: 'trouser' | 'shorts' | 'bare'; c: string; w?: number; flare?: number };
  /** Sleeve, lower arm, cuff. */
  arm: [string, string, string | null];
  shoe: [ShoeKind, string, string];
  torso: (skin: string, rim: string) => string;
  skirt?: (extra: number) => string;
}

const RO_SKIN = '#A9683F';
const AR_SKIN = '#D2935F';
const RO_HAIR = '#85828D';
const AR_HAIR = '#2A1826';

const BODY = 'M66,164 Q68,150 84,148 H118 Q134,150 136,164 L132,232 Q100,240 70,232Z';
const collar = (skin: string) => path('M86,147 Q101,168 116,147Z', skin);
const shirt = (c: string, extra: string) => (skin: string, rim: string) => {
  const s = shade(c, rim);
  return s.defs + path(BODY, s.fill) + collar(skin) + extra;
};
const openJacket = (c: string, tee: string, extra: string) => (_skin: string, rim: string) => {
  const s = shade(c, rim);
  return s.defs + path('M80,148 H122 L118,232 H82Z', tee) + path('M84,148 Q66,150 66,166 L68,236 Q80,240 90,236 L86,186Z M118,148 Q136,150 136,166 L134,236 Q122,240 112,236 L117,186Z', s.fill) + extra;
};
const closedJacket = (c: string, under: string, lapel: string, tie: string, extra = '') => (_skin: string, rim: string) => {
  const s = shade(c, rim);
  return s.defs + path(BODY, s.fill) + path('M86,147 L101,206 L116,147Z', under) + path('M86,146 Q74,166 100,212 L88,160Z M116,146 Q128,166 102,212 L114,160Z', lapel) + tie + circle(101, 218, 2.4, '#C9A35A') + extra;
};

const palms = (c: string) =>
  each([[82, 176], [120, 186], [86, 212], [116, 222]], ([x, y]) => stroke(`M${x},${y} q5,-7 11,-3 M${x},${y} q-5,-7 -11,-3 M${x},${y} q7,-1 9,6 M${x},${y} q-7,-1 -9,6 M${x},${y} v13`, c, 2.6));
const hood = (c: string) => path('M70,152 Q101,182 132,152 Q126,136 101,138 Q76,136 70,152Z', c);
const camera = stroke('M78,150 Q84,196 100,206 Q118,196 124,150', '#0D1126', 4) + rect(87, 200, 27, 19, 4, '#0D1126') + circle(100.5, 209.5, 6.5, '#36D6F2') + circle(100.5, 209.5, 3, '#0B1E4A');
const BOW_INK = '#0B0B12';
const bow = path('M101,158 L86,150 V167Z M101,158 L116,150 V167Z', BOW_INK) + circle(101, 158, 4, BOW_INK);
/** After 20:00 the bow tie hangs loose (a little secret). */
const looseBow = path('M88,148 Q94,154 99,157 L95,192 L89,186 L85,190Z M114,148 Q108,154 103,157 L107,186 L112,181 L117,185Z', BOW_INK);

/** The yellow sundress: bodice and skirt. */
const SUN: [string, string] = ['#FFD04A', '#FF9A3D'];
const sundressTop = (skin: string) =>
  path('M84,148 Q101,142 118,148 L124,170 H78Z', skin) + path('M76,152 L88,150 L101,170 L114,150 L126,152 L130,180 L126,210 H76 L72,180Z', SUN[0]) + each([[86, 190], [114, 184]], ([x, y]) => petals(x, y, 5.4, '#FFF', '#FF4F8B', 4, 3));
const sundressSkirt = (extra: number) => {
  const [hem, spread] = [52, 24];
  const h = 206 + hem + extra * 0.4;
  const [defs, g] = linear([[0, SUN[0]], [1, SUN[1]]]);
  return defs + path(`M76,204 Q101,212 126,204 Q${132 + spread * 0.5},${n((204 + h) / 2)} ${126 + spread},${n(h)} Q101,${n(h + 10)} ${76 - spread},${n(h)} Q${70 - spread * 0.5},${n((204 + h) / 2)} 76,204Z`, g);
};

const DENIM = '#3E6CC0';
export const LOOKS: Record<ThemeId, Record<Who, Look>> = {
  vice: {
    ro: {
      skin: RO_SKIN, hair: ['ro_beach', RO_HAIR], frame: ['square', '#FFC23D'],
      leg: { kind: 'shorts', c: '#FF8A5B', w: 26 }, arm: ['#19B8A6', RO_SKIN, null], shoe: ['slide', '#FFF', '#FF4F8B'],
      torso: shirt('#19B8A6', path('M86,147 L74,156 L92,176Z M116,147 L128,156 L110,176Z', '#3FD6C4') + palms('#FFF1DC')),
    },
    ar: {
      skin: AR_SKIN, hair: ['hatlong', AR_HAIR], sunHat: true, frame: ['cat', '#FF4F8B'], lip: '#E0318C',
      leg: { kind: 'bare', c: '#000' }, arm: [AR_SKIN, AR_SKIN, null], shoe: ['sandal', '#C98A4E', '#FFF1DC'],
      torso: sundressTop, skirt: sundressSkirt,
    },
  },
  skyline: {
    ro: {
      skin: RO_SKIN, hair: ['ro_city', RO_HAIR], frame: ['round', '#E4304A'],
      leg: { c: '#4A6FB0' }, arm: ['#223056', '#223056', '#E4304A'], shoe: ['sneaker', '#FFF', '#E4304A'],
      torso: openJacket('#223056', '#E4304A', hood('#B0213A') + camera),
    },
    ar: {
      skin: AR_SKIN, hair: ['buns', AR_HAIR], frame: ['hex', '#E4304A'], lip: '#C9304F', ear: 'stud',
      leg: { c: DENIM, w: 26, flare: 22 }, arm: ['#FFF', AR_SKIN, null], shoe: ['high', '#FFD04A', '#FFF'],
      torso: shirt('#FFF', each([160, 172], (y) => stroke(`M68,${y} Q101,${y + 8} 134,${y}`, '#E4304A', 5)) + path('M80,180 Q101,186 122,180 L134,206 L132,236 Q101,242 70,236 L68,206Z', DENIM) +
        stroke('M82,184 L80,150 M120,184 L122,150', DENIM, 8) + circle(83, 186, 3.4, '#FFD04A') + circle(119, 186, 3.4, '#FFD04A') + rect(90, 196, 22, 16, 3, '#2F559C')),
    },
  },
  firstlight: {
    ro: {
      skin: RO_SKIN, hair: ['ro_formal', RO_HAIR], frame: ['round', '#E9B45C'],
      leg: { c: '#17151D' }, arm: ['#F6EFE2', '#F6EFE2', '#FFF'], shoe: ['loafer', '#0B0B12', '#2B2A36'],
      torso: closedJacket('#F6EFE2', '#FFF', '#E2D6C0', bow, circle(124, 172, 5.5, '#C4263A') + stroke('M124,177 l-2,8', '#2F7D4F', 2.4)),
    },
    ar: {
      skin: AR_SKIN, hair: ['fringe', AR_HAIR], frame: ['square', '#E9B45C'], lip: '#C9304F', ear: 'stud',
      leg: { c: '#F1E8D8', flare: 25 }, arm: ['#F1E8D8', '#F1E8D8', null], shoe: ['heel', '#17101A', '#17101A'],
      torso: closedJacket('#F1E8D8', AR_SKIN, '#DCCFB8', stroke('M90,150 Q101,176 112,150', '#E9B45C', 2.6)),
    },
  },
};
/** First Light's Ro late in the evening. */
export const LOOSE_TIE: Look = {
  ...LOOKS.firstlight.ro,
  torso: closedJacket('#F6EFE2', '#FFF', '#E2D6C0', looseBow, circle(124, 172, 5.5, '#C4263A') + stroke('M124,177 l-2,8', '#2F7D4F', 2.4)),
};

export const earring = (kind: Look['ear']): string => (kind === 'stud' ? circle(151, 114, 4, '#FFF') : '');
export const rimOf = (t: ThemeId): string => RIM[t];

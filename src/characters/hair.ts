// Ro's salt-and-pepper hair (one cut per world) and Ar's dark hair. Head centre (100,96).
import { circle, each, linear, path, stroke, uid } from './svg';
import type { Shade } from './looks';

export type HairStyle = 'ro_beach' | 'ro_city' | 'ro_formal' | 'hatlong' | 'buns' | 'fringe';
/** [behind the body, in front of the face] */
type Hair = [back: string, front: string];

const [K1, K2, K3, K4, K5] = ['#2B2933', '#4E4B57', '#85828D', '#C3C0C8', '#F0EEF2'];
type Lock = [x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, width: number, colour: string];

/** One lock: a leaf along a curve, pointed at both ends. */
function lock([x0, y0, cx, cy, x1, y1, w, c]: Lock): string {
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
  const [nx, ny] = [Math.cos(a) * w, Math.sin(a) * w];
  return path(`M${x0},${y0} Q${(cx + nx).toFixed(1)},${(cy + ny).toFixed(1)} ${x1},${y1} Q${(cx - nx).toFixed(1)},${(cy - ny).toFixed(1)} ${x0},${y0}Z`, c);
}
/** Dark hair with grey and white locks clipped to its shape. */
function saltPepper(shape: string, locks: Lock[]): string {
  const id = uid('h');
  const [defs, fill] = linear([[0, '#45424E'], [1, K1]]);
  return `${defs}<defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs>${path(shape, fill)}<g clip-path="url(#${id})">${each(locks, lock)}</g>`;
}
const mirrored = (locks: Lock[]): Lock[] => [...locks, ...locks.map(([a, b, c, d, e, f, w, k]): Lock => [202 - a, b, 202 - c, d, 202 - e, f, w, k])];

/** Wavy, middle part, ends just below the ears. */
const roBeach = (): Hair => [
  saltPepper(
    'M100,28 C50,24 38,62 41,92 C34,102 40,112 36,122 C46,128 56,126 62,118 L140,118 C146,126 156,128 166,122 C162,112 168,102 161,92 C164,62 152,24 100,28Z',
    mirrored([[48, 70, 36, 100, 42, 126, 6, K2], [44, 80, 44, 104, 38, 122, 4, K4], [54, 92, 54, 110, 48, 126, 3, K5]]),
  ),
  saltPepper(
    'M46,104 C36,60 54,20 101,19 C148,20 166,60 156,104 C155,86 149,74 138,66 C124,60 110,54 103,40 C94,54 80,60 64,66 C52,76 47,88 46,104Z',
    mirrored([[100, 20, 58, 24, 44, 82, 8, K2], [100, 28, 66, 38, 47, 90, 6, K4], [100, 36, 78, 56, 52, 78, 5, K5], [98, 24, 66, 30, 42, 72, 3, K5], [100, 42, 84, 60, 58, 72, 3, K3]]),
  ),
];

/** Tousled, swept across, ends at the ears. */
const roCity = (): Hair => [
  saltPepper(
    'M100,30 C52,26 40,62 44,92 C42,102 40,108 34,112 C44,118 54,116 60,108 L142,108 C148,116 158,118 168,112 C162,108 160,102 158,92 C162,62 150,28 100,30Z',
    mirrored([[48, 78, 48, 100, 38, 113, 5, K3], [54, 86, 54, 104, 46, 115, 3, K5]]),
  ),
  lock([108, 24, 102, 6, 122, 2, 6, K4]) + lock([96, 24, 86, 8, 98, 0, 6, K2]) + lock([120, 24, 126, 10, 140, 10, 5, K3]) +
    saltPepper(
      'M47,98 C36,64 42,28 86,17 C96,11 108,11 114,16 C146,13 166,44 156,98 C154,84 149,74 142,67 C132,61 126,52 127,42 C116,60 94,64 80,62 C80,68 76,72 70,74 C68,70 64,70 60,72 C52,80 49,88 47,98Z',
      [[126, 34, 92, 28, 48, 88, 9, K2], [126, 36, 96, 46, 60, 74, 7, K4], [124, 28, 84, 24, 46, 72, 5, K5], [127, 42, 108, 60, 80, 63, 4, K5], [116, 20, 78, 22, 48, 56, 5, K3], [128, 34, 150, 50, 154, 96, 7, K4], [126, 28, 156, 38, 159, 78, 5, K5], [130, 44, 140, 60, 147, 74, 3, K3], [112, 18, 90, 22, 70, 34, 3, K5]],
    ),
];

/** Combed back, neat at the ears. */
const roFormal = (): Hair => [
  saltPepper('M100,30 C54,28 42,62 46,94 C46,104 48,112 54,116 L62,104 H140 L148,116 C154,112 156,104 156,94 C160,62 148,28 100,30Z', mirrored([[48, 82, 46, 100, 53, 116, 4, K4]])),
  saltPepper('M48,94 C38,46 66,12 108,14 C146,14 166,46 154,94 C153,76 147,64 134,56 C112,48 82,50 64,62 C54,70 49,82 48,94Z', [
    [60, 66, 70, 26, 122, 18, 10, K2], [66, 62, 78, 32, 130, 26, 7, K4], [82, 56, 94, 36, 144, 36, 6, K3], [98, 53, 112, 38, 152, 58, 6, K5], [52, 80, 52, 40, 92, 18, 6, K5], [74, 58, 88, 32, 136, 30, 3, K5], [118, 53, 138, 50, 154, 86, 6, K2], [110, 52, 132, 42, 156, 76, 3, K4], [49, 90, 44, 64, 58, 42, 4, K3],
  ]),
];

export function hair(style: HairStyle, colour: Shade): Hair {
  if (style === 'ro_beach') return roBeach();
  if (style === 'ro_city') return roCity();
  if (style === 'ro_formal') return roFormal();
  const { defs, fill: g, high } = colour;
  if (style === 'hatlong') {
    return [
      `${defs}${path('M100,28 C160,24 168,78 166,112 C176,138 164,158 176,186 C184,212 160,232 138,218 C120,226 112,206 92,214 C70,230 44,222 40,196 C28,176 44,160 36,136 C28,112 34,30 100,28Z', g)}`,
      defs + path('M46,104 C44,84 60,70 101,68 C142,70 158,84 155,104 C146,88 126,80 101,80 C76,80 56,88 46,104Z', g),
    ];
  }
  if (style === 'buns') {
    return [
      defs + path('M100,30 C152,28 164,70 160,120 C164,160 170,190 162,214 C144,224 134,208 132,186 L70,186 C68,208 56,222 40,212 C34,186 42,156 42,118 C38,66 52,32 100,30Z', g) + circle(58, 28, 20, g) + circle(144, 28, 20, g),
      defs + path('M46,104 C40,56 64,32 101,32 C140,32 160,56 155,104 C152,82 134,64 101,46 C68,64 50,82 46,104Z', g) + stroke('M48,22 A12,12 0 0 1 58,16 M134,22 A12,12 0 0 1 144,16 M74,46 Q86,40 98,40', high, 4, 'opacity=".5"'),
    ];
  }
  return [
    defs + path('M100,28 C156,26 168,64 164,120 L166,226 C150,232 136,230 130,222 L72,222 C64,230 48,232 36,226 L38,120 C34,64 44,28 100,28Z', g),
    defs + path('M45,110 C40,52 64,30 101,30 C140,30 160,52 156,110 L148,84 C146,74 140,72 132,72 H70 C60,72 55,76 53,86Z', g) + stroke('M70,48 C86,38 114,38 130,46', high, 4.6, 'opacity=".4"'),
  ];
}

export const sunHat = (a: string, band: string, brim: string): string =>
  path('M62,64 Q62,20 101,20 Q142,20 142,64Z', a) + `<ellipse cx="101" cy="68" rx="88" ry="15" fill="${a}" />` + path('M62,52 Q101,62 142,52 V66 Q101,74 62,66Z', band) + stroke('M22,72 Q101,92 180,72', brim, 3);

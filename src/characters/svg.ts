// Small SVG string helpers for the drawings (ported from design/final/source/core.py).
// Every gradient and clip id is unique, so many figures can share a page.
type N = number | string;

let next = 0;
export const uid = (prefix = 'g'): string => `${prefix}${++next}`;

/** Numbers in paths, at most two decimals. */
export const n = (x: number, places = 2): string => String(Number(x.toFixed(places)));

const rgb = (c: string): number[] => {
  const h = c.replace('#', '');
  const six = h.length === 6 ? h : [...h].map((x) => x + x).join('');
  return [0, 2, 4].map((i) => parseInt(six.slice(i, i + 2), 16));
};
export function mix(a: string, b: string, f: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => Math.round(v * (1 - f) + y[i] * f).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}
export const dark = (c: string, f = 0.25): string => mix(c, '#120A24', f);
export const light = (c: string, f = 0.3): string => mix(c, '#FFFFFF', f);

export type Stops = readonly (readonly [number, string])[];
const stopTags = (stops: Stops) => stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');

/** Linear gradient: [the defs, the fill to use]. */
export function linear(stops: Stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1): [defs: string, fill: string] {
  const id = uid();
  return [`<defs><linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stopTags(stops)}</linearGradient></defs>`, `url(#${id})`];
}
/** Radial gradient: [the defs, the fill to use]. */
export function radial(stops: Stops, cx = 0.4, cy = 0.4, r = 0.7): [defs: string, fill: string] {
  const id = uid();
  return [`<defs><radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stopTags(stops)}</radialGradient></defs>`, `url(#${id})`];
}

export const path = (d: string, fill: string, extra = ''): string => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const stroke = (d: string, colour: string, w: N, extra = ''): string =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const circle = (x: N, y: N, r: N, fill: string, extra = ''): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
export const ellipse = (x: N, y: N, a: N, b: N, fill: string, extra = ''): string => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" ${extra}/>`;
export const rect = (x: N, y: N, w: N, h: N, r: N, fill: string, extra = ''): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
export const group = (s: string, x: N = 0, y: N = 0, rot: N = 0, ox: N = 0, oy: N = 0, scale: N = 1): string =>
  `<g transform="translate(${x} ${y}) rotate(${rot} ${ox} ${oy}) scale(${scale})">${s}</g>`;
/** Tapered capsule from (0,0) down to (0,length): an arm or leg segment. */
export const limb = (length: number, w1: number, w2: number, fill: string): string =>
  path(`M${-w1 / 2},0 A${w1 / 2},${w1 / 2} 0 0 1 ${w1 / 2},0 L${w2 / 2},${length} A${w2 / 2},${w2 / 2} 0 0 1 ${-w2 / 2},${length}Z`, fill);

export const each = <T>(items: readonly T[], f: (item: T, i: number) => string): string => items.map(f).join('');
export const times = (count: number, f: (i: number) => string): string => Array.from({ length: Math.max(0, count) }, (_, i) => f(i)).join('');

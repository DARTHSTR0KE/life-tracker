// The glasses are the face: tinted lenses with glowing eyes that show what is going on.
import type { ThemeId } from '../theme/vocabulary';
import { circle, linear, n, path, rect, stroke, times, type Stops } from './svg';

export const MOODS = ['open', 'happy', 'wink', 'side', 'sleep', 'focus', 'wow', 'heart', 'star', 'tick', 'ring', 'play', 'sun'] as const;
export type Mood = (typeof MOODS)[number];
export type Mouth = 'smile' | 'open' | 'flat' | 'smirk' | 'none';
export type Frame = 'round' | 'square' | 'hex' | 'cat';

export const RIM: Record<ThemeId, string> = { vice: '#FF7FC4', firstlight: '#FFB45C', skyline: '#5BE3FF' };
const LENS: Record<ThemeId, Stops> = {
  vice: [[0, '#6A2BD9'], [0.55, '#E0318C'], [1, '#FF9A4D']],
  firstlight: [[0, '#1B1410'], [0.6, '#5A3310'], [1, '#E89A3C']],
  skyline: [[0, '#0B1E4A'], [0.6, '#1766B8'], [1, '#36D6F2']],
};

const GLOW = '#FFF8E8';
const starPath = (x: number, y: number) =>
  `M${Array.from({ length: 10 }, (_, k) => {
    const r = k % 2 === 0 ? 13 : 5.6;
    return `${(x + r * Math.sin((k * Math.PI) / 5)).toFixed(1)},${(y - r * Math.cos((k * Math.PI) / 5)).toFixed(1)}`;
  }).join(' L')}Z`;

function eye(mood: Mood, x: number, y: number, second: boolean): string {
  const c = GLOW;
  switch (mood) {
    case 'happy': return stroke(`M${x - 10},${y + 4} Q${x},${y - 11} ${x + 10},${y + 4}`, c, 6.5);
    case 'sleep': return stroke(`M${x - 10},${y} Q${x},${y + 9} ${x + 10},${y}`, c, 6);
    case 'heart': return path(`M${x},${y + 12} C${x - 18},${y} ${x - 12},${y - 13} ${x},${y - 5} C${x + 12},${y - 13} ${x + 18},${y} ${x},${y + 12}Z`, '#FF5C8A');
    case 'focus': return rect(x - 7, y - 4, 14, 9, 4.5, c);
    case 'wow': return circle(x, y, 11, c) + circle(x, y, 5, '#1A1030');
    case 'star': return path(starPath(x, y), '#FFE27A');
    case 'tick': return stroke(`M${x - 10},${y} L${x - 3},${y + 8} L${x + 11},${y - 8}`, second ? '#B9FF7A' : c, 6.5);
    case 'ring':
      return `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${c}" stroke-width="6" opacity=".3"/>` + stroke(`M${x},${y - 13} A13,13 0 1 1 ${(x - 12.4).toFixed(1)},${y + 4}`, c, 6);
    case 'play': return path(`M${x - 6},${y - 11} L${x + 12},${y} L${x - 6},${y + 11}Z`, c, 'stroke-linejoin="round"');
    case 'sun': return circle(x, y + 4, 11, '#FFD98A') + rect(x - 20, y + 9, 40, 3.4, 1.7, '#FFF1DC');
    case 'side': return rect(x + 1, y - 10, 11, 20, 5.5, c);
    case 'wink': if (second) return stroke(`M${x - 10},${y + 1} Q${x},${y - 8} ${x + 10},${y + 1}`, c, 6.5);
  }
  return rect(x - 5.5, y - 11, 11, 22, 5.5, c);
}

function rimPath(shape: Frame, x: number, y: number, r: number, side: -1 | 1): string {
  const p = (dx: number, dy: number) => `${n(x + dx)},${n(y + dy)}`;
  if (shape === 'square') {
    const [a, b, q] = [r * 1.02, r * 0.86, 11];
    return `M${p(-a + q, -b)} H${n(x + a - q)} Q${p(a, -b)} ${p(a, -b + q)} V${n(y + b - q)} Q${p(a, b)} ${p(a - q, b)} H${n(x - a + q)} Q${p(-a, b)} ${p(-a, b - q)} V${n(y - b + q)} Q${p(-a, -b)} ${p(-a + q, -b)}Z`;
  }
  if (shape === 'hex') {
    return `M${Array.from({ length: 6 }, (_, i) => `${(x + r * 1.06 * Math.cos((i * Math.PI) / 3)).toFixed(1)},${(y + r * 1.02 * Math.sin((i * Math.PI) / 3)).toFixed(1)}`).join(' L')}Z`;
  }
  if (shape === 'cat') {
    const m = side;
    return `M${p(-m * (r - 3), -r * 0.55)} Q${p(0, -r * 1.02)} ${p(m * (r + 9), -r * 0.98)} Q${p(m * (r + 3), r * 0.25)} ${p(m * r * 0.55, r * 0.72)} Q${p(-m * r * 0.3, r)} ${p(-m * r * 0.8, r * 0.45)} Q${p(-m * r * 1.12, -r * 0.05)} ${p(-m * (r - 3), -r * 0.55)}Z`;
  }
  return `M${x - r},${y} A${r},${r} 0 1 1 ${x + r},${y} A${r},${r} 0 1 1 ${x - r},${y}Z`;
}

export function glasses(theme: ThemeId, shape: Frame, frame: string, x1: number, x2: number, mood: Mood): string {
  const [y, r, w] = [100, 29, 8];
  const [defs, lens] = linear(LENS[theme]);
  let glass = defs;
  let rims = '';
  ([[x1, -1], [x2, 1]] as const).forEach(([x, side]) => {
    const d = rimPath(shape, x, y, r, side);
    glass += path(d, lens) + stroke(`M${(x - r * 0.62).toFixed(1)},${(y - r * 0.2).toFixed(1)} A${(r * 0.7).toFixed(1)},${(r * 0.7).toFixed(1)} 0 0 1 ${(x - r * 0.1).toFixed(1)},${(y - r * 0.62).toFixed(1)}`, '#FFF', 5, 'opacity=".55"');
    rims += `<path d="${d}" fill="none" stroke="${frame}" stroke-width="${w}" stroke-linejoin="round"/>`;
  });
  const bridge = stroke(`M${x1 + r - 1},${y - 7} Q${(x1 + x2) / 2},${y - 15} ${x2 - r + 1},${y - 7}`, frame, w);
  return glass + eye(mood, x1 + 2, y + 2, false) + eye(mood, x2 + 2, y + 2, true) + rims + bridge;
}

const LIPS = '#3A1420';
export function mouthShape(kind: Mouth, turn: number, lip?: string): string {
  const x = (v: number) => v + turn;
  if (lip && (kind === 'smile' || kind === 'smirk')) {
    return path(`M${x(92)},133 Q${x(98)},128 ${x(103)},131 Q${x(108)},128 ${x(114)},132 Q${x(108)},144 ${x(103)},144 Q${x(97)},144 ${x(92)},133Z`, lip);
  }
  switch (kind) {
    case 'smile': return stroke(`M${x(94)},134 Q${x(103)},143 ${x(112)},133`, LIPS, 4.5);
    case 'open':
      return path(`M${x(92)},131 H${x(114)} Q${x(113)},147 ${x(103)},147 Q${x(93)},147 ${x(92)},131Z`, LIPS) +
        path(`M${x(96)},142 Q${x(103)},137 ${x(110)},142 Q${x(107)},147 ${x(103)},147 Q${x(99)},147 ${x(96)},142Z`, '#FF6F7D');
    case 'flat': return stroke(`M${x(96)},136 H${x(109)}`, LIPS, 4.5);
    case 'smirk': return stroke(`M${x(94)},136 Q${x(106)},140 ${x(113)},130`, LIPS, 4.5);
    case 'none': return '';
  }
}
export const petals = (x: number, y: number, r: number, petal: string, middle: string, size: number, heart: number): string =>
  times(5, (i) => circle(n(x + r * Math.cos(i * 1.257)), n(y + r * Math.sin(i * 1.257)), size, petal)) + circle(x, y, heart, middle);

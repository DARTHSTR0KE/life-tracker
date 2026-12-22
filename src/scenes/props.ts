// The things that live in the three worlds (ported from design/final/source/world.py).
import { circle, dark, each, ellipse, group, light, linear, n, path, rect, stroke, times } from '../characters/svg';

export const GROUND = 360;

// ---------- Vice Nights ----------
export function palm(x: number, y: number, h: number, c = '#2A0F45', c2 = '#3D1660'): string {
  const leaves: [number, number, string][] = [[-52, 10, c], [52, 12, c], [-42, -16, c2], [44, -14, c2], [-20, -34, c], [24, -32, c], [-34, 34, c2], [36, 34, c2]];
  const crown = each(leaves, ([dx, dy, k]) => path(`M0,0 Q${dx * 0.5},${dy - 16} ${dx},${dy} Q${n(dx * 0.45)},${dy + 2} 0,6Z`, k));
  return stroke(`M${x},${y} Q${x + 10},${y - h * 0.5} ${x + 3},${y - h}`, c, 8) + group(crown, x + 3, y - h);
}
export function hotel(x: number, w: number, h: number, c: string, neon: string): string {
  const y = GROUND - 34 - h;
  const [defs, wall] = linear([[0, light(c, 0.12)], [1, dark(c, 0.3)]]);
  let o = defs + rect(x, y, w, h, 7, wall) + rect(x + w * 0.36, y - 26, w * 0.28, h + 26, 7, dark(c, 0.08)) + stroke(`M${x + w * 0.5},${y - 26} v-22`, neon, 3);
  for (let r = 0; r < Math.floor((h - 30) / 26); r++) {
    const yy = y + 16 + r * 26;
    for (let k = 0; k < 3; k++) {
      for (const sx of [x + 9 + k * w * 0.1, x + w * 0.66 + 4 + k * w * 0.1]) {
        o += rect(sx.toFixed(1), yy, (w * 0.075).toFixed(1), 14, 2, (r * 7 + k * 3 + x) % 5 < 3 ? '#FFE3A3' : dark(c, 0.5));
      }
    }
    o += stroke(`M${x + 2},${yy + 20} H${(x + w * 0.35).toFixed(1)} M${(x + w * 0.65).toFixed(1)},${yy + 20} H${x + w - 2}`, neon, 2, 'opacity=".75"');
  }
  return o + rect(x + w * 0.4, GROUND - 34 - 30, w * 0.2, 30, 3, '#FFD98A') + stroke(`M${x},${y} H${(x + w * 0.35).toFixed(1)} M${(x + w * 0.65).toFixed(1)},${y} H${x + w}`, neon, 3);
}
export const flamingo = (): string =>
  stroke('M4,0 V-22 M-4,0 L-2,-22', '#7A2A55', 2.5) + ellipse(0, -30, 15, 10, '#FF7FB0') + stroke('M11,-34 C24,-42 4,-54 16,-60', '#FF7FB0', 5) + circle(17, -61, 5, '#FF7FB0') + path('M20,-63 L30,-58 L20,-57Z', '#2A0F45') + circle(18, -62, 1.3, '#2A0F45');

/** The alligator's hats; a different one every week. */
const GATOR_HATS: readonly (() => string)[] = [
  () => rect(24, -29, 34, 4, 2, '#FF4F8B') + path('M30,-29 q10,-14 22,0z', '#FF4F8B'),
  () => path('M28,-26 L41,-50 L53,-26Z', '#FFD04A') + circle(41, -50, 4, '#FF4F8B') + stroke('M33,-34 H49', '#36C9D9', 3),
  () => rect(24, -30, 34, 4, 2, '#17102B') + rect(31, -48, 20, 19, 2, '#17102B') + rect(31, -36, 20, 4, 0, '#FF4F8B'),
  () => path('M28,-26 q12,-20 26,0z', '#36C9D9') + path('M50,-28 h16 q2,5 -4,5 h-12z', '#1F8FA0') + circle(41, -36, 2.4, '#FFF1DC'),
  () => path('M29,-26 V-42 L35,-34 L41,-44 L47,-34 L53,-42 V-26Z', '#FFD04A') + circle(41, -31, 2.2, '#FF4F8B'),
];
export const gator = (hat = 0): string =>
  path('M-70,0 Q-40,-9 -20,-16 Q0,-24 26,-18 Q34,-24 42,-18 L74,-10 Q78,-4 72,-3 L30,0Z', '#2E9C6B') + path('M30,-2 L74,-3 L72,1 L30,2Z', '#1F7551') + each([[-30, -13], [-18, -17], [-6, -20], [8, -21]], ([x, y]) => path(`M${x},${y} l5,-7 l5,6z`, '#1F7551')) +
  circle(36, -20, 3.4, '#FFF1DC') + circle(37, -20, 1.6, '#120A24') + rect(-8, -3, 9, 8, 3, '#2E9C6B') + rect(20, -3, 9, 8, 3, '#2E9C6B') + GATOR_HATS[hat % GATOR_HATS.length]();

export function convertible(c = '#36C9D9', beam = true): string {
  const wheel = (x: number) => circle(x, -14, 15, '#17102B') + circle(x, -14, 7, '#F4EFFA');
  return ellipse(96, 0, 104, 6, '#000', 'opacity=".3"') + path('M4,-20 Q4,-42 30,-44 L70,-46 L84,-40 H136 L150,-46 Q190,-44 196,-30 L197,-16 Q198,-10 188,-10 H12 Q4,-10 4,-20Z', c) + path('M134,-44 L148,-70 L153,-69 L146,-44Z', '#FFF1DC') + stroke('M8,-28 H192', '#FFF1DC', 3) +
    rect(188, -34, 9, 8, 3, '#FFE08A') + (beam ? path('M196,-34 L300,-52 V-4 L196,-24Z', '#FFE9A8', 'opacity=".22"') : '') + rect(2, -32, 6, 8, 2, '#FF4F6B') + wheel(44) + wheel(158);
}
export const jetDog = (): string =>
  path('M0,0 Q10,-12 34,-13 L50,-28 L56,-26 L52,-13 Q78,-12 88,-2 Q80,8 10,8Z', '#FFD04A') + path('M0,0 L88,-2 Q80,8 10,8Z', '#FF4F8B') + ellipse(30, -24, 10, 14, '#C98A4E') + circle(36, -42, 10, '#C98A4E') + ellipse(45, -39, 6, 4.5, '#E8C08E') + circle(50, -40, 2, '#17102B') + ellipse(29, -43, 4, 8, '#8E5A2C') + circle(39, -45, 4.6, '#17102B') +
  stroke('M30,-46 L44,-46', '#17102B', 2) + stroke('M36,-28 L51,-26', '#C98A4E', 5) + times(4, (i) => circle(-6 - i * 9, 2 - i * 4, 5 - i, '#FFF', 'opacity=".7"'));
export const helicopter = (): string =>
  path('M-6,10 L-60,190 L70,190 L6,10Z', '#FFF4C8', 'opacity=".16"') + ellipse(0, 0, 22, 12, '#1B0F33') + rect(-46, -4, 34, 5, 2, '#1B0F33') + rect(-50, -12, 5, 14, 2, '#1B0F33') + stroke('M-28,-15 H28', '#1B0F33', 2.5) + stroke('M0,-15 V-9', '#1B0F33', 3) + path('M6,-8 Q20,-6 20,3 H6Z', '#7DE6F2') + circle(-46, -2, 2.6, '#FF4F6B');
export function radioTower(x: number, y: number): string {
  const lattice = times(8, (i) =>
    stroke(`M${n(x - 22 + i * 2.4)},${y - i * 22} L${n(x + 22 - (i + 1) * 2.4)},${y - (i + 1) * 22} M${n(x + 22 - i * 2.4)},${y - i * 22} L${n(x - 22 + (i + 1) * 2.4)},${y - (i + 1) * 22}`, '#5B2A78', 1.6));
  return stroke(`M${x - 24},${y} L${x - 3},${y - 186} H${x + 3} L${x + 24},${y}`, '#5B2A78', 3) + lattice;
}
export function paintedEgg(x: number, y: number): string {
  const [defs, stripes] = linear([[0, '#FFD04A'], [0.34, '#FFD04A'], [0.35, '#FF4F8B'], [0.62, '#FF4F8B'], [0.63, '#36C9D9'], [1, '#36C9D9']]);
  return defs + ellipse(x, y - 200, 10, 14, stripes) + circle(x, y - 182, 3, '#FF4F6B');
}
export const ufo = (): string =>
  path('M-8,8 L-26,64 H26 L8,8Z', '#B7FFE4', 'opacity=".25"') + ellipse(0, 0, 32, 9, '#B9B4DE') + path('M-15,-4 Q0,-26 15,-4Z', '#7DE6F2') + each([-20, -7, 7, 20], (x) => circle(x, 2, 2.4, '#FFD04A'));

// ---------- Skyline ----------
export function building(x: number, w: number, h: number, c: string, lit: string, base: number, seed: number): string {
  let o = rect(x, base - h, w, h + 80, 2, c);
  for (let r = 0; r < Math.floor((h - 14) / 18); r++) {
    for (let k = 0; k < Math.floor((w - 10) / 14); k++) if ((r * 5 + k * 3 + seed * 7) % 7 < 3) o += rect(x + 7 + k * 14, base - h + 12 + r * 18, 7, 10, 1, lit);
  }
  return o;
}
export const waterTank = (x: number, y: number, c = '#0C2530'): string =>
  stroke(`M${x - 16},${y} L${x - 12},${y - 30} M${x + 16},${y} L${x + 12},${y - 30} M${x - 14},${y - 12} H${x + 14}`, c, 3.4) + rect(x - 17, y - 58, 34, 30, 3, c) + path(`M${x - 20},${y - 57} L${x},${y - 74} L${x + 20},${y - 57}Z`, c);
export function web(r = 120): string {
  const c = '#CFF7FF';
  const deg = (a: number) => (a * Math.PI) / 180;
  const spokes = [0, 18, 36, 54, 72, 90];
  let o = each(spokes, (a) => stroke(`M0,0 L${(r * Math.cos(deg(a))).toFixed(1)},${(r * Math.sin(deg(a))).toFixed(1)}`, c, 1.5));
  for (const f of [0.25, 0.45, 0.66, 0.88]) {
    const arcs = spokes.slice(0, 5).map((a, i) => {
      const [m, e] = [deg(a + 9), deg(spokes[i + 1])];
      return ` Q${(r * f * 0.88 * Math.cos(m)).toFixed(1)},${(r * f * 0.88 * Math.sin(m)).toFixed(1)} ${(r * f * Math.cos(e)).toFixed(1)},${(r * f * Math.sin(e)).toFixed(1)}`;
    });
    o += stroke(`M${n(r * f)},0${arcs.join('')}`, c, 1.4);
  }
  return `<g opacity="0.75">${o}</g>`;
}
export const spider = (l = 70, waving = false): string =>
  stroke(`M0,-60 V${l}`, '#CFF7FF', 1.3) + each([-1, 1], (s) => times(3, (i) => (waving && s === 1 && i === 0 ? stroke(`M0,${l + 5} q10,-12 16,-17`, '#0A1A22', 1.8) : stroke(`M0,${l + 5} q${s * 9},${-9 + i * 5} ${s * 13},${2 + i * 5}`, '#0A1A22', 1.8)))) +
  circle(0, l + 6, 7, '#FF6B7D') + circle(-2.6, l + 7, 2.4, '#FFF') + circle(2.6, l + 7, 2.4, '#FFF') + circle(-2.4, l + 7.4, 1.1, '#0A1A22') + circle(2.8, l + 7.4, 1.1, '#0A1A22');
export const pigeon = (c = '#9CB7C4'): string =>
  ellipse(0, -9, 11, 7, c) + path('M-8,-10 L-22,-6 L-9,-4Z', dark(c, 0.25)) + circle(9, -17, 5, dark(c, 0.1)) + path('M13,-18 L19,-16 L13,-15Z', '#FFB05C') + circle(10.5, -18, 1.1, '#0A1A22') + stroke('M-1,-3 V0 M4,-3 V0', '#FF6B7D', 1.8) + path('M4,-13 q5,2 6,-1', '#32D2EE');
export const pizza = (): string =>
  path('M-24,0 L-20,-9 H24 L28,0Z', '#F6E3C5') + rect(-24, -1, 52, 5, 1.5, '#D9B88C') + path('M-14,-9 L10,-32 L26,-14Z', '#F6E3C5') + path('M-2,-9 Q8,-22 20,-9Z', '#FFB05C') + circle(6, -12, 2.4, '#E4304A') + circle(13, -11, 2, '#E4304A');
export const train = (): string =>
  times(3, (i) => rect(i * 112, -34, 108, 30, 5, '#D8EEF4') + rect(i * 112, -14, 108, 5, 0, '#FF6B7D') + times(5, (k) => rect(i * 112 + 8 + k * 20, -29, 14, 11, 2, '#FFD98A')));

// ---------- First Light ----------
export function coupe(c = '#D9DCDD', beam = true): string {
  const wheel = (x: number) => circle(x, -13, 14, '#0E0B09') + circle(x, -13, 8, '#C9B8A2') + circle(x, -13, 3, '#0E0B09');
  return (beam ? path('M206,-28 L330,-54 V0 L206,-18Z', '#FFE1A6', 'opacity=".3"') : '') + ellipse(104, 0, 108, 6, '#000', 'opacity=".4"') + path('M4,-18 Q2,-32 28,-36 L60,-40 Q82,-62 112,-61 Q134,-58 146,-40 Q196,-36 206,-24 Q208,-12 198,-10 H14 Q4,-10 4,-18Z', c) +
    path('M70,-41 Q88,-55 106,-55 V-40Z M111,-55 Q128,-53 137,-40 H111Z', '#2A221B') + stroke('M10,-25 H200', light(c, 0.5), 2) + circle(201, -25, 4.5, '#FFE9B8') + rect(3, -28, 5, 7, 2, '#C8412F') + wheel(48) + wheel(164);
}
export function openCoupe(): string {
  const wheel = (x: number) => circle(x, -13, 14, '#0E0B09') + circle(x, -13, 7, '#C9B8A2');
  return path('M4,-20 Q4,-40 30,-42 L70,-44 L84,-38 H136 L150,-44 Q196,-42 206,-28 L207,-16 Q206,-10 196,-10 H12 Q4,-10 4,-20Z', '#D9DCDD') + stroke('M10,-26 H200', '#FFF', 2) + path('M136,-42 L150,-66 L154,-65 L147,-42Z', '#2A221B') + wheel(46) + wheel(162);
}
export function casino(x: number, y: number): string {
  const [f, a, dome] = ['#5B3F24', '#FFCB7A', '#3F8274'];
  return rect(x, y - 70, 190, 70, 2, f) + rect(x + 66, y - 88, 58, 88, 2, '#6E4D2C') + path(`M${x + 66},${y - 88} Q${x + 95},${y - 126} ${x + 124},${y - 88}Z`, dome) + stroke(`M${x + 95},${y - 108} v-18`, a, 2.5) + each([8, 158], (c) => path(`M${x + c},${y - 70} q12,-22 24,0z`, dome)) +
    each([10, 30, 48, 74, 90, 106, 128, 148, 166], (p) => path(`M${x + p},${y - 14} v-22 a6,6 0 0 1 12,0 v22z`, a)) + each([12, 34, 130, 154, 172], (p) => rect(x + p, y - 58, 10, 10, 1, '#FFE2AE')) + rect(x + 70, y - 80, 50, 8, 2, a);
}
export const yacht = (): string =>
  path('M0,0 H84 L96,-14 H-6Z', '#F1ECE4') + rect(14, -25, 54, 11, 2, '#D9CDBB') + rect(24, -34, 34, 9, 2, '#F1ECE4') + times(5, (i) => rect(18 + i * 10, -22, 6, 4, 1, '#2A221B')) + stroke('M42,-34 v-14', '#F1ECE4', 2);
export const pine = (x: number, y: number, h: number, c = '#1D1812'): string =>
  stroke(`M${x},${y} V${y - h}`, c, 5) + each([[0, -4, 30, 12], [-16, 6, 22, 9], [18, 7, 22, 9]], ([dx, dy, a, b]) => ellipse(x + dx, y - h + dy, a, b, c));
export const cypress = (x: number, y: number, h: number, c = '#211B14'): string =>
  path(`M${x},${y - h} Q${x + 13},${n(y - h * 0.4)} ${x + 7},${y} H${x - 7} Q${x - 13},${n(y - h * 0.4)} ${x},${y - h}Z`, c);
export const drone = (): string =>
  rect(-10, -4, 20, 8, 3, '#1A130D') + stroke('M-22,-6 H22', '#1A130D', 2.4) + ellipse(-22, -8, 9, 2, '#C9B8A2') + ellipse(22, -8, 9, 2, '#C9B8A2') + circle(0, 4, 3, '#E7A85A') + path('M-3,6 L-24,60 H24 L3,6Z', '#E7A85A', 'opacity=".18"');
export const briefcase = (): string => rect(-20, -26, 40, 26, 3, '#4A3019') + stroke('M-7,-26 v-6 h14 v6', '#E7A85A', 3) + rect(-3, -17, 6, 6, 1, '#E7A85A');

// ---------- anywhere ----------
export const HEART = 'M0,10 C-16,-2 -9,-14 0,-6 C9,-14 16,-2 0,10Z';
export const popcorn = (x: number, y: number): string =>
  path(`M${x - 15},${y - 26} H${x + 15} L${x + 11},${y} H${x - 11}Z`, '#FFF') + times(3, (i) => rect(x - 10 + i * 8, y - 26, 4, 26, 0, '#E4304A')) + each([[-10, 0], [-2, -5], [7, -3], [12, 1], [3, 1]], ([a, b]) => circle(x + a, y - 28 + b, 6, '#FFE9A8'));

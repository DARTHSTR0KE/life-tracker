// Going out, and the evening before (ported from design/plans/source/trips.py).
import { skinOf } from '../characters/figure';
import { circle, dark, each, ellipse, group, light, n, path, radial, rect, stroke, times } from '../characters/svg';
import type { ThemeId } from '../theme/vocabulary';
import type { Scene } from './layers';
import { popcorn } from './props';
import { lights, person, room, ROOMS, shelf } from './rooms';
import { flame, live, openSky, Stage, type StageOptions } from './stage';
import { world } from './worlds';

const mod = (x: number, m: number) => ((x % m) + m) % m;

export function cinema(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = new Stage(t, o);
  const wall = { vice: '#1C0F3A', skyline: '#07202C', firstlight: '#1D140E' }[t];
  const seat = { vice: '#D62F6D', skyline: '#1B7FA0', firstlight: '#8E2F22' }[t];
  s.above(wall).still(s.band(0, 400, wall) + each(s.row(20, 90, 7), (x) => rect(x, -s.up, 40, 300 + s.up, 0, light(wall, 0.05))));
  s.add({ move: 'flick', svg: path('M320,34 L-40,330 H680Z', '#FFF', 'opacity=".10"'), box: [-40, 34, 720, 296] });
  const small = (x: number, y: number, k: number, c: string) => group(rect(-46, -96, 92, 100, 20, c) + rect(-38, -88, 76, 60, 14, light(c, 0.1)), n(x), y, 0, 0, 0, k);
  s.still(rect(288, 14, 64, 34, 6, '#0B0912') + circle(320, 31, 10, '#FFF3C4') +
    each(s.row(30, 66, 10), (x) => small(x, 226, 0.62, dark(seat, 0.45))) + each([96, 162, 492, 558], (x) => circle(x, 164, 16, dark(wall, 0.4)) + rect(x - 20, 176, 40, 26, 12, dark(wall, 0.4))) + each(s.row(0, 92, 8), (x) => small(x, 300, 0.86, dark(seat, 0.25))));
  s.still(each(ar ? s.row(68, 168, 4) : s.row(152, 168, 3), (x) => rect(x - 74, 214, 148, 170, 34, seat) + rect(x - 62, 226, 124, 100, 24, light(seat, 0.1))));
  const sits = { pose: 'hold', mouth: 'open', shadow: false, legs: false } as const;
  s.add(live('ro', t, (ar ? 236 : 320) - 86, 398, 268, 'bob', { ...sits, mood: ar ? 'play' : 'wow' }));
  if (ar) s.add(live('ar', t, 404 - 86, 398, 268, 'bob', { ...sits, mood: 'heart' }, '', 1.2));
  const [defs, glow] = radial([[0, '#FFF'], [1, 'rgba(255,255,255,0)']], 0.5, 0.5, 0.5);
  s.still(ar ? each(s.row(-16, 168, 5), (x) => rect(x - 14, 300, 28, 110, 12, dark(seat, 0.2))) + group(popcorn(0, 0), 320, 330, 0, 0, 0, 1.9) : group(popcorn(0, 0), 320, 372, 0, 0, 0, 2));
  s.add({ move: 'flick', svg: defs + ellipse(320, 230, 330, 180, glow, 'opacity=".16"'), box: [-10, 50, 660, 350] });
  return s.still(s.band(384, 20, dark(wall, 0.5))).build();
}

export function show(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = new Stage(t, o);
  openSky(s, 'night');
  const colours = { vice: ['#FF4F8B', '#36C9D9', '#FFD04A'], skyline: ['#5BE3FF', '#FF6B7D', '#FFD98A'], firstlight: ['#E7A85A', '#FFE0A8', '#C8412F'] }[t];
  const lamps = [130, 220, 320, 420, 510];
  s.still(rect(90, 60, 460, 200, 6, '#0B0912'));
  lamps.forEach((x, i) => s.add({ move: 'hang', delay: i * 0.7, svg: path(`M${x},66 L${x - 70 + i * 12},300 H${x + 30 + i * 12}Z`, colours[i % 3], 'opacity=".32"'), box: [x - 90, 66, 180, 234] }));
  s.still(each(lamps, (x) => circle(x, 66, 8, '#FFF')) + rect(120, 236, 400, 26, 3, '#2A2233') + each([128, 466], (x) => rect(x, 176, 46, 60, 5, '#17131C') + circle(x + 23, 194, 9, '#4A4456') + circle(x + 23, 218, 13, '#4A4456')) +
    circle(320, 150, 15, '#17131C') + rect(303, 166, 34, 48, 14, '#17131C') + stroke('M336,178 L362,150', '#17131C', 9) + path('M292,196 l50,-14 l8,14 l-50,16z', colours[0]) + stroke('M342,184 l34,-18', colours[0], 6) + rect(309, 210, 9, 28, 3, '#17131C') + rect(323, 210, 9, 28, 3, '#17131C'));
  const crowd = (y: number, r: number, c: string, off: number) => each(s.row(0, 60, 12), (x) => circle(x + off, y + mod(x * 7, 9), r, c) + rect(n(x + off - r * 1.3), n(y + r * 0.7), n(r * 2.6), 90, r, c) + (mod(x / 60, 3) === 0 ? stroke(`M${x + off + r},${y + r} L${n(x + off + r * 1.7)},${n(y - r * 1.7)}`, c, n(r * 0.55)) : ''));
  s.add({ move: 'bob', svg: crowd(272, 17, t === 'firstlight' ? '#1E1610' : '#1B1530', 10), box: [s.x0, 230, s.w, 150] });
  const cheer = { pose: 'cheer', mood: 'star', mouth: 'open', shadow: false, legs: false } as const;
  if (ar) s.add(live('ar', t, 336, 440, 250, 'hop', cheer, '', 0.35));
  s.add(live('ro', t, ar ? 184 : 236, 444, 262, 'hop', cheer));
  const heads = [30, 116, 540, 618];
  for (let x = 704; x - 34 < s.x1; x += 86) heads.push(x);
  for (let x = -56; x + 34 > s.x0; x -= 86) heads.push(x);
  s.add({ move: 'hop', delay: 0.5, svg: each(heads, (x) => circle(x, 384, 26, '#0B0912') + rect(x - 34, 398, 68, 20, 8, '#0B0912')), box: [s.x0, 350, s.w, 70] });
  return s.still(times(16, (i) => { const [x, y] = [(i * 83) % 640, (i * 47) % 260]; return rect(x, y, 7, 7, 1, colours[i % 3], `opacity=".8" transform="rotate(${i * 31} ${x} ${y})"`); })).build();
}

export function dinner(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = new Stage(t, o, (w) => world(t, w, { traffic: false, web: false, plain: true, night: t !== 'skyline' }));
  const { v } = s;
  s.above({ vice: '#0B0A24', skyline: '#061019', firstlight: '#0B0907' }[t]);
  s.still(rect(s.x0, -s.up, s.w, 400 + s.up, 0, '#07061A', 'opacity=".22"'));
  lights(s.b, s.w, 26);
  const plate = (x: number) => ellipse(x, 298, 42, 8, '#DDD3C6') + ellipse(x, 296, 34, 6, '#FFF');
  const noodles = (x: number) => plate(x) + ellipse(x, 290, 25, 9, '#FFD04A') + stroke(`M${x - 20},288 q8,-9 16,0 t16,0`, '#E98A3B', 3) + circle(x + 6, 283, 5, '#E4304A') + circle(x - 8, 284, 4, '#5CBF6A');
  const pizza = (x: number) => plate(x) + path(`M${x - 26},294 L${x},270 L${x + 26},294Z`, '#FFC23D') + circle(x - 6, 288, 4, '#E4304A') + circle(x + 8, 287, 4, '#E4304A');
  const glass = (x: number) => path(`M${x - 10},252 H${x + 10} L${x},270Z`, t === 'firstlight' ? v.d : v.a) + stroke(`M${x},270 V292 M${x - 8},293 H${x + 8}`, '#FFF', 3);
  const sits = { pose: 'hold', mood: 'happy', shadow: false, legs: false } as const;
  if (ar) s.add(live('ro', t, 126, 392, 250, 'bob', sits)).still(person('ar', t, 350, 392, 246, { ...sits, mood: 'heart' }));
  else s.add(live('ro', t, 236, 380, 262, 'bob', { ...sits, mouth: 'open' }));
  s.still(path('M128,300 H512 L494,404 H146Z', '#FFF7EA') + path('M128,300 H512 L508,322 H132Z', '#EADCC8') + ellipse(320, 300, 192, 17, '#FFFFFF') +
    (ar ? noodles(212) + pizza(434) + glass(270) + glass(374) + rect(314, 250, 12, 44, 3, '#FFF1DC') : noodles(320) + glass(420) + pizza(214)));
  if (ar) s.add({ move: 'flick', svg: path('M320,226 q10,12 0,22 q-10,-10 0,-22z', '#FFB347'), box: [308, 222, 24, 30] });
  return s.build();
}

export function friends(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = new Stage(t, o);
  const m = ROOMS[t];
  const colours = t === 'firstlight' ? ['#E7A85A', '#C8412F', '#FFF1DC', '#3F8274'] : ['#FF4F8B', '#FFD04A', '#36C9D9', '#8C5CFF'];
  s.above(m.wall).still(s.band(0, 330, m.wall) + s.band(326, 80, m.floor));
  [0, 1].forEach((turn) => s.add({ move: 'blink', delay: turn * 1.1, svg: times(6, (i) => (i % 2 === turn ? ellipse(60 + i * 104, 356, 44, 9, colours[i % 4], 'opacity=".5"') : '')), box: [16, 346, 608, 20] }));
  s.still(stroke(`M320,${-s.up} V52`, '#B9B4C4', 3));
  const far = Math.max(500, s.w * 0.7);
  const at = (a: number) => `${(320 + far * Math.cos(a)).toFixed(0)},${(82 + far * Math.sin(a)).toFixed(0)}`;
  s.add({ move: 'flick', svg: each([0.3, 0.8, 1.3, 1.8, 2.3, 2.8], (a) => path(`M320,82 L${at(a)} L${at(a + 0.12)}Z`, '#FFF', 'opacity=".07"')) });
  s.still(circle(320, 82, 32, '#C9C4D4') + times(36, (i) => {
    const [x, y] = [294 + (i % 6) * 9, 58 + Math.floor(i / 6) * 9];
    return (x + 3 - 320) ** 2 + (y + 3 - 82) ** 2 < 700 ? rect(x, y, 7, 7, 1, ['#FFF', '#8C8794', '#E3DFEC'][(i * 5) % 3]) : '';
  }));
  const friend = (x: number, shirt: string, hair: string, h: number, delay: number) =>
    s.add({ move: 'hop', delay, box: [x - 60, 310 - h, 120, h + 60], svg: circle(x, 356 - h, 25, '#8A5A3C') + stroke(`M${x - 13},${358 - h} q5,-6 9,0 M${x + 4},${358 - h} q5,-6 9,0 M${x - 8},${367 - h} q8,8 16,0`, '#2A1420', 3) + path(`M${x - 26},${352 - h} Q${x},${316 - h} ${x + 26},${352 - h} Q${x},${342 - h} ${x - 26},${352 - h}Z`, hair) +
      rect(x - 24, 384 - h, 48, h - 64, 18, shirt) + stroke(`M${x - 20},${398 - h} L${x - 46},${366 - h} M${x + 20},${398 - h} L${x + 46},${366 - h}`, shirt, 13) + stroke(`M${x - 10},318 V360 M${x + 10},318 V360`, '#17131C', 13) });
  friend(70, colours[2], '#17131C', 176, 0.4);
  friend(572, colours[1], '#5B2A18', 186, 1.1);
  [0, 1].forEach((turn) => s.add({ move: 'bob', delay: turn, box: [10, 30, 620, 165], svg: each([[36, 84], [150, 60], [500, 66], [606, 98]], ([x, y], i) => (i % 2 === turn ? ellipse(x, y, 20, 25, colours[i % 4]) + stroke(`M${x},${y + 25} q6,30 -4,64`, '#FFF', 1.6, 'opacity=".6"') : '')) }));
  if (!ar) return s.add(live('ro', t, 236, 368, 268, 'hop', { pose: 'dance', mood: 'happy' })).build();
  return s.add(live('ro', t, 150, 368, 262, 'hop', { pose: 'dance', mood: 'happy' })).add(live('ar', t, 322, 368, 254, 'hop', { pose: 'cheer', mood: 'star', mouth: 'open' }, '', 0.35)).build();
}

export function packing(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const m = ROOMS[t];
  const s = new Stage(t, o, (w) => room(t, { w, left: o.left ?? Math.round((640 - w) / 2), night: true, windowX: 40 - (o.left ?? Math.round((640 - w) / 2)) }));
  const { v } = s;
  const c = { vice: '#FFC23D', skyline: '#E4304A', firstlight: '#8E4A2C' }[t];
  s.above(m.wall).still(shelf(t, 470, 120) + rect(256, 288, 360, 60, 16, dark(m.wood, 0.25)) + rect(262, 262, 348, 44, 16, '#F1ECE4') + rect(520, 232, 80, 38, 18, '#FFF') +
    path('M300,160 H480 Q490,160 490,170 V250 H290 V170 Q290,160 300,160Z', dark(c, 0.15)) + rect(302, 172, 176, 72, 8, light(c, 0.35)) + rect(280, 246, 220, 40, 10, c) + rect(296, 236, 60, 16, 5, m.soft) + rect(362, 232, 50, 20, 5, '#7DE6F2') + rect(418, 238, 62, 14, 5, '#FFF1DC') + rect(372, 262, 36, 10, 5, dark(c, 0.4)));
  s.add({ move: 'bob', svg: path('M330,104 l16,-10 q10,10 20,0 l16,10 l-8,16 l-8,-4 v30 h-20 v-30 l-8,4z', v.b), box: [324, 90, 64, 62] });
  s.add({ move: 'bob', delay: 1.2, svg: rect(424, 108, 38, 24, 5, v.k) + circle(443, 120, 8, '#7DE6F2') + rect(430, 102, 12, 7, 2, v.k), box: [420, 98, 46, 38] });
  s.still(person('ro', t, 96, 374, 256, { pose: 'reach', mood: 'star', mouth: 'open' }));
  if (ar) s.add(live('ar', t, 480, 392, 236, 'bob', { pose: 'wave', mood: 'happy' }));
  return s.build();
}

export function gym(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = new Stage(t, o);
  const { v } = s;
  const m = ROOMS[t];
  const [barY, grip, bellY, bellX] = [160, 60, 160, 56];
  const bell = (x: number, y: number, c: string, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${rect(-22, -4, 44, 8, 3, '#B9B4C4')}${rect(-30, -14, 13, 28, 4, c)}${rect(17, -14, 13, 28, 4, c)}</g>`;
  s.above(m.wall).still(s.band(0, 330, m.wall) + s.band(326, 80, m.floor) + each(s.row(10, 104, 7), (x) => rect(x, 338, 70, 4, 2, light(m.floor, 0.08))) +
    rect(56, 48, 528, 176, 10, light(m.wall, 0.1)) + stroke('M96,200 L190,66 M130,208 L232,62 M430,206 L520,74', '#FFF', 9, 'opacity=".10"') + `<rect x="56" y="48" width="528" height="176" rx="10" fill="none" stroke="${light(m.wall, 0.22)}" stroke-width="6"/>` +
    rect(24, 262, 150, 8, 3, '#8C8794') + rect(24, 312, 150, 8, 3, '#8C8794') + rect(30, 246, 8, 104, 2, '#6E6A78') + rect(160, 246, 8, 104, 2, '#6E6A78') +
    each([v.a, v.b, v.d], (c, i) => bell(58 + i * 42, 248, c, 0.72)) + each([v.b, v.d, v.a], (c, i) => bell(58 + i * 42, 298, c, 0.72)) +
    rect(560, 232, 16, 124, 4, '#6E6A78') + circle(568, 196, 34, v.b) + circle(556, 184, 9, '#FFF', 'opacity=".35"') + stroke('M568,140 V164', '#B9B4C4', 4));
  const x = ar ? 214 : 320;
  const bar = (cx: number, y: number, w: number) => rect(cx - w / 2, y - 4, w, 8, 4, '#D9D7DA') + each([-1, 1], (side) => each([[-16, 84, v.b], [-31, 62, v.d]] as [number, number, string][], ([k, h, c]) => rect(cx + (side * w) / 2 - (side < 0 ? 0 : 14) + side * k, y - h / 2, 13, h, 4, c)));
  s.still(ellipse(x, 372, 80, 8, '#000', 'opacity=".3"') + (ar ? ellipse(448, 372, 66, 8, '#000', 'opacity=".3"') : ''));
  const ro = live('ro', t, x - 88, 372, 268, 'hop', { pose: 'cheer', mouth: 'open', shadow: false }, bar(x - 2, barY, 250) + each([-grip, grip], (d) => circle(x - 2 + d, barY, 11, skinOf('ro', t))));
  s.add({ ...ro, box: [x - 150, 90, 300, 286] });
  if (ar) s.add({ ...live('ar', t, 366, 372, 254, 'hop', { pose: 'cheer', mood: 'happy', shadow: false }, bell(448 - bellX, bellY, v.a, 0.9) + bell(448 + bellX, bellY, v.a, 0.9), 0.4), box: [350, 90, 200, 286] });
  return s.add({ move: 'bob', svg: stroke(`M${x - 70},150 q-9,12 0,20 M${x + 72},150 q9,12 0,20`, '#7DE6F2', 5), box: [x - 84, 144, 170, 32] }).build();
}

export function wedding(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = new Stage(t, o);
  const [m1, m2] = ['#FF9D2E', '#FFC23D'];
  const drape = { vice: '#D62F6D', skyline: '#C8412F', firstlight: '#8E2F22' }[t];
  openSky(s, 'night');
  const strand = (x: number, y: number, l: number) => stroke(`M${x},${y} V${y + l}`, m1, 3, 'opacity=".7"') + times(Math.ceil(l / 12), (j) => circle(x, y + j * 12, 6, j % 2 ? m1 : m2));
  s.still(times(40, (i) => circle(s.x0 + ((i * 97) % s.w), (i * 43) % 150, 1.4, '#FFF')) + s.band(326, 80, dark(drape, 0.55)) + path('M150,326 H490 L560,400 H80Z', dark(drape, 0.2)) + ellipse(320, 330, 260, 12, '#000', 'opacity=".25"') +
    each([104, 518], (x) => rect(x, 86, 18, 246, 4, '#FFE7B8') + times(15, (i) => circle(x + 9, 100 + i * 16, 9, Math.floor((100 + i * 16) / 16) % 2 ? m1 : m2))) + path('M84,92 Q320,-26 556,92 L540,112 Q320,22 100,112Z', '#FFE7B8') +
    path('M112,108 Q150,190 118,300 Q176,220 214,72Z', drape) + path('M528,108 Q490,190 522,300 Q464,220 426,72Z', drape) + each([[236, 58, 62], [276, 48, 44], [320, 44, 34], [364, 48, 44], [404, 58, 62]], ([x, y, l]) => strand(x, y, l)));
  lights(s.b, s.w, 22);
  const lamps = [40, 96, 544, 600];
  s.still(each(lamps, (x) => ellipse(x, 372, 14, 6, '#A9583A'))).add({ move: 'flick', svg: each(lamps, (x) => flame16(x)), box: [30, 348, 580, 24] });
  const xm = ar ? 138 : 232;
  const s1 = 262 / 320;
  const turban = `<g transform="translate(${n(xm + 100 * s1)} ${n(372 - 241 * s1)}) scale(.88)">${path('M-60,4 C-70,-44 -34,-74 2,-74 C40,-74 72,-42 60,4 Q0,-26 -60,4Z', drape)}${stroke('M-56,-8 Q-10,-50 50,-46 M-46,-36 Q-6,-66 34,-64 M-30,-6 Q16,-34 62,-22', m2, 5)}${path('M34,-60 q30,-34 14,-62 q-26,14 -28,54z', m2)}${circle(30, -44, 8, '#7DE6F2')}</g>`;
  const garland = stroke(`M${xm + 66},252 Q${xm + 80},276 ${xm + 72},330 M${xm + 108},252 Q${xm + 96},278 ${xm + 104},330`, m2, 9);
  s.add({ ...live('ro', t, xm, 372, 262, 'hop', { pose: 'dance', mood: 'happy', mouth: 'open' }, turban + garland), box: [xm - 50, 60, 270, 320] });
  if (ar) {
    const flowers = times(5, (i) => { const a = ((i + 4) * Math.PI) / 4; return circle((402 + 26 * Math.cos(a)).toFixed(1), (372 - 307 * 0.78 + 46 + 18 * Math.sin(a)).toFixed(1), 7, i % 2 ? '#FFF' : m1); });
    s.add(live('ar', t, 322, 372, 250, 'hop', { pose: 'cheer', mood: 'heart' }, flowers, 0.35));
  }
  [0, 1].forEach((turn) => s.add({ move: 'bob', seconds: 3.4, delay: turn * 1.7, svg: times(14, (i) => (i % 2 === turn ? ellipse((i * 83 + 40) % 640, ((i * 59) % 240) + 40, 5, 3.4, [m1, '#FF6A9A', m2][i % 3]) : '')), box: [0, 30, 640, 260] }));
  return s.build();
}
const flame16 = (x: number) => flame(x, 352, 16, 7, '#FFD04A');

export function comicCon(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = new Stage(t, o);
  const { v } = s;
  const colours = t === 'firstlight' ? ['#C8412F', '#3F8274', '#E7A85A'] : [v.a, v.b, v.d];
  const wall = { vice: '#2B1656', skyline: '#0F3A50', firstlight: '#33261B' }[t];
  const beam = light(wall, 0.16);
  s.above(wall).still(s.band(0, 330, wall) + s.band(326, 80, dark(wall, 0.35)) + each(s.row(0, 160, 4), (x) => stroke(`M${x},0 L${x + 80},54 L${x + 160},0`, beam, 5)) + stroke(`M${s.x0},54 H${s.x1}`, beam, 5));
  const burst = (cx: number, cy: number, r1: number, r2: number, c: string, txt: string, size: number) =>
    path(`M${Array.from({ length: 22 }, (_, i) => { const r = i % 2 ? r1 : r2; const a = (i * Math.PI) / 11; return `${(cx + r * 1.25 * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' L')}Z`, c, 'stroke="#17131C" stroke-width="5" stroke-linejoin="round"') +
    `<text x="${cx}" y="${(cy + size * 0.36).toFixed(0)}" text-anchor="middle" font-family="Anton" font-size="${size}" fill="#17131C">${txt}</text>`;
  const banner = (x: number, c: string, mark: string) => rect(x, 54, 74, 142, 3, c) + path(`M${x},196 L${x + 37},176 L${x + 74},196Z`, wall) + mark;
  s.still(banner(30, colours[0], path('M67,86 l9,20 22,2 -17,15 5,22 -19,-12 -19,12 5,-22 -17,-15 22,-2z', '#FFF')) + banner(536, colours[2], path('M582,82 L552,126 H572 L562,164 L598,114 H576Z', '#17131C')));
  s.add({ move: 'bob', svg: burst(320, 92, 74, 52, '#FFD04A', 'WOW!', 44), box: [224, 14, 192, 156] });
  s.add({ move: 'bob', delay: 0.8, svg: burst(196, 128, 40, 28, '#FFF', 'ZAP', 24), box: [142, 84, 108, 88] });
  s.still(each([[-26, dark(colours[1], 0.25)], [520, dark(colours[0], 0.25)]] as [number, string][], ([x, c], j) => rect(x, 262, 150, 74, 4, c) + rect(x - 6, 254, 162, 12, 3, light(c, 0.25)) + times(5, (i) => rect(x + 10 + i * 28, 214 + ((i * 7) % 3) * 3, 23, 40, 2, colours[(i + j) % 3], 'stroke="#17131C" stroke-width="2"') + circle(x + 21 + i * 28, 234, 6, '#FFF'))));
  // Two visitors in home-made costumes.
  s.add({ move: 'hop', box: [106, 196, 80, 176], svg: rect(118, 224, 56, 50, 8, '#B9C4CC') + rect(128, 236, 36, 16, 5, '#17131C') + circle(138, 244, 4, '#5CE0A4') + circle(154, 244, 4, '#5CE0A4') + stroke('M146,224 V208', '#8C8794', 4) + circle(146, 206, 6, '#FF6B6B') + rect(112, 278, 68, 66, 8, '#9AA8B2') + rect(126, 292, 40, 24, 4, '#5BE3FF') + rect(122, 342, 16, 28, 3, '#7A8790') + rect(154, 342, 16, 28, 3, '#7A8790') });
  s.add({ move: 'hop', delay: 0.5, box: [456, 160, 92, 216], svg: circle(500, 258, 22, '#C48A5E') + stroke('M491,257 q4,-5 8,0 M503,257 q4,-5 8,0 M494,267 q6,6 13,0', '#2A1420', 3) + path('M464,246 L502,168 L538,246Z', '#5A3BA8') + path('M494,206 l3,7 8,1 -6,5 2,8 -7,-4 -7,4 2,-8 -6,-5 8,-1z', '#FFD04A') + path('M478,280 H522 L540,370 H460Z', '#5A3BA8') + stroke('M534,372 V236', '#8E4A2C', 6) + circle(534, 230, 9, '#7DE6F2') });
  const cape = (x: number, w: number, h: number, c: string) => s.add({ move: 'hang', box: [x - w, h, w * 2, 126], svg: path(`M${n(x - w * 0.34)},${h} H${n(x + w * 0.34)} Q${n(x + w * 0.62)},${h + 70} ${n(x + w * 0.78)},${h + 122} Q${x},${h + 100} ${n(x - w * 0.78)},${h + 122} Q${n(x - w * 0.62)},${h + 70} ${n(x - w * 0.34)},${h}Z`, c) });
  const xm = ar ? 176 : 236;
  cape(xm + 84, 96, 246, '#E4304A');
  s.add(live('ro', t, xm, 372, 262, 'bob', { pose: 'cool', mood: 'star', mouth: 'open' }, stroke(`M${xm + 58},250 Q${xm + 83},266 ${xm + 108},250`, '#E4304A', 8) + circle(xm + 83, 259, 6, '#FFD04A')));
  if (ar) {
    cape(410, 90, 250, '#2F6FB0');
    s.add(live('ar', t, 330, 372, 252, 'hop', { pose: 'cheer', mood: 'happy' }, stroke('M386,254 Q410,268 434,254', '#2F6FB0', 8) + circle(410, 262, 6, '#FFD04A')));
  }
  return s.build();
}

// On the way: flight, train, bus, car, ferry and two-wheeler (ported from design/plans/source/trips.py).
import { skinOf } from '../characters/figure';
import { circle, dark, each, ellipse, group, light, linear, path, rect, stroke, times } from '../characters/svg';
import type { ThemeId } from '../theme/vocabulary';
import { LOOP, type Scene } from './layers';
import { person } from './rooms';
import { atWindow, cloud, openSky, Stage, wheel, type StageOptions } from './stage';
import { world } from './worlds';

const TOP: Record<ThemeId, string> = { vice: '#1C0F45', skyline: '#061019', firstlight: '#17120E' };
const street = (t: ThemeId, o: StageOptions) => new Stage(t, o, (w) => world(t, w, { traffic: false, web: false, plain: true })).above(TOP[t]);
const spokes = (s: Stage, x: number, y: number) => s.add({ move: 'spin', svg: stroke(`M${x - 10},${y} H${x + 10} M${x},${y - 10} V${y + 10}`, '#6E6A78', 4), box: [x - 14, y - 14, 28, 28] });

export function flight(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = new Stage(t, o);
  const { v } = s;
  openSky(s, 'day');
  s.still(circle(520, 90, 34, '#FFF3C4'));
  s.b.loop('mid', each([[60, 96, 0.9], [330, 60, 0.7], [560, 150, 1], [780, 100, 0.8]], ([x, y, k]) => cloud(x, y, k, 0.55)));
  s.b.loop('near', each([[80, 372, 1.9], [330, 388, 2.3], [600, 366, 1.8], [800, 386, 2.2]], ([x, y, k]) => cloud(x, y, k)));
  const [defs, paint] = linear([[0, v.c], [0.62, v.c], [0.63, v.a], [1, dark(v.a, 0.2)]]);
  const small = (x: number) => rect(x, 168, 26, 34, 9, v.glass);
  const pane = { y: 148, w: 96, h: 92, r: 24, glass: v.glass, rim: v.d };
  const body = path('M96,150 L58,62 Q56,54 66,54 H104 Q112,54 118,62 L176,150Z', v.b) + defs + path('M66,196 Q84,140 210,136 H458 Q556,140 584,206 Q590,232 556,246 Q500,268 400,270 H220 Q96,262 66,196Z', paint) +
    path('M520,160 Q560,170 574,196 H530 Q516,196 514,182 Q514,166 520,160Z', v.glass) + stroke('M530,170 q18,6 26,16', '#FFF', 4, 'opacity=".5"') + small(128) + small(166) +
    atWindow('ro', t, { ...pane, x: ar ? 330 : 270, tall: 214, mood: ar ? 'happy' : 'wow', mouth: ar ? 'smile' : 'open' }) +
    (ar ? atWindow('ar', t, { ...pane, x: 220, tall: 210, mood: 'heart' }) : small(206) + small(384)) + small(442) +
    path('M250,246 L170,340 Q166,348 178,348 H214 Q224,348 232,340 L356,250Z', dark(v.c, 0.16)) + rect(236, 292, 54, 24, 12, v.b) + path('M70,190 L20,176 Q14,176 18,184 L60,214Z', v.b);
  return s.add({ move: 'bob', svg: body, box: [10, 48, 584, 306] }).build();
}

export function train(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = street(t, o);
  const { v } = s;
  s.still(s.band(346, 60, { vice: '#2A2233', skyline: '#0A1F29', firstlight: '#1B1510' }[t]) + stroke(`M${s.x0},350 H${s.x1}`, '#B9B4C4', 5));
  s.b.loop('near', times(LOOP / 60, (i) => rect(i * 60, 356, 34, 12, 2, '#6E4D3C')));
  const colour = { vice: '#E8467F', skyline: '#2F6FB0', firstlight: '#7E3B22' }[t];
  // Wider than the picture: the train simply goes on, with more windows.
  const [from, to] = [Math.min(-40, s.x0 - 40), Math.max(680, s.x1 + 40)];
  const windows = [30, 536];
  for (let x = 642; x < s.x1; x += 106) windows.push(x);
  for (let x = -76; x > s.x0 - 74; x -= 106) windows.push(x);
  const pane = { y: 132, h: 106, w: 132, glass: v.glass, rim: v.c };
  const body = rect(from, 120, to - from, 200, 20, colour) + rect(from, 244, to - from, 16, 0, v.c) + rect(from + 6, 110, to - from - 12, 14, 6, dark(colour, 0.3)) +
    each([70, 118, 500, 548], (x) => wheel(x, 344, 17) + circle(x, 344, 8, '#8C8794')) + rect(38, 316, 116, 12, 4, '#17131C') + rect(468, 316, 116, 12, 4, '#17131C') +
    each(windows, (x) => rect(x, 146, 74, 74, 12, v.glass) + stroke(`M${x + 12},186 L${x + 32},158`, '#FFF', 5, 'opacity=".3"') + stroke(`M${x},172 h74 M${x},196 h74`, v.c, 3, 'opacity=".6"')) +
    (ar
      ? atWindow('ar', t, { ...pane, x: 178, tall: 236, mood: 'happy' }) + atWindow('ro', t, { ...pane, x: 330, tall: 240, mood: 'side' })
      : atWindow('ro', t, { ...pane, x: 226, y: 126, w: 188, h: 112, tall: 252, mood: 'side' }) + rect(354, 212, 34, 26, 4, '#FFF') + stroke('M388,218 q12,5 0,14', '#FFF', 4) + stroke('M364,204 q-4,-8 2,-14 M376,204 q-4,-8 2,-14', '#FFF', 3, 'opacity=".6"'));
  return s.add({ move: 'jog', svg: body, box: [from, 104, to - from, 262] }).build();
}

export function bus(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = street(t, o);
  const { v } = s;
  const colour = { vice: '#FFC23D', skyline: '#E4304A', firstlight: '#C98A3C' }[t];
  const pane = { y: 130, w: 136, h: 108, glass: v.glass, rim: dark(colour, 0.3) };
  const wheels = [156, 480];
  const body = rect(62, 96, 500, 246, 30, colour) + rect(62, 262, 500, 16, 0, v.c) + rect(76, 84, 472, 18, 9, dark(colour, 0.2)) + rect(552, 292, 26, 30, 8, dark(colour, 0.35)) + circle(556, 278, 9, '#FFF3C4') + path('M566,270 L640,254 V312 L566,286Z', '#FFE9A8', 'opacity=".3"') +
    rect(456, 128, 90, 122, 14, v.glass) + stroke('M470,190 L496,144', '#FFF', 5, 'opacity=".35"') + rect(384, 128, 58, 198, 8, dark(colour, 0.18)) + rect(391, 136, 20, 108, 4, v.glass) + rect(415, 136, 20, 108, 4, v.glass) +
    rect(180, 58, 90, 28, 8, '#8E4A2C') + rect(186, 50, 30, 8, 3, '#5B2A18') + rect(282, 64, 60, 22, 6, v.b) +
    (ar
      ? atWindow('ar', t, { ...pane, x: 84, tall: 240, mood: 'heart' }) + atWindow('ro', t, { ...pane, x: 234, tall: 244, mood: 'happy' })
      : rect(84, 130, 70, 108, 14, v.glass) + stroke('M96,190 L118,146', '#FFF', 5, 'opacity=".3"') + atWindow('ro', t, { ...pane, x: 172, y: 126, w: 196, h: 116, tall: 256, mood: 'happy' }));
  s.still(ellipse(320, 372, 270, 10, '#000', 'opacity=".35"'));
  s.add({ move: 'jog', svg: body, box: [56, 46, 588, 300] });
  s.still(each(wheels, (x) => wheel(x, 342, 32) + circle(x, 342, 15, '#C9C4D4')));
  wheels.forEach((x) => spokes(s, x, 342));
  return s.build();
}

export function car(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = street(t, o);
  const { v } = s;
  const y = 372;
  const colour = { vice: '#FF4F8B', skyline: '#E4304A', firstlight: '#D9DCDD' }[t];
  const body = path('M4,-20 Q4,-42 30,-44 L70,-46 L84,-40 H136 L150,-46 Q190,-44 196,-30 L197,-16 Q198,-10 188,-10 H12 Q4,-10 4,-20Z', colour) + path('M134,-44 L148,-70 L153,-69 L146,-44Z', v.c) + stroke('M8,-28 H192', light(colour, 0.5), 3) + circle(192, -30, 5, '#FFF3C4') + path('M196,-34 L262,-48 V-6 L196,-24Z', '#FFE9A8', 'opacity=".3"') +
    each([44, 158], (x) => circle(x, -14, 15, '#17102B') + circle(x, -14, 7, '#F4EFFA')) + rect(2, -32, 6, 8, 2, '#FF4F6B');
  const bags = rect(92, 232, 74, 50, 8, '#8E4A2C') + stroke('M118,232 v-9 h22 v9', '#5B2A18', 5) + rect(100, 204, 54, 28, 7, t === 'vice' ? '#FFD04A' : v.a) + stroke('M129,204 V282', '#5B2A18', 3);
  s.still(ellipse(330, y + 4, 250, 9, '#000', 'opacity=".35"'));
  const people = (ar ? person('ar', t, 176, y + 20, 236, { pose: 'cheer', mood: 'happy', mouth: 'open', shadow: false, legs: false }) : '') + person('ro', t, ar ? 268 : 230, y + 20, 240, { pose: 'hold', shadow: false, legs: false });
  return s.add({ move: 'jog', svg: bags + people + group(body, 74, y + 8, 0, 0, 0, 2.5), box: [70, 120, 664, 264] }).build();
}

export function ferry(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = new Stage(t, o);
  const { v } = s;
  const fl = t === 'firstlight';
  openSky(s, 'day');
  s.still(circle(500, 150, 46, '#FFF3C4'));
  s.b.loop('mid', each([[90, 80, 0.8], [420, 60, 0.7], [700, 100, 0.9]], ([x, y, k]) => cloud(x, y, k, 0.5)));
  const [w1, w2, w3] = { vice: ['#B04AA6', '#7A2C96', '#4B1F78'], skyline: ['#2F8FA8', '#176C88', '#0C4A62'], firstlight: ['#C98A4E', '#8A5A34', '#4C331E'] }[t];
  s.b.loop('far', path('M0,262 Q80,196 190,240 T420,226 T640,246 T900,262Z', { vice: '#8A3A9C', skyline: '#2F7F98', firstlight: '#7A5230' }[t]));
  s.still(s.band(256, 150, w1) + times(6, (i) => rect(440 + ((i * 37) % 90), 264 + i * 9, 70 - i * 6, 3, 1.5, '#FFF3C4', 'opacity=".8"')));
  const wave = (y: number, c: string, a: number) => s.b.loop('near', path(`M0,${y} ${times(10, (i) => `Q${i * 90 + 22.5},${y - a} ${i * 90 + 45},${y} T${i * 90 + 90},${y} `)}V410 H0Z`, c));
  const main = fl ? v.b : v.a;
  const boat = path('M112,268 H540 L504,346 Q498,356 484,356 H176 Q160,356 152,344Z', v.c) + path('M130,306 H523 L510,334 H144Z', main) + rect(338, 176, 150, 94, 10, v.c) + times(3, (i) => rect(352 + i * 44, 194, 32, 32, 6, v.glass)) + rect(328, 164, 170, 14, 6, v.b) + rect(432, 116, 36, 50, 6, fl ? v.d : v.a) + rect(432, 126, 36, 9, 0, v.c) +
    circle(446, 98, 9, '#FFF', 'opacity=".7"') + circle(430, 82, 12, '#FFF', 'opacity=".5"') + stroke('M150,268 V150', v.k, 4) + path('M150,152 L106,164 L150,178Z', v.b);
  const people = (ar ? person('ar', t, 154, 284, 190, { pose: 'wave', mood: 'happy', shadow: false }) : '') + person('ro', t, ar ? 230 : 204, 284, 194, { pose: ar ? 'pairLeft' : 'cool', shadow: false });
  const rail = stroke('M124,232 H330 M128,250 H330', v.b, 4) + times(7, (i) => stroke(`M${130 + i * 34},232 V270`, v.b, 4));
  wave(300, w2, 9);
  s.add({ move: 'rock', svg: people + boat + rail, box: [100, 68, 444, 290] });
  wave(346, w3, 11);
  return s.build();
}

export function twoWheeler(t: ThemeId, ar: boolean, o: StageOptions = {}): Scene {
  const s = street(t, o);
  const { v } = s;
  const colour = t === 'firstlight' ? '#A9452C' : v.a;
  const x = 320;
  const skin = skinOf('ro', t);
  const helmet = (cx: number, cy: number, k: number, c: string) =>
    `<g transform="translate(${cx} ${cy}) scale(${k})">${path('M-58,6 C-62,-52 -26,-74 0,-74 C28,-74 62,-52 58,6 Q40,-18 0,-18 Q-40,-18 -58,6Z', c)}${stroke('M-34,-46 Q-14,-62 10,-62', '#FFF', 7, 'opacity=".5"')}${stroke('M-54,4 Q-44,54 -14,62 M54,4 Q44,54 14,62', v.k, 5)}</g>`;
  const people = (ar ? person('ar', t, x + 4, 330, 222, { mood: 'happy', shadow: false, legs: false }) + helmet(x + 75, 176, 0.69, v.b) : '') + person('ro', t, x - 86, 356, 264, { pose: 'hold', shadow: false, legs: false }) + helmet(x - 2, 172, 0.82, v.d);
  const scooter = rect(x - 13, 326, 26, 56, 12, '#17131C') + path(`M${x - 50},262 Q${x},244 ${x + 50},262 L${x + 38},342 Q${x},362 ${x - 38},342Z`, colour) + path(`M${x - 20},262 H${x + 20} L${x + 13},340 H${x - 13}Z`, v.c) + stroke(`M${x - 88},246 Q${x - 40},232 ${x},246 Q${x + 40},232 ${x + 88},246`, v.k, 8) +
    circle(x, 246, 19, v.c) + circle(x, 246, 13, '#FFF3C4') + circle(x - 90, 246, 11, skin) + circle(x + 90, 246, 11, skin) + circle(x - 68, 214, 11, v.c) + circle(x + 68, 214, 11, v.c) + stroke(`M${x - 72},242 L${x - 68},222 M${x + 72},242 L${x + 68},222`, v.k, 4);
  s.still(ellipse(x, 380, 90, 9, '#000', 'opacity=".35"'));
  return s.add({ move: 'jog', svg: people + scooter, box: [200, 80, 270, 306] }).build();
}

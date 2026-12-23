// The three worlds outdoors (ported from design/final/source/world.py).
import { circle, each, group, linear, n, path, radial, rect, stroke, times } from '../characters/svg';
import type { ThemeId } from '../theme/vocabulary';
import { SceneBuilder } from './layers';
import * as p from './props';

export interface WorldOptions {
  night?: boolean;
  /** The little secrets that are out right now (codes from src/rules/secrets.ts). */
  out?: ReadonlySet<string>;
  /** Which hat the alligator wears this week. */
  hat?: number;
  /** Where the briefcase was left this week (0..3). */
  spot?: number;
  /** Passing things (train, yacht, helicopter). Off for calm scenes. */
  traffic?: boolean;
  /** The spider waves back after you tap it. */
  spiderWaves?: boolean;
  /** Leave the sky above the web and spider free (scenes with big words on top). */
  web?: boolean;
  /** Only the buildings: no radio tower, flamingos or pigeons behind someone's head (plans). */
  plain?: boolean;
}

/** A tap target round a small secret: at least 44 px on the phone. */
const reach = (x: number, y: number, r = 40): string => circle(x, y, r, '#000', 'opacity="0"');

export function viceWorld(w: number, o: WorldOptions = {}): SceneBuilder {
  const { night = false, out = new Set(), hat = 0, traffic = true, plain } = o;
  const b = new SceneBuilder(w);
  const [skyDefs, sky] = linear(night ? [[0, '#0B0A24'], [0.55, '#2B1656'], [0.85, '#7A2C86'], [1, '#C2478F']] : [[0, '#1C0F45'], [0.3, '#6B2A97'], [0.55, '#E24C93'], [0.76, '#FF9A5E'], [1, '#FFD28A']]);
  const [sunDefs, sun] = linear([[0, '#FFF3B0'], [1, '#FF7A6B']]);
  const sx = n(w * 0.7);
  b.still(skyDefs + rect(0, 0, w, 330, 0, sky) + sunDefs + (night ? circle(sx, 90, 30, '#FFF1DC') + times(40, (i) => circle((i * 137) % w, (i * 53) % 170, 1.4, '#FFF')) : circle(sx, 212, 62, sun)));
  b.still(each([[w * 0.08, 96, 90], [w * 0.44, 60, 120], [w * 0.8, 130, 70]], ([x, y, l]) => path(`M${n(x)},${y} h${l} q8,0 8,5 q0,5 -8,5 h-${(l * 1.3).toFixed(0)} q-8,0 -8,-5 q0,-5 8,-5z`, '#FFD9C9', 'opacity=".5"')));
  const blocks = [[0, 46, 50], [52, 30, 84], [88, 60, 40], [170, 36, 100], [212, 50, 60], [300, 40, 76], [346, 28, 48], [430, 64, 58], [500, 32, 92], [540, 44, 44], [640, 38, 70], [690, 60, 46], [790, 34, 88], [830, 52, 54]];
  b.loop('far', each(blocks, ([x, ww, h]) => rect(x, 262 - h, ww, h + 6, 3, night ? '#2C1A58' : '#8A3A9C')));
  if (!plain) b.once('far', p.radioTower(280, 262));
  if (out.has('painted_egg')) b.once('far', p.paintedEgg(280, 262) + reach(280, 66), 'painted_egg', 280);
  else if (!plain) b.once('far', p.paintedEgg(280, 262));
  const [seaDefs, sea] = linear(night ? [[0, '#8C3A93'], [0.5, '#3A1F6B'], [1, '#1A1048']] : [[0, '#FF9E8A'], [0.5, '#B04AA6'], [1, '#3B1D78']]);
  b.still(seaDefs + rect(0, 262, w, 74, 0, sea) + times(7, (i) => rect(n(w * 0.7 - 50 + ((i * 29) % 60)), 268 + i * 8, 60 - i * 5, 2.6, 1.3, '#FFE9A8', 'opacity=".8"')));
  if (out.has('jet_ski_dog')) b.add({ move: 'ltr', delay: 6, svg: group(p.jetDog(), 0, 300) + reach(44, 280, 46), box: [-50, 230, 150, 90], secret: 'jet_ski_dog' });
  if (traffic) b.add({ move: 'rtl', seconds: 23, delay: 9, svg: group(p.helicopter(), 0, 74), box: [-64, 54, 138, 212] });
  if (out.has('two_am_visitor')) b.add({ move: 'bob', svg: group(p.ufo(), n(w * 0.32), 78) + reach(w * 0.32, 84, 44), box: [w * 0.32 - 46, 36, 92, 112], secret: 'two_am_visitor' });
  const front =
    p.hotel(20, 118, 120, '#FF8FA8', '#7DF3FF') + p.palm(168, 330, 130) + p.hotel(210, 96, 88, '#7CE0D3', '#FF4F8B') + p.palm(330, 330, 104) + p.palm(520, 330, 142) + p.hotel(556, 130, 104, '#FFC07A', '#FF4F8B') + p.palm(716, 330, 118) + p.palm(860, 330, 134);
  const birds = plain ? '' : group(p.flamingo(), 430, 332) + group(p.flamingo(), 462, 334, 0, 0, 0, 0.8);
  const gator = group(p.gator(hat), 800, 327);
  const pavement = rect(-2, 326, 904, 12, 0, night ? '#6B3A86' : '#F3B58E');
  // One of each, however wide the laptop is.
  const found = out.has('alligator_hat');
  b.loop('mid', front).once('mid', birds + (found ? '' : gator)).loop('mid', pavement);
  if (found) b.once('mid', gator + reach(815, 312, 46), 'alligator_hat', 815);
  const [roadDefs, road] = linear([[0, '#3A2160'], [1, '#1B1038']]);
  b.still(roadDefs + rect(0, 336, w, 70, 0, road));
  b.loop('near', times(9, (i) => rect(10 + i * 100, 384, 46, 5, 2.5, '#FFC98A')));
  return b;
}

const FAR_TOWERS = [[0, 54, 120], [58, 40, 170], [104, 62, 104], [172, 46, 196], [224, 70, 130], [300, 40, 210], [346, 58, 116], [410, 48, 164], [464, 72, 98], [542, 44, 184], [592, 60, 126], [658, 40, 220], [704, 66, 108], [776, 48, 172], [830, 66, 126]];
const MID_TOWERS = [[0, 96, 76], [104, 74, 128], [186, 110, 60], [304, 84, 146], [396, 100, 84], [504, 70, 118], [582, 120, 66], [712, 80, 138], [800, 92, 88]];

export function skylineWorld(w: number, o: WorldOptions = {}): SceneBuilder {
  const { out = new Set(), traffic = true, web = true, plain } = o;
  const b = new SceneBuilder(w);
  const [skyDefs, sky] = linear([[0, '#061019'], [0.35, '#0B3046'], [0.68, '#127A93'], [0.88, '#FF8C8F'], [1, '#FFC6A0']]);
  const mx = w * 0.74;
  b.still(skyDefs + rect(0, 0, w, 400, 0, sky) + circle(n(mx), 92, 34, '#EAFBFF') + circle(n(mx - 10), 84, 6, '#CBE8F0') + circle(n(mx + 9), 100, 4.5, '#CBE8F0') + times(34, (i) => circle((i * 149) % w, (i * 47) % 130, 1.3, '#EAFBFF')));
  b.loop('far', FAR_TOWERS.map(([x, ww, h], i) => p.building(x, ww, h, '#155A72', '#2F8FA8', 320, i)).join('') + stroke('M320,110 v-40 M678,100 v-46', '#155A72', 4));
  const legs = Array.from({ length: Math.ceil((w - 40) / 130) }, (_, i) => 40 + i * 130);
  b.still(stroke(`M0,262 H${w}`, '#0C3040', 7) + each(legs, (x) => stroke(`M${x},262 V340`, '#0C3040', 5)));
  if (traffic) b.add({ move: 'rtl', seconds: 12, delay: 5, svg: group(p.train(), 0, 260), box: [0, 224, 334, 34] });
  b.loop('mid', MID_TOWERS.map(([x, ww, h], i) => p.building(x, ww, h, '#0B2C3B', i % 2 ? '#FFD98A' : '#59DFF5', 340, i + 3)).join('') + p.waterTank(240, 280) + p.waterTank(640, 274) + p.waterTank(840, 252) + stroke('M346,194 v-26 m-10,8 h20 M752,202 v-30 m-12,8 h24', '#0B2C3B', 3));
  const [roofDefs, roof] = linear([[0, '#1C5468'], [1, '#0A2530']]);
  b.still(roofDefs + rect(0, 352, w, 60, 0, roof) + rect(0, 346, w, 11, 0, '#2E7D95'));
  b.loop('near', times(9, (i) => rect(i * 112, 372, 58, 12, 1, '#123F50') + rect(i * 112 + 66, 388, 40, 12, 1, '#123F50')));
  b.loop('mid', (plain ? '' : group(p.pigeon(), 180, 347) + group(p.pigeon('#C6D6DE'), 208, 347, 0, 0, 0, 0.9)) + rect(700, 312, 34, 36, 3, '#123F50') + stroke('M704,320 h26 M704,328 h26 M704,336 h26', '#2E7D95', 2.5));
  if (out.has('ledge_pizza')) b.once('mid', group(p.pizza(), 560, 344) + reach(562, 330, 44), 'ledge_pizza', 562);
  if (web) b.still(group(p.web(), 0, 0));
  if (out.has('thread_spider')) {
    const x = w * (w > 320 ? 0.42 : 0.86);
    b.add({ move: 'drop', svg: group(`<g transform="scale(1.7)">${p.spider(56, o.spiderWaves)}</g>`, n(x), 0) + reach(x, 106, 40), box: [x - 40, -102, 80, 250], secret: 'thread_spider' });
  }
  return b;
}

/** Four places the briefcase turns up in, all on the promenade. */
const CASE_SPOTS = [452, 300, 664, 836];

export function firstlightWorld(w: number, o: WorldOptions = {}): SceneBuilder {
  const { night = false, out = new Set(), traffic = true, spot = 0 } = o;
  const b = new SceneBuilder(w);
  const [skyDefs, sky] = linear(night ? [[0, '#0B0907'], [0.5, '#1E1712'], [0.8, '#4A321E'], [1, '#8E5A2C']] : [[0, '#17120E'], [0.3, '#3C2A1C'], [0.55, '#8E5A2C'], [0.72, '#E7A85A'], [0.84, '#FFE0A8']]);
  const sx = w * 0.72;
  const [glowDefs, glow] = radial([[0, '#FFF3D2'], [0.25, '#FFE0A8'], [1, 'rgba(255,224,168,0)']], 0.5, 0.5, 0.5);
  b.still(skyDefs + rect(0, 0, w, 330, 0, sky) + glowDefs + circle(n(sx), 236, 120, glow, 'opacity=".8"') + (night ? circle(n(w * 0.76), 84, 22, '#F1ECE4') : circle(n(sx), 236, 26, '#FFF7E2')));
  b.still(each([[w * 0.05, 150, 160], [w * 0.3, 120, 210], [w * 0.62, 168, 190], [w * 0.12, 186, 120]], ([x, y, l]) => rect(n(x), y, l, 3, 1.5, '#FFE0A8', 'opacity=".3"')));
  b.loop('far', path('M0,262 L60,214 L120,240 L200,176 L280,226 L350,200 L420,248 L520,190 L600,232 L690,184 L770,236 L840,212 L900,262Z', '#6B4728') + path('M0,262 L90,236 L180,250 L300,222 L400,254 L560,226 L680,252 L800,230 L900,262Z', '#4C331E'));
  const [seaDefs, sea] = linear(night ? [[0, '#5B3D22'], [0.4, '#2C2018'], [1, '#2A1E15']] : [[0, '#E7A85A'], [0.4, '#7A5230'], [1, '#2A1E15']]);
  b.still(seaDefs + rect(0, 260, w, 78, 0, sea) + times(7, (i) => rect(n(sx - 44 + ((i * 31) % 50)), 266 + i * 8, 58 - i * 5, 2.4, 1.2, '#FFF3D2', 'opacity=".75"')));
  if (traffic) {
    b.add({ move: 'rtl', seconds: 60, delay: 22, svg: group(p.yacht(), 0, 288), box: [-8, 236, 106, 54] });
    b.add({ move: 'ltr', seconds: 19, delay: 7, svg: group(p.drone(), 0, 92), box: [-34, 80, 68, 76] });
  }
  const railing = rect(-2, 326, 904, 5, 0, '#C9B8A2') + times(30, (i) => rect(i * 30, 326, 4, 14, 0, '#C9B8A2'));
  b.loop('mid', p.pine(40, 332, 120) + p.casino(96, 332) + p.cypress(320, 332, 80) + p.cypress(344, 332, 104) + p.cypress(368, 332, 72) + p.pine(500, 332, 136) + rect(560, 268, 74, 66, 2, '#4A3421') + path('M552,270 L597,240 L642,270Z', '#7E3B22') + each([572, 592, 612], (x) => rect(x, 288, 12, 18, 1, '#FFCB7A')) + p.cypress(690, 332, 92) + p.pine(780, 332, 112) + railing);
  if (out.has('briefcase')) {
    const x = CASE_SPOTS[spot % CASE_SPOTS.length];
    b.once('mid', group(p.briefcase(), x, 334) + reach(x, 318, 44), 'briefcase', x);
  }
  const [roadDefs, road] = linear([[0, '#2E251D'], [1, '#14100C']]);
  b.still(roadDefs + rect(0, 338, w, 70, 0, road));
  b.loop('near', times(9, (i) => rect(10 + i * 100, 384, 52, 4, 2, '#E7A85A')));
  if (traffic) {
    const [scanDefs, scan] = linear([[0, 'rgba(231,168,90,0)'], [1, 'rgba(231,168,90,.42)']], 0, 0, 1, 0);
    b.add({ move: 'scan', svg: scanDefs + rect(-90, 0, 90, 400, 0, scan) + rect(0, 0, 2.5, 400, 0, '#FFD79A'), box: [-90, 0, 93, 400] });
  }
  return b;
}

export function world(theme: ThemeId, w: number, o?: WorldOptions): SceneBuilder {
  return theme === 'vice' ? viceWorld(w, o) : theme === 'skyline' ? skylineWorld(w, o) : firstlightWorld(w, o);
}

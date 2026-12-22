// Where Ro and Ar spend their time, indoors and out (ported from design/final/source/rooms.py).
// 640 × 400 units unless a width is given.
import { figure, skinOf, type FigureOptions, type Who } from '../characters/figure';
import { circle, dark, each, ellipse, group, light, linear, n, path, radial, rect, stroke, times, uid } from '../characters/svg';
import type { ThemeId } from '../theme/vocabulary';
import { flat, SceneBuilder, type Box, type Layer, type Scene } from './layers';
import { convertible, coupe, flamingo, HEART, openCoupe, popcorn, web } from './props';
import { world, type WorldOptions } from './worlds';

interface Room {
  wall: string;
  wall2: string;
  floor: string;
  wood: string;
  soft: string;
  soft2: string;
  lamp: string;
  rug: string;
}
export const ROOMS: Record<ThemeId, Room> = {
  vice: { wall: '#3A1D63', wall2: '#5B2A86', floor: '#22123F', wood: '#FF9A5E', soft: '#FF4F8B', soft2: '#C92E70', lamp: '#FFD98A', rug: '#2FC7B5' },
  skyline: { wall: '#123E50', wall2: '#1B5A70', floor: '#0A2530', wood: '#C98A5B', soft: '#1FA9C6', soft2: '#137C95', lamp: '#FFE2AE', rug: '#E4304A' },
  firstlight: { wall: '#2F231A', wall2: '#4A3625', floor: '#17110D', wood: '#8A5A33', soft: '#7E3B22', soft2: '#5A2816', lamp: '#FFCB7A', rug: '#3F8274' },
};

/** Where the feet go: on the pavement, or on the roof in Skyline. */
const feet = (t: ThemeId) => (t === 'skyline' ? 360 : 386);

// ---------- people ----------
interface Standing extends FigureOptions {
  flip?: boolean;
}
export function person(who: Who, t: ThemeId, x: number, y: number, h: number, { flip, ...o }: Standing = {}): string {
  const s = h / 320;
  const body = figure(who, t, o);
  return `<g transform="translate(${n(x)} ${(y - 307 * s).toFixed(1)}) scale(${s.toFixed(3)})">${flip ? `<g transform="translate(200 0) scale(-1 1)">${body}</g>` : body}</g>`;
}
const personBox = (x: number, y: number, h: number): Box => [x - (h / 320) * 50, y - (h / 320) * 317, (h / 320) * 300, h * 1.03];

export function walker(t: ThemeId, x: number, y: number, h: number, o: FigureOptions = {}): Layer {
  const s = h / 320;
  const frames = (['walk0', 'walk1', 'walk2', 'walk3'] as const).map((pose) => figure('ro', t, { ...o, pose }));
  return { svg: '', move: 'walk', frames, box: [x - 50 * s, y - 307 * s, 300 * s, h] };
}

function pair(t: ThemeId, cx: number, y: number, h: number, ready = false): Layer {
  const g = 200 * (h / 320) * 0.36;
  const half = 100 * (h / 320);
  const [ro, ar]: [FigureOptions, FigureOptions] = ready
    ? [{ pose: 'cool', mood: 'happy' }, { pose: 'wave', mood: 'wink' }]
    : [{ pose: 'pairLeft', mood: 'happy', tilt: 4 }, { pose: 'pairRight', mood: 'heart', tilt: 4 }];
  const gap = ready ? g * 1.25 : g;
  return {
    move: ready ? 'bob' : 'sway',
    svg: person('ro', t, cx - gap - half, y, h, ro) + person('ar', t, cx + gap - half, y, h * 0.97, { ...ar, flip: true }),
    box: [cx - h * 0.62, y - h, h * 1.24, h * 1.02],
  };
}

// ---------- furniture ----------
function windowView(t: ThemeId, x: number, y: number, w: number, h: number, night = false, out?: ReadonlySet<string>): string {
  const id = uid('w');
  const r = t === 'vice' ? 10 : 3;
  const frame = light(ROOMS[t].wall2, 0.25);
  return `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath></defs><g clip-path="url(#${id})"><g transform="translate(${x - 40} ${y - 20}) scale(${((h + 26) / 360).toFixed(3)})">${flat(world(t, 760, { night, traffic: false, out }).build())}</g></g>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${frame}" stroke-width="7"/>${stroke(`M${x + w / 2},${y} v${h}`, frame, 4)}`;
}
function lamp(b: SceneBuilder, t: ThemeId, x: number, y: number, h = 170): void {
  const m = ROOMS[t];
  const [defs, glow] = radial([[0, m.lamp], [1, 'rgba(255,217,138,0)']], 0.5, 0.5, 0.5);
  b.add({ move: 'flick', svg: defs + circle(x, y - h, 90, glow, 'opacity=".55"'), box: [x - 90, y - h - 90, 180, 180], opacity: 0.5 });
  b.still(stroke(`M${x},${y} V${y - h}`, dark(m.wood, 0.3), 5) + ellipse(x, y, 20, 5, dark(m.wood, 0.3)) + path(`M${x - 20},${y - h - 22} H${x + 20} L${x + 30},${y - h + 14} H${x - 30}Z`, m.lamp));
}
const plant = (x: number, y: number, c = '#2E9C6B'): string =>
  each([[-34, -44], [34, -50], [-12, -72], [16, -70], [-44, -14], [44, -18]], ([dx, dy], i) => path(`M${x},${y - 26} Q${n(x + dx * 0.3)},${n(y - 26 + dy * 0.9)} ${x + dx},${y - 26 + dy} Q${n(x + dx * 0.7)},${n(y - 26 + dy * 0.3)} ${x},${y - 26}Z`, i % 2 ? c : light(c, 0.18))) + path(`M${x - 18},${y - 28} H${x + 18} L${x + 13},${y} H${x - 13}Z`, '#E98A5B');
function shelf(t: ThemeId, x: number, y: number): string {
  const books: [number, string][] = [[34, '#FF7A8A'], [40, '#FFD04A'], [30, '#2FC7B5'], [38, '#F1ECE4'], [28, '#7C5CFF']];
  const keepsake: Record<ThemeId, () => string> = {
    vice: () => group(flamingo(), x + 92, y, 0, 0, 0, 0.62),
    skyline: () => group(rect(-13, -18, 26, 18, 4, '#17202A') + circle(0, -9, 7, '#5BE3FF') + circle(0, -9, 3, '#0A1A22') + rect(-8, -23, 12, 6, 2, '#17202A'), x + 92, y),
    firstlight: () => group(path('M-9,-26 H9 L0,-13Z', '#EAF4F0', 'opacity=".9"') + path('M-6,-23 H6 L0,-14Z', '#E7A85A') + stroke('M0,-13 V-2 M-7,-1 H7', '#EAF4F0', 2) + circle(5, -27, 3, '#7E9B3A'), x + 92, y),
  };
  return rect(x, y, 120, 7, 2, ROOMS[t].wood) + each(books, ([h, c], i) => rect(x + 8 + i * 11, y - h, 9, h, 1.5, c)) + keepsake[t]();
}
function sofa(t: ThemeId, x: number, w: number, y = 364): [back: string, front: string] {
  const m = ROOMS[t];
  return [
    rect(x, y - 128, w, 110, 22, m.soft2) + times(2, (i) => rect(x + 16 + (i * (w - 32)) / 2, y - 122, (w - 32) / 2 - 6, 90, 16, m.soft)),
    rect(x - 8, y - 54, w + 16, 44, 16, m.soft) + rect(x - 22, y - 84, 40, 76, 17, light(m.soft, 0.08)) + rect(x + w - 18, y - 84, 40, 76, 17, light(m.soft, 0.08)) + rect(x - 6, y - 10, 12, 10, 3, m.wood) + rect(x + w - 6, y - 10, 12, 10, 3, m.wood),
  ];
}

export interface RoomOptions {
  night?: boolean;
  /** Where the window sits; null for none. */
  windowX?: number | null;
  /** The whole width drawn: the room carries on to both sides of the 640 in the middle. */
  w?: number;
  /** Which part of the 640 sits at the left edge (0 on phones); the middle one when missing. */
  left?: number;
  /** Little secrets out in the street, seen through the window. */
  out?: ReadonlySet<string>;
  /** Skyline's photo of the day, hung on Ro's wall. */
  photo?: boolean;
}
function room(t: ThemeId, o: RoomOptions = {}): SceneBuilder {
  const m = ROOMS[t];
  const { w = 640, windowX = 196 } = o;
  const b = new SceneBuilder(w);
  const [defs, wall] = linear([[0, m.wall], [1, m.wall2]]);
  b.still(defs + rect(0, 0, w, 330, 0, wall) + (windowX === null ? '' : windowView(t, windowX, 44, 250, 170, o.night, o.out)) + rect(0, 326, w, 80, 0, m.floor) + rect(0, 322, w, 6, 0, light(m.wall2, 0.12)) + ellipse(320 + offset(o), 364, 250, 24, m.rug, 'opacity=".45"'));
  if (windowX !== null && o.out?.has('two_am_visitor')) b.add({ svg: rect(windowX, 44, 250, 170, 0, '#000', 'opacity="0"'), secret: 'two_am_visitor' });
  if (t === 'skyline') b.still(`<g transform="translate(${w} 0) scale(-1 1)">${web(90)}</g>`);
  if (o.photo) b.add({ svg: photo(t, 474 + offset(o), 44), secret: 'photo_of_the_day' });
  return b;
}
/** A snapshot of the street in a white frame, pinned up a little crooked. */
export function photo(t: ThemeId, x: number, y: number): string {
  const view = flat(home(t, 380, { cx: 0.5, h: 230, calm: true }));
  return `<g transform="translate(${x} ${y}) rotate(-6) scale(.72)">${rect(0, 0, 118, 128, 4, '#FFF')}<svg x="9" y="9" width="100" height="88" viewBox="0 60 380 330" preserveAspectRatio="xMidYMax slice">${view}</svg></g>`;
}

const offset = (o: RoomOptions) => (o.left !== undefined ? -o.left : ((o.w ?? 640) - 640) / 2);
const windowAt = (x: number, o: RoomOptions) => x + offset(o);

/** Puts a 640-wide room in the middle of a wider one (tablets, the laptop). */
function placed(b: SceneBuilder, o: RoomOptions, build: (inner: SceneBuilder) => void): Scene {
  const dx = offset(o);
  if (dx === 0) {
    build(b);
    return b.build();
  }
  const inner = new SceneBuilder(640);
  build(inner);
  for (const l of inner.layers) {
    if (!l.move && !l.box) b.still(group(l.svg, dx, 0));
    else b.add({ ...l, svg: l.svg && group(l.svg, dx, 0), ...(l.box ? { box: [l.box[0] + dx, l.box[1], l.box[2], l.box[3]] as const } : {}) });
  }
  return b.build();
}
const glowOval = (cx: number, cy: number, rx: number, ry: number, opacity: number): Layer => {
  const [defs, glow] = radial([[0, '#7DE6F2'], [1, 'rgba(125,230,242,0)']], 0.5, 0.5, 0.5);
  return { move: 'flick', svg: defs + ellipse(cx, cy, rx, ry, glow, `opacity="${opacity}"`), box: [cx - rx, cy - ry, rx * 2, ry * 2] };
};

// ---------- indoors ----------
export function working(t: ThemeId, o: RoomOptions = {}): Scene {
  const m = ROOMS[t];
  return placed(room(t, { ...o, windowX: windowAt(196, o) }), o, (b) => {
    b.still(shelf(t, 30, 150));
    lamp(b, t, 580, 358);
    b.add({ move: 'bob', svg: person('ro', t, 222, 352, 250, { pose: 'hold', mood: 'ring', mouth: 'flat', shadow: false }), box: personBox(222, 352, 250) });
    const desk = rect(120, 268, 400, 14, 5, m.wood) + rect(140, 282, 12, 80, 3, dark(m.wood, 0.3)) + rect(488, 282, 12, 80, 3, dark(m.wood, 0.3)) + rect(152, 282, 336, 34, 3, dark(m.wood, 0.2));
    const laptop = path('M270,268 L262,206 Q262,200 268,200 H372 Q378,200 378,206 L370,268Z', '#D7DBE4') + circle(320, 234, 8, m.soft);
    const mug = rect(422, 246, 22, 22, 4, m.soft) + stroke('M444,252 q10,5 0,11', m.soft, 4);
    b.still(desk + laptop + mug + each(['#FFD04A', '#2FC7B5', '#FF7A8A'], (c, i) => rect(170 - i * 2, 260 - i * 8, 52, 8, 2, c)));
    b.add({ move: 'bob', svg: stroke('M428,240 q-4,-8 1,-14 M438,240 q-4,-8 1,-14', '#FFF', 2.5, 'opacity=".5"'), box: [420, 222, 26, 22] });
  });
}
export function reading(t: ThemeId, o: RoomOptions = {}): Scene {
  const m = ROOMS[t];
  const x = 210;
  return placed(room(t, { ...o, night: true, windowX: o.windowX === undefined ? windowAt(40, o) : o.windowX }), o, (b) => {
    b.still(shelf(t, 470, 150));
    lamp(b, t, 536, 356, 190);
    b.still(rect(x, 176, 220, 178, 44, m.soft2) + rect(x + 22, 194, 176, 120, 30, m.soft) + person('ro', t, 222, 374, 250, { pose: 'hold', mood: 'side', shadow: false, legs: false }) + rect(x + 30, 300, 160, 46, 14, light(m.soft, 0.06)) + rect(x - 20, 246, 54, 108, 25, m.soft) + rect(x + 186, 246, 54, 108, 25, m.soft));
    const skin = skinOf('ro', t);
    b.add({ move: 'bob', svg: path('M320,246 Q296,236 268,242 V286 Q296,280 320,290Z', '#FFD04A') + path('M320,246 Q344,236 372,242 V286 Q344,280 320,290Z', '#E9A63A') + circle(294, 264, 9, '#FFF1DC') + circle(268, 268, 9, skin) + circle(372, 268, 9, skin), box: [255, 236, 130, 58] });
    b.still(plant(120, 356));
  });
}
export function gaming(t: ThemeId, o: RoomOptions = {}): Scene {
  const m = ROOMS[t];
  const [back, front] = sofa(t, 180, 280);
  const skin = skinOf('ro', t);
  return placed(room(t, { ...o, night: true, windowX: windowAt(196, o) }), o, (b) => {
    b.still(shelf(t, 30, 214) + plant(580, 352) + back);
    b.add({ move: 'bob', svg: person('ro', t, 222, 372, 250, { pose: 'hold', mood: 'play', mouth: 'open', shadow: false, legs: false }), box: personBox(222, 372, 250) });
    b.still(front + path('M284,268 Q320,256 356,268 Q370,276 368,296 Q360,304 350,292 H290 Q280,304 272,296 Q270,276 284,268Z', '#F4F6FA') + circle(300, 278, 5, '#120A24') + circle(340, 278, 5, m.soft) + circle(274, 284, 9, skin) + circle(366, 284, 9, skin));
    b.add(glowOval(320, 340, 300, 150, 0.35));
    b.still(rect(230, 384, 180, 30, 4, '#0B0912') + rect(236, 390, 168, 30, 2, '#7DE6F2'));
  });
}
const FONT: Record<ThemeId, string> = { vice: 'Anton', skyline: 'Saira', firstlight: 'Rajdhani' };
export function asleep(t: ThemeId, o: RoomOptions = {}): Scene {
  const m = ROOMS[t];
  const w = o.w ?? 640;
  const b0 = room(t, { ...o, night: true, windowX: windowAt(300, o) });
  b0.still(rect(0, 0, w, 330, 0, '#07061A', 'opacity=".42"'));
  return placed(b0, o, (b) => {
    if (b !== b0) b.still('');
    b.still(rect(80, 190, 26, 160, 10, m.wood) + rect(90, 280, 470, 66, 14, dark(m.wood, 0.25)) + rect(98, 262, 456, 40, 16, '#F1ECE4') + rect(108, 226, 130, 54, 24, '#FFFFFF') +
      `<g transform="translate(118 344) rotate(-84) scale(.72)">${figure('ro', t, { mood: 'sleep', mouth: 'flat', shadow: false, legs: false })}</g>`);
    b.add({ move: 'bob', seconds: 5, svg: path('M236,262 Q250,226 320,232 Q440,214 560,250 V322 Q400,334 232,318 Q224,288 236,262Z', m.soft) + path('M236,262 Q250,226 292,231 Q262,262 270,320 L232,318 Q224,288 236,262Z', light(m.soft, 0.25)), box: [226, 220, 336, 112] });
    [0, 1, 2].forEach((i) => b.add({ move: 'rise', delay: i, svg: `<text x="${250 + i * 22}" y="${170 - i * 16}" font-family="${FONT[t]}" font-size="${26 + i * 6}" fill="#FFF1DC">z</text>`, box: [244 + i * 22, 130 - i * 16, 40, 48] }));
    b.still(rect(570, 290, 50, 66, 4, m.wood) + rect(580, 250, 30, 40, 6, m.lamp, 'opacity=".9"'));
  });
}

// ---------- outdoors ----------
export interface HomeOptions extends WorldOptions {
  /** Where Ro is, as a part of the width. */
  cx?: number;
  h?: number;
  person?: FigureOptions;
  /** Only the street: nothing passes by. */
  calm?: boolean;
  /** Ro cheers instead of walking (after a tick). */
  cheer?: boolean;
  /** The getaway car has pulled up (First Light). */
  carWaiting?: boolean;
  /** He hangs from the ceiling (Skyline). */
  hang?: boolean;
}
export function home(t: ThemeId, w: number, { cx = 0.42, h = 190, person: who, calm, cheer, carWaiting, hang, ...o }: HomeOptions = {}): Scene {
  const y = feet(t);
  const b = world(t, w, calm ? { ...o, traffic: false } : o);
  if (carWaiting && t === 'firstlight') b.add({ svg: group(coupe(), n(w * cx + 40), 368), secret: 'getaway_car' });
  else if (!calm && t !== 'skyline') b.add({ move: 'ltr', seconds: 9, delay: 3, svg: group(t === 'vice' ? convertible() : coupe(), 0, 368), box: [-2, 294, 334, 82] });
  if (o.out?.has('two_of_them') && t === 'skyline') b.add(swingers());
  const x = w * cx - h * 0.31;
  if (cheer) b.add({ move: 'bob', seconds: 0.6, svg: person('ro', t, x, y, h, { ...who, pose: 'cheer', mood: 'star', mouth: 'open' }), box: personBox(x, y, h) });
  else if (hang) {
    const k = h / 320;
    b.add({ move: 'hang', svg: group(`${stroke('M100,300 V700', '#CFF7FF', 4)}${figure('ro', t, { pose: 'hang', mood: 'happy', shadow: false })}`, n(w * cx + 100 * k), n(330 * k), 180, 0, 0, n(k, 4)), box: [w * cx - 100 * k, -20, 200 * k, 340 * k], secret: 'upside_down' });
  } else {
    const step = walker(t, x, y, h, { ...who, looseTie: o.out?.has('dressed_up') || who?.looseTie });
    b.add(o.out?.has('dressed_up') ? { ...step, secret: 'dressed_up' } : step);
  }
  return b.build();
}
/** On date days the two of them swing past behind the towers (Skyline). */
function swingers(): Layer {
  const one = (who: Who, x: number, y: number) => `<g transform="translate(${x} ${y}) scale(.3)">${stroke('M150,20 L320,-300', '#CFF7FF', 5)}${figure(who, 'skyline', { pose: 'swing', mood: 'happy', shadow: false })}</g>`;
  return { move: 'ltr', seconds: 10, delay: 2, svg: one('ro', 0, 70) + one('ar', 80, 96) + circle(70, 130, 60, '#000', 'opacity="0"'), box: [0, -20, 190, 230], secret: 'two_of_them' };
}
/** Ar leans in from the side. */
export function visit(t: ThemeId, w: number, { cx = 0.42, h = 190, always = true }: { cx?: number; h?: number; always?: boolean } = {}): Scene {
  const y = feet(t);
  const s = h / 320;
  const b = world(t, w, { traffic: false });
  b.add(walker(t, w * cx - h * 0.31, y, h, { mood: always ? 'side' : 'open' }));
  const [x, top] = [w - 118 * s, y - 307 * s];
  b.add({ ...(always ? {} : { move: 'peek' as const }), svg: group(figure('ar', t, { pose: 'wave', mood: 'wink', shadow: false }), n(x), n(top), -9, 100, 300, n(s, 4)), box: [x - 70 * s, top - 10, 230 * s, h + 20] });
  return b.build();
}

// ---------- the two of them ----------
const lights = (b: SceneBuilder, w: number, y: number) => {
  const colours = ['#FFD98A', '#FF7FB0', '#7DE6F2', '#FFD98A', '#B9FF7A'];
  const drop = [10, 20, 21, 12, 1];
  const strings = Array.from({ length: Math.floor(w / 160) + 1 }, (_, i) => i * 160 - 20);
  b.still(each(strings, (x) => stroke(`M${x},${y} Q${x + 80},${y + 44} ${x + 160},${y}`, '#FFF1DC', 1.6, 'opacity=".5"')));
  // Bulbs twinkle in two turns: two layers, not one per bulb.
  [0, 1].forEach((turn) =>
    b.add({ move: 'blink', delay: turn * 1.1, box: [0, y, w, 34], svg: each(strings, (x, i) => each(colours, (c, k) => ((i + k) % 2 === turn ? circle(x + 16 + k * 32, y + 4 + drop[k], 5, c) : ''))) }));
};
const heart = (b: SceneBuilder, x: number, y: number, s: number, c = '#FF5C8A', delay = 0) => b.add({ move: 'rise', delay, svg: group(path(HEART, c), n(x), n(y), 0, 0, 0, s), box: [x - 14 * s, y - 14 * s, 28 * s, 28 * s] });
export function fireworks(b: SceneBuilder, w: number, up = 0): void {
  const bursts: [number, number, number, string][] = [[w * 0.17, 150, 40, '#FFD04A'], [w * 0.86, 170, 46, '#7DE6F2'], [w * 0.66, 96, 28, '#FF7FB0']];
  bursts.forEach(([x, y0, r, c], i) => {
    const y = y0 - up;
    b.add({
      move: 'blink', delay: i * 0.7, box: [x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8],
      svg: times(12, (k) => {
        const a = (k * Math.PI) / 6;
        return stroke(`M${(x + Math.cos(a) * r * 0.35).toFixed(0)},${(y + Math.sin(a) * r * 0.35).toFixed(0)} L${(x + Math.cos(a) * r).toFixed(0)},${(y + Math.sin(a) * r).toFixed(0)}`, c, 3);
      }),
    });
  });
}
export interface CoupleOptions {
  cx?: number;
  h?: number;
  /** Extra sky drawn above the scene, for full-screen phones. */
  sky?: number;
  /** Before the date: dressed and waiting, in daylight. */
  ready?: boolean;
  out?: ReadonlySet<string>;
}
const NIGHT_SKY: Record<ThemeId, string> = { vice: '#0B0A24', skyline: '#061019', firstlight: '#0B0907' };
const STREET: Record<ThemeId, string> = { vice: '#1B1038', skyline: '#0A2530', firstlight: '#14100C' };
function extraSky(b: SceneBuilder, t: ThemeId, up: number) {
  if (up <= 0) return;
  b.still(rect(0, 398, b.w, 60, 0, STREET[t]) + rect(0, -up, b.w, up + 1, 0, NIGHT_SKY[t]) + times(46, (i) => circle((i * 97) % b.w, n(-up + ((i * 61) % (up + 60))), 1.3, '#FFF', 'opacity=".8"')));
}
export function date(t: ThemeId, w: number, { cx = w * 0.5, h = 225, sky = 0, ready = false, out }: CoupleOptions = {}): Scene {
  const y = t === 'skyline' ? 362 : 372;
  const b = world(t, w, { night: !ready, traffic: false, web: sky === 0, out });
  if (ready) {
    if (out?.has('two_of_them') && t === 'skyline') b.add(swingers());
    b.add(pair(t, cx, y, h, true));
    heart(b, cx, y - h * 1.02, 1.3);
    return b.build();
  }
  extraSky(b, t, sky);
  fireworks(b, w);
  if (sky) fireworks(b, w * 0.8, sky * 0.6);
  lights(b, w, 34);
  if (w > 520) {
    const x = cx + 170;
    b.still(path(`M${x - 34},${y - 58} H${x + 34} L${x + 26},${y - 4} H${x - 26}Z`, '#FFF7EA') + ellipse(x, y - 58, 38, 8, '#FFFFFF') + rect(x - 2, y - 82, 4, 22, 2, '#FFF1DC') + path(`M${x},${y - 98} q8,9 0,16 q-8,-7 0,-16z`, '#FFB347') + path(`M${x + 12},${y - 80} h12 l-6,9z`, '#FF7FB0') + stroke(`M${x + 18},${y - 71} v9`, '#FFF', 2) + path(`M${x - 24},${y - 80} h12 l-6,9z`, '#FF7FB0') + stroke(`M${x - 18},${y - 71} v9`, '#FFF', 2));
  }
  b.add(pair(t, cx, y, h));
  heart(b, cx - 10, y - h * 0.98, 1.6);
  heart(b, cx + 34, y - h * 0.9, 1.1, '#FFB3CC', 1);
  heart(b, cx - 44, y - h * 0.86, 1, '#FF8FB3', 2);
  return b.build();
}
function bigScreen(b: SceneBuilder, x: number, y: number, w: number, h: number, t: ThemeId) {
  const [defs, glow] = radial([[0, '#FFF'], [1, 'rgba(255,255,255,0)']], 0.5, 0.5, 0.5);
  b.add({ move: 'flick', svg: defs + ellipse(n(x + w / 2), n(y + h / 2), n(w * 0.95), n(h * 1.05), glow, 'opacity=".28"'), box: [x + w / 2 - w * 0.95, y + h / 2 - h * 1.05, w * 1.9, h * 2.1] });
  const film: Record<ThemeId, () => string> = {
    vice: () => rect(x, y, w, h, 3, '#FFE7C2') + path(`M${x},${y + h} L${x + w * 0.3},${y + h * 0.42} L${x + w * 0.5},${y + h * 0.7} L${x + w * 0.72},${y + h * 0.3} L${x + w},${y + h}Z`, '#FF7A6B') + circle(x + w * 0.5, y + h * 0.3, h * 0.13, '#E24C93'),
    skyline: () => rect(x, y, w, h, 3, '#D8F6FF') + each([[0.04, 0.5], [0.2, 0.7], [0.36, 0.4], [0.52, 0.84], [0.68, 0.55], [0.84, 0.66]], ([a, k]) => rect(x + w * a, y + h * (1 - k), w * 0.13, h * k, 0, '#1B6E8A')) + circle(x + w * 0.3, y + h * 0.22, h * 0.1, '#FF6B7D'),
    firstlight: () => rect(x, y, w, h, 3, '#F6E7CC') + path(`M${x},${y + h} V${y + h * 0.7} Q${x + w * 0.3},${y + h * 0.5} ${x + w * 0.5},${y + h * 0.72} T${x + w},${y + h * 0.6} V${y + h}Z`, '#8E5A2C') + group(coupe('#5A2816'), x + w * 0.3, y + h * 0.9, 0, 0, 0, w * 0.0022),
  };
  b.still(rect(x - 6, y - 6, w + 12, h + 12, 5, '#0B0912') + film[t]() + stroke(`M${x + 20},${y + h + 6} V${y + h + 60} M${x + w - 20},${y + h + 6} V${y + h + 60}`, '#0B0912', 6));
}
/** One big screen outdoors: from the car, or from the sofa on the roof. */
export function movie(t: ThemeId, w: number, sky = 0): Scene {
  const y = 372;
  const b = world(t, w, { night: true, traffic: false, web: sky === 0 });
  extraSky(b, t, sky);
  b.still(rect(0, -sky, w, 400 + sky, 0, '#07061A', 'opacity=".38"'));
  const phone = w < 420;
  if (phone) bigScreen(b, w * 0.12, 20, w * 0.76, w * 0.42, t);
  else bigScreen(b, w * 0.56, 96, w * 0.36, w * 0.2, t);
  const at = phone ? { ar: w * 0.13, ro: w * 0.42, car: w * 0.02, corn: w * 0.6, sofa: w * 0.1, sofaW: w * 0.78 } : { ar: w * 0.13, ro: w * 0.27, car: w * 0.08, corn: w * 0.4, sofa: w * 0.1, sofaW: w * 0.42 };
  if (t !== 'skyline') {
    b.add({ move: 'bob', svg: person('ar', t, at.ar, y + 4, 190, { pose: 'hold', mood: 'heart', shadow: false, legs: false }), box: personBox(at.ar, y + 4, 190) });
    b.still(person('ro', t, at.ro, y + 4, 192, { pose: 'hold', mood: 'play', shadow: false, legs: false }) + group(t === 'vice' ? convertible('#FF4F8B', false) : openCoupe(), n(at.car), y + 12, 0, 0, 0, 1.5) + popcorn(at.corn, y - 52));
    return b.build();
  }
  const [back, front] = sofa('skyline', at.sofa, at.sofaW, y + 4);
  const [ar, ro] = phone ? [w * 0.12, w * 0.42] : [w * 0.14, w * 0.3];
  b.still(back);
  b.add({ move: 'bob', svg: person('ar', t, ar, y + 6, 200, { pose: 'hold', mood: 'heart', shadow: false, legs: false }), box: personBox(ar, y + 6, 200) });
  b.still(person('ro', t, ro, y + 6, 204, { pose: 'hold', mood: 'play', shadow: false, legs: false }) + front + popcorn(phone ? w * 0.5 : w * 0.32, y - 44));
  return b.build();
}

/** One of the two rooms on a movie night apart: 330 wide. */
export function ownRoom(t: ThemeId, who: Who): Scene {
  const m = ROOMS[t];
  const [back, front] = sofa(t, 34, 236);
  const b = new SceneBuilder(330);
  const wall = who === 'ro' ? m.wall : m.wall2;
  b.still(rect(0, -60, 330, 390, 0, wall) + (who === 'ro' ? windowView(t, 92, 26, 140, 100, true) : '') + rect(0, 326, 330, 120, 0, m.floor) + back);
  b.add({ move: 'bob', delay: who === 'ro' ? 0 : 1.2, svg: person(who, t, 66, 352, 225, { pose: 'hold', mood: who === 'ro' ? 'play' : 'heart', shadow: false, legs: false }), box: personBox(66, 352, 225) });
  b.still(front + popcorn(152, 318));
  b.add({ move: 'flick', svg: rect(0, -60, 330, 500, 0, '#7DE6F2', 'opacity=".16"'), box: [0, -60, 330, 500] });
  return b.build();
}
/** Both rooms side by side, the same glow in each. */
export function movieApart(t: ThemeId, w: number): Scene {
  const m = ROOMS[t];
  const [a, c] = [uid('a'), uid('b')];
  const hw = w / 2;
  const dx = (hw - 320) / 2;
  const wide = w > 700;
  const b = new SceneBuilder(w);
  const clips = `<defs><clipPath id="${a}"><path d="M0,0 H${hw + 16} L${hw - 22},400 H0Z"/></clipPath><clipPath id="${c}"><path d="M${hw + 26},0 H${w} V400 H${hw - 12}Z"/></clipPath></defs>`;
  b.still(clips + rect(0, 0, w, 400, 0, '#FFF1DC'));
  const half = (who: Who, clip: string, x0: number) => {
    const ro = who === 'ro';
    const x = dx + (ro && wide ? dx : 0);
    const [back, front] = sofa(t, 40, 240);
    const cut = (s: string) => `<g clip-path="url(#${clip})">${group(s, x0, 0)}</g>`;
    b.still(cut(rect(0, 0, hw + 40, 330, 0, ro ? m.wall : m.wall2) + (ro && wide ? '' : windowView(t, dx + 90, 30, 140, 110, true)) + rect(0, 326, hw + 40, 80, 0, m.floor) + group(back, x, 0)));
    b.add({ move: 'bob', delay: ro ? 0 : 1.2, svg: person(who, t, x0 + x + 74, 352, 225, { pose: 'hold', mood: ro ? 'play' : 'heart', shadow: false, legs: false }), box: personBox(x0 + x + 74, 352, 225) });
    b.still(cut(group(front + popcorn(158, 318), x, 0) + rect(0, 0, hw + 40, 400, 0, '#7DE6F2', 'opacity=".07"')));
  };
  half('ro', a, 0);
  half('ar', c, hw - 10);
  b.add({ move: 'flick', svg: rect(0, 0, w, 400, 0, '#7DE6F2', 'opacity=".07"'), box: [0, 0, w, 400] });
  b.still(circle(hw + 2, 200, 25, '#FF5C8A') + group(path(HEART, '#FFF'), hw + 2, 202, 0, 0, 0, 1.5));
  return b.build();
}

/** A round picture of a face, for avatars and notifications. */
export const faceView = '38 20 128 128';
/** Ro slides under the lasers while something loads (First Light): 200 units high from the top. */
export const laserHall = (w: number): Scene => {
  const b = new SceneBuilder(w);
  const x = w / 2 - 130;
  b.still(rect(0, 0, w, 400, 0, '#1D1610') + rect(0, 186, w, 214, 0, '#120E09') + times(Math.ceil(w / 120), (i) => rect(i * 120 + 30, 0, 6, 186, 0, '#2A2017')));
  [[20, 70], [70, 24], [104, 84]].forEach(([y1, y2], i) => b.add({ move: 'blink', delay: i * 0.6, svg: stroke(`M0,${y1} L${w},${y2}`, '#FF5A4A', 2.4), box: [0, 10, w, 104] }));
  b.add({ move: 'bob', svg: `<g transform="translate(${n(x + 22)} 176) rotate(-78) scale(.58)">${figure('ro', 'firstlight', { mood: 'side', mouth: 'smirk', shadow: false })}</g>`, box: [x, 100, 260, 100] });
  return b.build();
};

// Where the plan scenes are built: drawn on 640 × 400 units like the pictures in design/plans, and
// carried on to both sides and upwards when the screen shows more.
import { circle, ellipse, group, linear, n, path, rect, stroke, uid, type Stops } from '../characters/svg';
import { figure, type Mood, type Mouth, type Who } from '../characters/figure';
import type { ThemeId } from '../theme/vocabulary';
import { SceneBuilder, type Layer, type Scene } from './layers';
import { person } from './rooms';

/** The colours of the plan scenes. */
interface Paint {
  a: string;
  b: string;
  c: string;
  d: string;
  /** Near black. */
  k: string;
  glass: string;
}
export const PAINT: Record<ThemeId, Paint> = {
  vice: { a: '#36C9D9', b: '#FF4F8B', c: '#FFF1DC', d: '#FFD04A', k: '#17102B', glass: '#2B1656' },
  skyline: { a: '#E4304A', b: '#2F6FB0', c: '#F1F6F8', d: '#FFD98A', k: '#071A23', glass: '#0F3A50' },
  firstlight: { a: '#D9CDBB', b: '#8E3A22', c: '#F6EFE2', d: '#E7A85A', k: '#14100C', glass: '#3A2A1C' },
};

export interface StageOptions {
  /** The whole width drawn. */
  w?: number;
  /** Which part of the 640 is at the left edge; the middle when missing. */
  left?: number;
  /** Units of plain sky or wall above the picture, for tall headers. */
  up?: number;
}

export class Stage {
  readonly w: number;
  readonly up: number;
  /** From where to where the picture runs, in units of the 640. */
  readonly x0: number;
  readonly x1: number;
  readonly v: Paint;
  readonly b: SceneBuilder;
  constructor(readonly t: ThemeId, o: StageOptions, start?: (w: number) => SceneBuilder) {
    this.w = o.w ?? 640;
    this.up = o.up ?? 0;
    this.x0 = o.left ?? Math.round((640 - this.w) / 2);
    this.x1 = this.x0 + this.w;
    this.v = PAINT[t];
    this.b = start?.(this.w) ?? new SceneBuilder(this.w);
  }
  private at(svg: string): string {
    return this.x0 === 0 || !svg ? svg : group(svg, -this.x0, 0);
  }
  still(svg: string): this {
    this.b.still(this.at(svg));
    return this;
  }
  add(l: Layer): this {
    this.b.add({ ...l, svg: this.at(l.svg), ...(l.box ? { box: [l.box[0] - this.x0, l.box[1], l.box[2], l.box[3]] as const } : {}) });
    return this;
  }
  /** A band over the whole width. */
  band(y: number, h: number, fill: string, extra = ''): string {
    return rect(this.x0, y, this.w, h, 0, fill, extra);
  }
  /** The plain part above the picture. */
  above(fill: string): this {
    return this.up ? this.still(rect(this.x0, -this.up, this.w, this.up + 1, 0, fill)) : this;
  }
  /** Things in a row: as many as the picture has, and more on both sides when the screen is wider. */
  row(start: number, step: number, count: number, reach = step): number[] {
    const xs = Array.from({ length: count }, (_, i) => start + i * step);
    if (this.x0 < 0) for (let x = start - step; x + reach > this.x0; x -= step) xs.unshift(x);
    if (this.x1 > 640) for (let x = start + count * step; x - reach < this.x1; x += step) xs.push(x);
    return xs;
  }
  build(): Scene {
    return this.b.build();
  }
}

const SKY: Record<ThemeId, Record<'day' | 'night', Stops>> = {
  vice: { day: [[0, '#3A1C7A'], [0.45, '#C2478F'], [0.8, '#FF9A5E'], [1, '#FFD28A']], night: [[0, '#0B0A24'], [0.6, '#2B1656'], [1, '#7A2C86']] },
  skyline: { day: [[0, '#1E6C92'], [0.5, '#5FB0CC'], [1, '#D5EEF3']], night: [[0, '#050E17'], [0.6, '#0B3A52'], [1, '#127A93']] },
  firstlight: { day: [[0, '#5B3A22'], [0.45, '#C98A4E'], [0.8, '#F0C27E'], [1, '#FFE9C4']], night: [[0, '#0B0907'], [0.6, '#2A1E15'], [1, '#8E5A2C']] },
};
export function openSky(s: Stage, when: 'day' | 'night'): void {
  const stops = SKY[s.t][when];
  const [defs, sky] = linear(stops);
  s.above(stops[0][1]).still(defs + s.band(0, 400, sky));
}

export const cloud = (x: number, y: number, s: number, o = 0.9): string =>
  `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}">${ellipse(0, 0, 46, 15, '#FFF')}${circle(-16, -10, 17, '#FFF')}${circle(10, -15, 22, '#FFF')}${circle(32, -5, 13, '#FFF')}</g>`;

interface Pane {
  x: number;
  y: number;
  w: number;
  h: number;
  /** How tall they stand behind the glass. */
  tall: number;
  mood: Mood;
  mouth?: Mouth;
  r?: number;
  glass: string;
  rim: string;
}
/** Someone looking out of a window. */
export function atWindow(who: Who, t: ThemeId, { x, y, w, h, tall, mood, mouth, r = 14, glass, rim }: Pane): string {
  const id = uid('w');
  const s = tall / 320;
  return `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath></defs>${rect(x, y, w, h, r, glass)}` +
    `<g clip-path="url(#${id})">${person(who, t, x + w / 2 - 102 * s, y + h * 0.56 + 209 * s, tall, { mood, mouth, shadow: false, legs: false })}</g>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${rim}" stroke-width="6"/>${stroke(`M${x + 12},${n(y + h * 0.4)} L${n(x + w * 0.36)},${y + 10}`, '#FFF', 5, 'opacity=".35"')}`;
}

/** Someone who jumps or breathes, as a layer of its own. */
export const live = (who: Who, t: ThemeId, x: number, y: number, h: number, move: 'bob' | 'hop' | undefined, o: Parameters<typeof figure>[2], more = '', delay?: number): Layer => {
  const s = h / 320;
  return { ...(move ? { move } : {}), ...(delay ? { delay } : {}), svg: person(who, t, x, y, h, o) + more, box: [x - 60 * s, y - 330 * s, 330 * s, 352 * s] };
};
export const wheel = (x: number, y: number, r: number): string => circle(x, y, r, '#17131C');
export const flame = (x: number, y: number, h: number, w: number, fill: string): string => path(`M${x},${y} q${w},${n(h * 0.55)} 0,${h} q${-w},${n(-h * 0.45)} 0,${-h}z`, fill);

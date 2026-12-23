// A scene is a stack of flat pictures. Only whole layers move, with CSS transform and opacity
// (scene.module.css), so the phone never redraws a drawing while it plays.
// Units: 400 high, the ground at 360, any width.
export const SCENE_H = 400;
/** The street repeats every 900 units. */
export const LOOP = 900;
export const WALK_VIEW = '-50 0 300 320';

export type Move =
  | 'far' | 'mid' | 'near' // the street sliding past at three speeds
  | 'ltr' | 'rtl' // something crossing the whole scene
  | 'walk' // the four-frame walk strip
  | 'bob' | 'sway' | 'hang' // breathing, dancing, swinging from above
  | 'jog' | 'hop' | 'rock' | 'spin' // a moving car, jumping, a boat, a wheel
  | 'blink' | 'flick' // lights
  | 'rise' // hearts, z z z
  | 'drop' // the spider coming down
  | 'scan' | 'peek';

export type Box = readonly [x: number, y: number, w: number, h: number];

export interface Layer {
  svg: string;
  move?: Move;
  /** The part of the scene this layer covers (the whole scene when missing). */
  box?: Box;
  /** Seconds, when it differs from the usual for this move. */
  seconds?: number;
  /** Seconds it has already been going. */
  delay?: number;
  opacity?: number;
  /** The walk: four pictures side by side, each drawn in a -50 0 300 320 box. */
  frames?: readonly string[];
  /** A little secret you can tap. */
  secret?: string;
  /** A secret on the moving street: how far it is moved over when nothing moves, so it is on the screen. */
  rest?: number;
  /** A one-off on the moving street (the egg tower): it comes by once in this many stretches, so a wide scene has one. */
  laps?: number;
}

export interface Scene {
  w: number;
  layers: Layer[];
}

/** Even a small phone shows this much of the street. */
const REST_X = 500;
/** The widest one-off, with some room. */
const ONCE_W = 180;

export class SceneBuilder {
  readonly layers: Layer[] = [];
  constructor(readonly w: number) {}

  /** Something that never moves; joins the still layer under it. */
  still(svg: string): this {
    const last = this.layers.at(-1);
    if (last && !last.move && !last.box && !last.secret) last.svg += svg;
    else this.layers.push({ svg });
    return this;
  }
  loop(move: 'far' | 'mid' | 'near', svg: string): this {
    return this.street({ svg, move });
  }
  /** Something on the street there is only one of. `secret`: it can be tapped, at x. */
  once(move: 'far' | 'mid', svg: string, secret?: string, x = 0): this {
    const laps = Math.ceil((this.w + ONCE_W) / LOOP);
    const unseen = x > REST_X && x + ONCE_W / 2 > this.w;
    return this.street({ svg, move, ...(laps > 1 ? { laps } : {}), ...(secret ? { secret, ...(unseen ? { rest: REST_X - x } : {}) } : {}) });
  }
  /** Joins the layer under it when both slide the same way. */
  private street(l: Layer): this {
    const last = this.layers.at(-1);
    if (last && last.move === l.move && last.laps === l.laps && !last.secret && !l.secret) last.svg += l.svg;
    else this.layers.push(l);
    return this;
  }
  add(layer: Layer): this {
    this.layers.push(layer);
    return this;
  }
  build(): Scene {
    return { w: this.w, layers: this.layers };
  }
}

const LOOPS: readonly (Move | undefined)[] = ['far', 'mid', 'near'];
export const isLoop = (l: Layer): boolean => LOOPS.includes(l.move);

/** How many copies of a street layer cover a scene this wide while it slides by all its stretches. */
export const loopCopies = (w: number, laps = 1): number => Math.ceil(w / (LOOP * laps)) + 1;
export const repeat = (svg: string, copies: number, laps = 1): string =>
  Array.from({ length: copies }, (_, i) => (i === 0 ? svg : `<g transform="translate(${i * laps * LOOP} 0)">${svg}</g>`)).join('');
/** A street layer as it is drawn, and how wide that is. */
export const street = (l: Layer, w: number): string => repeat(l.svg, loopCopies(w, l.laps), l.laps);
export const streetWidth = (l: Layer, w: number): number => (l.laps ?? 1) * LOOP + Math.ceil(w / LOOP) * LOOP;

/** The scene as one still SVG picture: used for widgets, notifications and to check the drawings. */
export function flatten(scene: Scene, height = SCENE_H, viewY = 0): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${viewY} ${scene.w} ${height}">${flat(scene)}</svg>`;
}
/** The same without the outer tag, to set a scene inside another (a window, a photo). */
export function flat(scene: Scene): string {
  return scene.layers
    .map((l) => {
      const svg = isLoop(l) ? street(l, scene.w) : l.frames && l.box ? `<svg x="${l.box[0]}" y="${l.box[1]}" width="${l.box[2]}" height="${l.box[3]}" viewBox="${WALK_VIEW}">${l.frames[0]}</svg>` : l.svg;
      return l.opacity === undefined ? svg : `<g opacity="${l.opacity}">${svg}</g>`;
    })
    .join('');
}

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
}

export interface Scene {
  w: number;
  layers: Layer[];
}

/** Even a small phone shows this much of the street. */
const REST_X = 500;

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
  loop(move: 'far' | 'mid' | 'near', svg: string, secret?: string, x = 0): this {
    this.layers.push({ svg, move, ...(secret ? { secret, ...(x > REST_X ? { rest: REST_X - x } : {}) } : {}) });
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

/** How many copies of a street layer cover a scene this wide while it slides by one stretch. */
export const loopCopies = (w: number): number => Math.ceil(w / LOOP) + 1;
export const repeat = (svg: string, copies: number): string =>
  Array.from({ length: copies }, (_, i) => (i === 0 ? svg : `<g transform="translate(${i * LOOP} 0)">${svg}</g>`)).join('');

/** The scene as one still SVG picture: used for widgets, notifications and to check the drawings. */
export function flatten(scene: Scene, height = SCENE_H, viewY = 0): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${viewY} ${scene.w} ${height}">${flat(scene)}</svg>`;
}
/** The same without the outer tag, to set a scene inside another (a window, a photo). */
export function flat(scene: Scene): string {
  return scene.layers
    .map((l) => {
      const svg = isLoop(l) ? repeat(l.svg, loopCopies(scene.w)) : l.frames && l.box ? `<svg x="${l.box[0]}" y="${l.box[1]}" width="${l.box[2]}" height="${l.box[3]}" viewBox="${WALK_VIEW}">${l.frames[0]}</svg>` : l.svg;
      return l.opacity === undefined ? svg : `<g opacity="${l.opacity}">${svg}</g>`;
    })
    .join('');
}

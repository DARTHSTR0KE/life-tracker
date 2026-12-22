// The pictures for the Android widgets. A widget can only flip through ready-made pictures, so
// each scene is drawn at eight moments of one short loop: frame 0 is the whole picture, frames
// 1 to 7 hold only the parts that differ (scripts/widget-art.mjs, `npm run widgets:art`).
import type { ThemeId } from '../theme/vocabulary';
import { circle, group, path, rect, uid } from '../characters/svg';
import { isLoop, LOOP, loopCopies, repeat, SCENE_H, SceneBuilder, WALK_VIEW, type Layer, type Scene } from './layers';
import { PLAN_SCENES, planScene } from './plans';
import { HEART } from './props';
import * as rooms from './rooms';

export const FRAMES = 8;
/** The plan scenes have three: there are many of them, and each is on show for a day or two. */
export const PLAN_FRAMES = 3;
/** Pictures each street scene comes in: another stretch of the street at each refresh. */
export const STRETCHES = 3;

export interface ArtPicture {
  /** Drawable name: wscene_<theme>_<scene>_<form>, then _0 to _7. */
  name: string;
  scene: Scene;
  /** The part of the scene shown, in units. */
  view: readonly [x: number, y: number, w: number, h: number];
  /** Pixels. */
  size: readonly [w: number, h: number];
  /** Seconds the street has been sliding by, for another stretch of it. */
  at: number;
  /** Keep what crosses the scene (a car, a helicopter), parked at a part of the width. */
  passing: boolean;
  frames: number;
}

const WIDE = [656, 336] as const;
const BIG = [656, 320] as const;
const SMALL = [336, 336] as const;
/** The wide widget shows 780 units, the tall one's scene 717 × 350, the small one a square. */
const wide = (y = 0) => [0, y, 780, SCENE_H] as const;
const big = (t: ThemeId) => [0, t === 'skyline' ? 24 : 44, 717, 350] as const;

/** Something rare on the third stretch. */
const RARE: Record<ThemeId, string> = { vice: 'alligator_hat', skyline: 'ledge_pizza', firstlight: 'briefcase' };

export function widgetPictures(t: ThemeId): ArtPicture[] {
  const out: ArtPicture[] = [];
  const add = (name: string, scene: Scene, view: ArtPicture['view'], size: ArtPicture['size'], at = 0, passing = false, frames = FRAMES) => out.push({ name: `wscene_${t}_${name}`, scene, view, size, at, passing, frames });
  // Skyline looks the same day and night.
  for (const night of t === 'skyline' ? [false] : [false, true]) {
    const s = night ? 'night' : 'day';
    for (let i = 0; i < STRETCHES; i++) {
      const o = { night, out: new Set(i === 2 ? [RARE[t]] : []), spot: 0 };
      // The rare one stands on the pavement at its own spot, so that stretch brings it into view.
      const at = [0, 15, i === 2 ? RARE_AT[t] : 0][i];
      add(`${s}${i}_wide`, rooms.home(t, 780, { cx: 0.74, h: 230, ...o }), wide(), WIDE, at, i === 0);
      add(`${s}${i}_big`, rooms.home(t, 717, { cx: 0.56, h: 215, ...o }), big(t), BIG, at, i === 0);
    }
    add(`${s}0_small`, rooms.home(t, 400, { cx: 0.62, h: 235, night, calm: true }), [0, 0, 400, 400], SMALL, 6);
  }
  add('work_wide', rooms.working(t, { w: 780, left: -200 }), wide(), WIDE);
  add('read_wide', rooms.reading(t, { w: 780, left: -200 }), wide(), WIDE);
  add('game_wide', rooms.gaming(t, { w: 780, left: -200 }), wide(), WIDE);
  add('sleep_wide', rooms.asleep(t, { w: 780, left: -160 }), wide(), WIDE);

  add('booked_wide', rooms.date(t, 780, { cx: 545, h: 260, ready: true }), wide(), WIDE);
  add('visit_wide', rooms.visit(t, 780, { cx: 0.52, h: 235 }), wide(), WIDE, 15);
  add('date_wide', rooms.date(t, 780, { cx: 500, h: 270 }), wide(), WIDE);
  add('movie_wide', rooms.movie(t, 780), wide(), WIDE);
  add('apart_wide', rooms.movieApart(t, 780), wide(), WIDE);

  add('booked_small', rooms.date(t, 400, { cx: 215, h: 260, ready: true }), [0, 0, 400, 400], SMALL);
  add('visit_small', rooms.visit(t, 400, { cx: 0.36, h: 225 }), [0, 0, 400, 400], SMALL, 15);
  add('date_small', rooms.date(t, 400, { cx: 200, h: 260 }), [0, 0, 400, 400], SMALL);
  add('movie_small', rooms.movie(t, 400), [0, 0, 400, 400], SMALL);
  add('apart_small', apartSquare(t), [0, 0, 400, 400], SMALL);

  // The wide ones stand to the right of the words, the small ones below them.
  for (const kind of PLAN_SCENES)
    for (const ar of [false, true]) {
      const name = `plan_${kind.replace('-', '_')}${ar ? '_pair' : ''}`;
      add(`${name}_wide`, planScene(kind, t, ar, { w: 780, left: -190 }), wide(), WIDE, 0, false, PLAN_FRAMES);
      add(`${name}_small`, planScene(kind, t, ar, { w: 480, up: 80 }), [0, -80, 480, 480], SMALL, 0, false, PLAN_FRAMES);
    }
  return out;
}
/** A movie night apart in a square: half of his room, half of hers, and the heart between them. */
function apartSquare(t: ThemeId): Scene {
  const b = new SceneBuilder(400);
  (['ro', 'ar'] as const).forEach((who, i) => {
    const [id, dx] = [uid('q'), i * 200 - 34];
    const clip = `<defs><clipPath id="${id}"><rect x="${i * 200}" y="0" width="200" height="400"/></clipPath></defs>`;
    for (const l of rooms.ownRoom(t, who).layers) {
      const { svg, box, ...rest } = l;
      b.add({ ...rest, svg: `${clip}<g clip-path="url(#${id})">${group(svg, dx, 0)}</g>`, ...(box ? { box: [box[0] + dx, box[1], box[2], box[3]] as const } : {}) });
    }
  });
  b.still(rect(196, 0, 8, 400, 0, '#FFF1DC') + circle(200, 130, 25, '#FF5C8A') + group(path(HEART, '#FFF'), 200, 132, 0, 0, 0, 1.5));
  return b.build();
}
const RARE_AT: Record<ThemeId, number> = { vice: 24, skyline: 14, firstlight: 12 };

const mix = (stops: readonly (readonly [number, number])[], p: number): number => {
  const i = stops.findIndex(([at]) => p <= at);
  if (i <= 0) return stops[0][1];
  const [[a, x], [b, y]] = [stops[i - 1], stops[i]];
  return x + ((y - x) * (p - a)) / (b - a);
};
const part = (x: number) => x - Math.floor(x);
/** Seconds each move takes in the app, to turn a layer's delay into a part of the loop. */
const USUAL: Partial<Record<NonNullable<Layer['move']>, number>> = { bob: 2.4, sway: 3, hang: 3.6, blink: 2.2, flick: 2.6, rise: 3, jog: 0.5, hop: 0.8, rock: 4, spin: 1.2 };

/** One layer at moment p (0 to 1) of the loop, or nothing when it isn't in the picture. */
function layerAt(l: Layer, w: number, k: number, a: ArtPicture): string {
  const p = part(k / a.frames + (l.delay ?? 0) / (l.seconds ?? USUAL[l.move!] ?? 1));
  const fade = (o: number, svg: string) => `<g opacity="${o.toFixed(3)}">${svg}</g>`;
  const by = (x: number, y: number, svg: string) => `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})">${svg}</g>`;
  if (isLoop(l)) {
    if (a.frames === PLAN_FRAMES) return repeat(l.svg, loopCopies(w));
    // The street stands still in the widget; only the road dashes move, by one dash in a loop.
    const speed = l.move === 'far' ? 140 : 46;
    const dash = a.name.includes('skyline') ? 112 : 100;
    const x = l.move === 'near' ? (dash * k) / a.frames : part(a.at / speed) * LOOP;
    return by(-x, 0, repeat(l.svg, loopCopies(w)));
  }
  if (l.frames && l.box) return `<svg x="${l.box[0]}" y="${l.box[1]}" width="${l.box[2]}" height="${l.box[3]}" viewBox="${WALK_VIEW}">${l.frames[k % l.frames.length]}</svg>`;
  const [bx, by0, bw, bh] = l.box ?? [0, 0, w, SCENE_H];
  switch (l.move) {
    case 'bob':
      return by(0, -2.5 * (1 - Math.cos(2 * Math.PI * p)), l.svg);
    case 'jog':
      return by(0, -1.5 * (1 - Math.cos(2 * Math.PI * p)), l.svg);
    case 'hop':
      return by(0, -4.5 * (1 - Math.cos(2 * Math.PI * p)), l.svg);
    case 'rock':
      return `<g transform="rotate(${(-1.6 * Math.cos(2 * Math.PI * p)).toFixed(2)} ${bx + bw / 2} ${by0 + bh})">${l.svg}</g>`;
    case 'spin':
      return `<g transform="rotate(${(360 * p).toFixed(0)} ${bx + bw / 2} ${by0 + bh / 2})">${l.svg}</g>`;
    case 'sway':
    case 'hang':
      return `<g transform="rotate(${(-5 * Math.cos(2 * Math.PI * p)).toFixed(2)} ${bx + bw / 2} ${l.move === 'sway' ? by0 + bh : by0})">${l.svg}</g>`;
    case 'blink':
      return fade(mix([[0, 1], [0.6, 1], [0.7, 0.35], [0.9, 0.35], [1, 1]], p), l.svg);
    case 'flick':
      return fade(mix([[0, 0.5], [0.3, 0.85], [0.45, 0.6], [0.7, 0.95], [1, 0.5]], p), l.svg);
    case 'rise':
      return by(0, 26 - 66 * p, fade(mix([[0, 0], [0.3, 1], [1, 0]], p), l.svg));
    case 'ltr':
    case 'rtl':
      // The first stretch has a passer-by, standing where it looks best beside him.
      return a.passing ? by(w * (l.move === 'ltr' ? 0.3 : 0.86), 0, l.svg) : '';
    case 'scan':
    case 'drop':
      return '';
    default:
      return l.svg;
  }
}

/** The whole picture at frame k, as SVG. */
export function widgetFrame(a: ArtPicture, k: number): string {
  const [w, h] = a.size;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${a.view.join(' ')}" preserveAspectRatio="xMidYMax slice">${a.scene.layers
    .map((l) => {
      const svg = layerAt(l, a.scene.w, k, a);
      return l.opacity === undefined || !svg ? svg : `<g opacity="${l.opacity}">${svg}</g>`;
    })
    .join('')}</svg>`;
}

/** A short hash of a drawing, the same whatever order the drawings were made in (ids renumbered). */
export function artHash(svg: string): string {
  const seen = new Map<string, number>();
  const plain = svg.replace(/(id="|url\(#|href="#)([a-z]+\d+)/g, (_, a: string, id: string) => `${a}${seen.get(id) ?? (seen.set(id, seen.size), seen.size - 1)}`);
  let h = 0x811c9dc5;
  for (let i = 0; i < plain.length; i++) h = Math.imul(h ^ plain.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(36);
}

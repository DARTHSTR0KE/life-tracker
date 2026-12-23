import { expect, it } from 'vitest';
import { flatten, LOOP, loopCopies, street, type Layer } from './layers';
import { circle, group } from '../characters/svg';
import { flamingo, gator, radioTower } from './props';
import { firstlightWorld, skylineWorld, viceWorld } from './worlds';

const WIDE = 2140; // the laptop's Today at 1920 px
/** Where each copy of a drawing stands on the street, while it slides by one whole round. */
const places = (l: Layer, x: number): number[] => Array.from({ length: loopCopies(WIDE, l.laps) }, (_, i) => x + i * (l.laps ?? 1) * LOOP);
const seen = (l: Layer, x: number, width: number, slid: number): number => places(l, x).filter((p) => p - slid + width > 0 && p - slid < WIDE).length;

const birds = group(flamingo(), 430, 332);
/** The tip of the painted egg (the rest has an id that is new every time). */
const egg = circle(280, 80, 3, '#FF4F6B');

it('the egg tower, the flamingos and the alligator are there once, at every moment', () => {
  for (const out of [new Set<string>(), new Set(['painted_egg', 'alligator_hat'])]) {
    const layers = viceWorld(WIDE, { out }).build().layers;
    for (const [svg, x, width] of [[radioTower(280, 262), 250, 60], [egg, 260, 40], [birds, 415, 75], [gator(0), 740, 160]] as const) {
      const on = layers.filter((l) => l.svg.includes(svg));
      expect(on).toHaveLength(1);
      const l = on[0];
      expect(l.laps).toBeGreaterThan(1);
      for (let slid = 0; slid < l.laps! * LOOP; slid += 50) expect(seen(l, x, width, slid)).toBeLessThanOrEqual(1);
      expect(street(l, WIDE).split(svg).length - 1).toBe(places(l, x).length);
    }
    const flat = flatten({ w: WIDE, layers });
    for (const svg of [radioTower(280, 262), birds]) expect(flat.split(svg).length - 1).toBeGreaterThan(0);
  }
});

it('a found thing in the other worlds is there once too', () => {
  for (const [scene, code] of [[skylineWorld(WIDE, { out: new Set(['ledge_pizza']) }), 'ledge_pizza'], [firstlightWorld(WIDE, { out: new Set(['briefcase']) }), 'briefcase']] as const)
    expect(scene.build().layers.find((l) => l.secret === code)).toMatchObject({ laps: 3 });
});

it('on the phone the street is as it was: one stretch, nothing extra to slide', () => {
  const layers = viceWorld(400).build().layers;
  expect(layers.filter((l) => l.move === 'mid')).toHaveLength(1);
  expect(layers.filter((l) => l.move === 'far')).toHaveLength(1);
  expect(layers.some((l) => l.laps)).toBe(false);
  // What is further along than the picture is wide stands in it when nothing moves.
  const hat = (w: number) => viceWorld(w, { out: new Set(['alligator_hat']) }).build().layers.find((l) => l.secret === 'alligator_hat')!.rest;
  expect(hat(624)).toBe(-315);
  expect(hat(WIDE)).toBeUndefined();
});

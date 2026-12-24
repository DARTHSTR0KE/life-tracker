import { describe, expect, it } from 'vitest';
import { THEMES } from '../theme/vocabulary';
import { flatten, SCENE_H } from './layers';
import { PLAN_SCENES, planScene } from './plans';

describe('plan scenes', () => {
  it('are all 14, in every world, alone and with Ar', () => {
    expect(PLAN_SCENES).toHaveLength(14);
    for (const t of THEMES)
      for (const k of PLAN_SCENES) {
        const [alone, pair] = [false, true].map((ar) => flatten(planScene(k, t, ar)));
        expect(alone, `${t} ${k}`).toContain('viewBox="0 0 640 400"');
        expect(alone, `${t} ${k}`).not.toContain('NaN');
        expect(pair).not.toContain('undefined');
        expect(pair.length, `${t} ${k}: Ar is missing`).toBeGreaterThan(alone.length);
      }
  });

  it('fill any width, and the space above for a tall header', () => {
    for (const k of PLAN_SCENES)
      for (const [w, up] of [[390, 0], [560, 80], [1500, 60]]) {
        const s = planScene(k, 'vice', true, { w, up });
        expect(s.w).toBe(w);
        const svg = flatten(s, SCENE_H + up, -up);
        expect(svg).toContain(`viewBox="0 ${-up} ${w} ${SCENE_H + up}"`);
        if (up) expect(s.layers[0].svg + s.layers.map((l) => l.svg).join(''), k).toContain(`y="${-up}" width="${w}"`);
      }
  });

  it('move only whole layers, so nothing moves when animations are off', () => {
    for (const k of PLAN_SCENES) {
      const layers = planScene(k, 'skyline', true).layers;
      expect(layers.some((l) => l.move), k).toBe(true);
      expect(layers.map((l) => l.svg).join('')).not.toMatch(/<animate|class="/);
    }
  });
});

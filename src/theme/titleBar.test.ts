import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { WORLD } from '../scenes/pictures';
import { titleBarOf } from './titleBar';
import { THEMES } from './vocabulary';

const LIGHTS = ['day', 'night'] as const;
const lum = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

it('the six rooms are the colours that were agreed', () => {
  expect(LIGHTS.flatMap((l) => THEMES.map((t) => titleBarOf(t, l, { name: 'work' }).bg))).toEqual(['#fdf0e5', '#f1f5f8', '#f7f3e9', '#251840', '#13223d', '#16252c']);
});
it('the words can be read on every picture, also blurred and under a card', () => {
  for (const t of THEMES)
    for (const l of LIGHTS)
      for (const f of readdirSync(`art/laptop/${WORLD[t]}/${l}`).filter((x) => x.endsWith('.webp')))
        for (const how of [{}, { blur: true }, { card: true }]) {
          const b = titleBarOf(t, l, { name: f.slice(0, -5), ...how });
          expect(b.bg).toMatch(/^#[0-9a-f]{6}$/);
          expect(contrast(b.bg, b.ink), `${t} ${l} ${f}`).toBeGreaterThan(7);
        }
});

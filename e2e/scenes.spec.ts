import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// The scenes the app draws must stay the ones in design/final/scenes. Couples stand a few pixels
// apart from the pictures (they are cut into moving layers), so they get a little more room.
for (const theme of ['vice', 'skyline', 'firstlight'] as const) {
  test(`${theme} scenes match the design`, async ({ page }) => {
    await page.goto('/panel.html');
    const drawn = await page.evaluate(async (t) => {
      const at = (p: string) => import(/* @vite-ignore */ `/src/scenes/${p}.ts`);
      const [r, w, l] = await Promise.all([at('rooms'), at('worlds'), at('layers')]);
      const out = new Set(['painted_egg', 'jet_ski_dog', 'thread_spider', 'ledge_pizza', 'briefcase']);
      const night = new Set([...out, 'two_am_visitor']);
      const all: Record<string, unknown> = {
        world: w.world(t, 900, { out }).build(), home: r.home(t, 640, { out }), 'home-visit': r.visit(t, 640), work: r.working(t), read: r.reading(t),
        game: r.gaming(t), sleep: r.asleep(t), date: r.date(t, 640), movie: r.movie(t, 640), 'movie-apart': r.movieApart(t, 640),
      };
      if (t !== 'skyline') all['world-night'] = w.world(t, 900, { out: night, night: true }).build();
      return Object.fromEntries(Object.entries(all).map(([k, s]) => [k, l.flatten(s) as string]));
    }, theme);
    for (const [name, svg] of Object.entries(drawn)) {
      const ref = readFileSync(`design/final/scenes/${theme}-${name}.svg`, 'utf8').replace(/<style>[\s\S]*?<\/style>/g, '');
      const off = await page.evaluate(async ([a, b]) => {
        const W = +/viewBox="0 0 (\d+)/.exec(b)![1];
        const H = 400;
        const pixels = async (s: string) => {
          const img = new Image();
          const sized = s.replace(/<svg /, `<svg width="${W}" height="${H}" `).replace(/(width="\d+" height="\d+" [^>]*?)width="\d+" height="\d+"/, '$1');
          img.src = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }));
          await img.decode();
          const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
          const x = c.getContext('2d')!;
          x.drawImage(img, 0, 0, W, H);
          return x.getImageData(0, 0, W, H).data;
        };
        const [pa, pb] = [await pixels(a), await pixels(b)];
        let n = 0;
        for (let i = 0; i < pa.length; i += 4) if (Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2]) > 40) n++;
        return n / (W * H);
      }, [svg, ref] as const);
      expect(off, `${theme}-${name}: part of the picture that differs`).toBeLessThan(['date', 'movie', 'home-visit'].includes(name) ? 0.035 : 0.008);
    }
  });
}

// The colour at the top edge of every wide picture, as the app shows it there (grain, sky and light on
// it), so that the title bar of the Windows app melts into the page (docs/DESIGN.md). Rooms have one
// colour, ROOM in src/theme/titleBar.ts; this writes the pictures that look different up there: as it
// is, `~` blurred behind a list, `^` under a card page (no wash of sky behind a title).
//   node scripts/title-bar.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PG = { vice: ['#fdf6ea', '#1c1836'], skyline: ['#f1f5f6', '#111c2f'], 'first-light': ['#f3f5ef', '#141a22'] };
const ROOM = { vice: ['#fdf0e5', '#251840'], skyline: ['#f1f5f8', '#13223d'], 'first-light': ['#f7f3e9', '#16252c'] };
const PALMS = ['date', 'coffee', 'walk', 'rest', 'steps'];
const url = (f, type) => `data:image/${type};base64,${readFileSync(f).toString('base64')}`;
const far = (a, b) => Math.max(...[1, 3, 5].map((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))));

const browser = await chromium.launch();
const jobs = Object.keys(PG).flatMap((world) => ['day', 'night'].map((light) => ({ world, light })));
const grain = url('art/grain.png', 'png');
const out = {};
let worst = 0;
await Promise.all(
  jobs.map(async ({ world, light }) => {
    const page = await browser.newPage();
    const night = light === 'night';
    const pg = PG[world][+night];
    const room = ROOM[world][+night];
    const found = {};
    for (const f of readdirSync(`art/laptop/${world}/${light}`).filter((x) => x.endsWith('.webp')).sort()) {
      const name = f.slice(0, -5);
      const [plain, blurred, card] = await page.evaluate(
        async ({ pic, grain, pg, night, wash }) => {
          const load = async (src) => {
            const i = new Image();
            i.src = src;
            await i.decode();
            return i;
          };
          const [img, dust] = await Promise.all([load(pic), load(grain)]);
          const top = (blur, washed = wash) => {
            const c = new OffscreenCanvas(1440, 40);
            const x = c.getContext('2d', { willReadFrequently: true });
            if (blur) x.filter = 'blur(7px)';
            x.drawImage(img, 0, 0, 1440, 900);
            x.filter = 'none';
            x.fillStyle = x.createPattern(dust, 'repeat');
            x.fillRect(0, 0, 1440, 40);
            const over = (colour, alpha) => {
              x.globalAlpha = alpha;
              x.fillStyle = colour;
              x.fillRect(0, 0, 1440, 40);
              x.globalAlpha = 1;
            };
            if (blur) over(pg, 0.42);
            else {
              if (washed) over('#ffdcc8', 0.96);
              if (night) over(pg, 0.69);
              else over('#ffffff', 0.4);
            }
            // The middle one of each channel: a palm leaf or a lamp doesn't change the colour of the sky.
            const at = blur ? 12 : 0;
            const d = x.getImageData(0, at, 1440, 3).data;
            const mid = [0, 1, 2].map((k) => {
              const v = [];
              for (let i = k; i < d.length; i += 4) v.push(d[i]);
              return v.sort((a, b) => a - b)[v.length >> 1];
            });
            return '#' + mid.map((v) => v.toString(16).padStart(2, '0')).join('');
          };
          return [top(false), top(true), top(false, false)];
        },
        { pic: url(`art/laptop/${world}/${light}/${f}`, 'webp'), grain, pg, night, wash: world === 'vice' && !night && PALMS.includes(name) },
      );
      if (name === 'work') worst = Math.max(worst, far(plain, room));
      if (far(plain, room) > 6) found[name] = plain;
      if (card !== plain) found[`${name}^`] = card;
      if (far(blurred, room) > 6) found[`${name}~`] = blurred;
    }
    (out[world === 'first-light' ? 'firstlight' : world] ??= {})[light] = found;
    await page.close();
  }),
);
await browser.close();
const sorted = Object.fromEntries(['vice', 'skyline', 'firstlight'].map((w) => [w, { day: out[w].day, night: out[w].night }]));
writeFileSync('src/theme/titleBar.json', JSON.stringify(sorted, null, 1) + '\n');
console.log(`the rooms are at most ${worst} away from the table`);

// The colour at the top edge of every wide picture, as the app shows it there (grain, sky and light on
// it), so that the title bar of the Windows app melts into the page (docs/DESIGN.md). Rooms have one
// colour, ROOM in src/theme/titleBar.ts; this writes the pictures that look different up there: as it
// is, `~` blurred behind a list, `^` under a card page (no wash of sky behind a title). It is measured
// in three windows, because a wide one shows less of the picture (src/scenes/place.ts); one colour does
// for all of them, and it says so if that is ever no longer true.
//   node scripts/title-bar.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { placeOf } from '../src/scenes/place.ts';

const PG = { vice: ['#fdf6ea', '#1c1836'], skyline: ['#f1f5f6', '#111c2f'], 'first-light': ['#f3f5ef', '#141a22'] };
const ROOM = { vice: ['#fdf0e5', '#251840'], skyline: ['#f1f5f8', '#13223d'], 'first-light': ['#f7f3e9', '#16252c'] };
/** The window it was drawn for, and two full screens. */
const WINDOWS = [[1440, 900], [1920, 1048], [1536, 816]];
/** The room the cards of a list page take (CARDS in src/components/Page.tsx). */
const CARDS = 372;
/** More steps of a channel than this away from what is there, and one can see it. */
const SEEN = 8;
const PALMS = ['date', 'coffee', 'walk', 'rest', 'steps'];
const url = (f, type) => `data:image/${type};base64,${readFileSync(f).toString('base64')}`;
const far = (a, b) => Math.max(...[1, 3, 5].map((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))));

const middle = (all) => '#' + [1, 3, 5].map((i) => all.map((c) => parseInt(c.slice(i, i + 2), 16))).map((v) => Math.round((Math.min(...v) + Math.max(...v)) / 2).toString(16).padStart(2, '0')).join('');

const browser = await chromium.launch();
const jobs = Object.keys(PG).flatMap((world) => ['day', 'night'].map((light) => ({ world, light })));
const grain = url('art/grain.png', 'png');
const out = {};
let worst = 0;
let left = 0;
await Promise.all(
  jobs.map(async ({ world, light }) => {
    const page = await browser.newPage();
    const night = light === 'night';
    const pg = PG[world][+night];
    const room = ROOM[world][+night];
    const found = {};
    for (const f of readdirSync(`art/laptop/${world}/${light}`).filter((x) => x.endsWith('.webp')).sort()) {
      const name = f.slice(0, -5);
      const seen = await page.evaluate(
        async ({ pic, grain, pg, night, wash, windows }) => {
          const load = async (src) => {
            const i = new Image();
            i.src = src;
            await i.decode();
            return i;
          };
          const [img, dust] = await Promise.all([load(pic), load(grain)]);
          const top = ({ w, h, down, lift }, blur, washed) => {
            const c = new OffscreenCanvas(w, 40);
            const x = c.getContext('2d', { willReadFrequently: true });
            // As scene.module.css: it covers the window, `down` below its lower edge, and grows from there. Blurred it grows from the middle.
            const s = Math.max(w / 1440, h / 900) * lift;
            const by = blur ? 1.06 : 1;
            const y = h + down - 900 * s;
            if (blur) x.filter = 'blur(7px)';
            x.drawImage(img, w / 2 - 720 * s * by, h / 2 + (y - h / 2) * by, 1440 * s * by, 900 * s * by);
            x.filter = 'none';
            x.fillStyle = x.createPattern(dust, 'repeat');
            x.fillRect(0, 0, w, 40);
            const over = (colour, alpha) => {
              x.globalAlpha = alpha;
              x.fillStyle = colour;
              x.fillRect(0, 0, w, 40);
              x.globalAlpha = 1;
            };
            if (blur) over(pg, 0.42);
            else {
              if (washed) over('#ffdcc8', 0.96);
              if (night) over(pg, 0.69);
              else over('#ffffff', 0.4);
            }
            // The middle one of each channel: a palm leaf or a lamp doesn't change the colour of the sky.
            const d = x.getImageData(0, 0, w, 3).data;
            const mid = [0, 1, 2].map((k) => {
              const v = [];
              for (let i = k; i < d.length; i += 4) v.push(d[i]);
              return v.sort((a, b) => a - b)[v.length >> 1];
            });
            return '#' + mid.map((v) => v.toString(16).padStart(2, '0')).join('');
          };
          return windows.map((at) => ({ '': top(at.list, false, wash), '~': top(at.blur, true), '^': top(at.card, false, false) }));
        },
        {
          pic: url(`art/laptop/${world}/${light}/${f}`, 'webp'),
          grain,
          pg,
          night,
          wash: world === 'vice' && !night && PALMS.includes(name),
          windows: WINDOWS.map(([w, h]) => ({ list: { w, h, ...placeOf(CARDS, w, h) }, card: { w, h, ...placeOf(0, w, h) }, blur: { w, h, ...placeOf(0, w, h) } })),
        },
      );
      if (name === 'work') worst = Math.max(worst, ...seen.map((x) => far(x[''], room)));
      for (const how of ['', '~', '^']) {
        const all = seen.map((x) => x[how]);
        // The room's, the first window's, or the one in the middle: the first that is close enough to each.
        const one = [room, all[0], middle(all)].find((c, i) => all.every((x) => far(c, x) <= (i ? SEEN : 6))) ?? middle(all);
        found[name + how] = one;
        left = Math.max(left, ...all.map((x) => far(one, x)));
      }
      // Only what differs from what the app would take without it (src/theme/titleBar.ts).
      for (const how of ['^', '~', '']) if (found[name + how] === (how === '^' ? found[name] : room)) delete found[name + how];
    }
    (out[world === 'first-light' ? 'firstlight' : world] ??= {})[light] = found;
    await page.close();
  }),
);
await browser.close();
const sorted = Object.fromEntries(['vice', 'skyline', 'firstlight'].map((w) => [w, { day: out[w].day, night: out[w].night }]));
writeFileSync('src/theme/titleBar.json', JSON.stringify(sorted, null, 1) + '\n');
console.log(`the rooms are at most ${worst} away from the table, everything at most ${left} from what is there`);
if (left > SEEN) throw new Error('One colour for every window is no longer enough');

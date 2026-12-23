// Draws the Android widgets' moving pictures from the scenes (src/scenes/widgetArt.ts).
//   npm run widgets:art            all of them, into res/drawable-nodpi/wscene_*.webp
//   npm run widgets:art -- vice    only the names with "vice" in them
// Frame 0 of each picture is whole. The other frames hold only the 16 px blocks that changed, on a
// clear background: the widget lays them over frame 0, so eight frames cost little more than one.
// Also the six plain book and game covers, the widget picker's previews, and src/scenes/widgetArt.json (hashes, checked by a test).
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const RES = 'android/app/src/main/res/drawable-nodpi';
const JSON_FILE = 'src/scenes/widgetArt.json';
const only = process.argv[2] ?? '';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { widgetPictures, widgetFrame, artHash } = await vite.ssrLoadModule('/src/scenes/widgetArt.ts');
const { COVER_LOOKS, coverArt } = await vite.ssrLoadModule('/src/scenes/coverLooks.ts');
const FONTS = { vice: ['Anton', 'anton/files/anton-latin-400-normal'], skyline: ['Saira', 'saira/files/saira-latin-700-normal'], firstlight: ['Rajdhani', 'rajdhani/files/rajdhani-latin-700-normal'] };
const face = (t) => `<style>@font-face{font-family:${FONTS[t][0]};src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${FONTS[t][1]}.woff2`).toString('base64')})}</style>`;

const browser = await chromium.launch();
const pages = await Promise.all([0, 1, 2, 3].map(() => browser.newPage()));

/** Every frame of a picture as WebP: the first whole, the others only where they differ. */
const encode = ({ svgs, w, h }) =>
  (async () => {
    const BLOCK = 16;
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [w, h];
    const g = canvas.getContext('2d', { willReadFrequently: true });
    const webp = async (q) => {
      const b = await new Promise((r) => canvas.toBlob(r, 'image/webp', q));
      return new Promise((r) => {
        const f = new FileReader();
        f.onload = () => r(f.result.split(',')[1]);
        f.readAsDataURL(b);
      });
    };
    const out = [];
    let base = null;
    for (const svg of svgs) {
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      await img.decode();
      g.clearRect(0, 0, w, h);
      g.drawImage(img, 0, 0, w, h);
      if (base) {
        const now = g.getImageData(0, 0, w, h);
        const [nx, ny] = [w / BLOCK, h / BLOCK];
        const changed = (cx, cy) => {
          for (let y = cy * BLOCK; y < (cy + 1) * BLOCK; y++)
            for (let i = (y * w + cx * BLOCK) * 4, e = i + BLOCK * 4; i < e; i++) if (Math.abs(now.data[i] - base[i]) > 5) return true;
          return false;
        };
        const keep = Array.from({ length: nx * ny }, (_, i) => changed(i % nx, Math.floor(i / nx)));
        const near = (cx, cy) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => cx + dx >= 0 && cx + dx < nx && keep[(cy + dy) * nx + cx + dx]));
        // Blocks beside a changed one stay as a whisper: against clear black, WebP darkens the edge.
        keep.forEach((k, i) => {
          if (k) return;
          const [cx, cy] = [i % nx, Math.floor(i / nx)];
          const alpha = near(cx, cy) ? 16 : 0;
          for (let y = cy * BLOCK; y < (cy + 1) * BLOCK; y++) for (let x = cx * BLOCK; x < (cx + 1) * BLOCK; x++) now.data[(y * w + x) * 4 + 3] = alpha;
        });
        g.putImageData(now, 0, 0);
      } else base = g.getImageData(0, 0, w, h).data;
      out.push(await webp(0.82));
    }
    return out;
  })();

const hashes = only && existsSync(JSON_FILE) ? JSON.parse(readFileSync(JSON_FILE, 'utf8')) : {};
const jobs = ['vice', 'skyline', 'firstlight'].flatMap((t) => widgetPictures(t).map((a) => ({ t, a }))).filter(({ a }) => a.name.includes(only));
if (!only) for (const f of readdirSync(RES)) if (/^(wscene_|wcover_|wpreview_|char_|couple_)/.test(f)) rmSync(`${RES}/${f}`);
let bytes = 0;
const write = (name, b64) => {
  const b = Buffer.from(b64, 'base64');
  bytes += b.length;
  writeFileSync(`${RES}/${name}.webp`, b);
};
await Promise.all(
  pages.map(async (page) => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { t, a } = job;
      const svgs = Array.from({ length: a.frames }, (_, k) => widgetFrame(a, k));
      hashes[a.name] = artHash(svgs.join(''));
      const withFont = svgs.map((s) => (s.includes('<text') ? s.replace('>', `>${face(s.includes('"Anton"') ? 'vice' : t)}`) : s));
      // The first draw of a picture with a font can miss it, so it is drawn once before.
      if (withFont[0] !== svgs[0]) await page.evaluate(encode, { svgs: withFont.slice(0, 1), w: a.size[0], h: a.size[1] });
      (await page.evaluate(encode, { svgs: withFont, w: a.size[0], h: a.size[1] })).forEach((b, k) => write(`${a.name}_${k}`, b));
    }
  }),
);
for (let i = 0; i < COVER_LOOKS.length; i++) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="227" viewBox="0 0 100 142" preserveAspectRatio="none"><rect width="100" height="142" fill="${COVER_LOOKS[i].back}"/>${coverArt(i)}</svg>`;
  write(`wcover_${i}`, (await pages[0].evaluate(encode, { svgs: [svg], w: 160, h: 227 }))[0]);
}
// What the phone's widget picker shows: the approved pictures.
const heart = '<rect width="220" height="100" rx="26" fill="#231b45"/><g transform="translate(58 50) scale(2.1)"><path d="M0,10 C-16,-2 -9,-14 0,-6 C9,-14 16,-2 0,10Z" fill="#FF5C8A"/></g><text x="98" y="67" font-family="Anton" font-size="46" fill="#FFF4E6">219</text>';
const previews = {
  today: [648, 744, readFileSync('design/final/widgets/vice-today-4x4.png').toString('base64')],
  date: [648, 332, readFileSync('design/final/widgets/vice-date-1-booked.png').toString('base64')],
  together: [440, 200, null],
};
for (const [name, [w, h, png]] of Object.entries(previews)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w / 2} ${h / 2}">${png ? `<image href="data:image/png;base64,${png}" width="${w / 2}" height="${h / 2}"/>` : face('vice') + heart}</svg>`;
  await pages[0].evaluate(encode, { svgs: [svg], w, h });
  write(`wpreview_${name}`, (await pages[0].evaluate(encode, { svgs: [svg], w, h }))[0]);
}
await browser.close();
await vite.close();
writeFileSync(JSON_FILE, JSON.stringify(Object.fromEntries(Object.entries(hashes).sort()), null, 1) + '\n');
console.log(`${Object.keys(hashes).length} pictures, ${(bytes / 1e6).toFixed(2)} MB written`);

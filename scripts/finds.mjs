// The twelve finds of the months, from design/round-4/finds to art/ui: cut to the drawing, standing on
// the lower edge of a square. Run again only when a drawing changes: node scripts/finds.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const FROM = 'design/round-4/finds';
const browser = await chromium.launch();
const page = await browser.newPage();
for (const file of readdirSync(FROM).filter((f) => f.endsWith('.svg'))) {
  const svg = readFileSync(`${FROM}/${file}`, 'utf8');
  const url = await page.evaluate(async (text) => {
    const img = new Image();
    img.src = 'data:image/svg+xml;base64,' + btoa(text.replace('<svg ', '<svg width="720" height="720" '));
    await img.decode();
    const canvas = (n) => Object.assign(document.createElement('canvas'), { width: n, height: n });
    const big = canvas(720);
    const g = big.getContext('2d');
    g.drawImage(img, 0, 0);
    const { data } = g.getImageData(0, 0, 720, 720);
    let [l, t, r, b] = [720, 720, 0, 0];
    for (let i = 3; i < data.length; i += 4)
      if (data[i] > 8) {
        const [x, y] = [((i - 3) / 4) % 720, Math.floor((i - 3) / 4 / 720)];
        [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x + 1), Math.max(b, y + 1)];
      }
    const [w, h] = [r - l, b - t];
    const k = 240 / Math.max(w, h);
    const small = canvas(240);
    const s = small.getContext('2d');
    s.imageSmoothingQuality = 'high';
    s.drawImage(big, l, t, w, h, (240 - w * k) / 2, 240 - h * k, w * k, h * k);
    return small.toDataURL('image/webp', 0.9);
  }, svg);
  writeFileSync(`art/ui/secret-find-${file.slice(0, 2)}.webp`, Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();

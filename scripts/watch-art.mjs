// The pictures behind the watch's remote (android/wear, RemoteView.kt), cut from the phone's own (art/phone) as in
// design/round-3/watch-remote: npm run watch:art
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const TO = 'android/wear/src/main/assets/remote';
/** What stands in the circle: left, top and width in a picture 390 wide. The drawings there begin 40 lower than the phone's. */
const LOWER = 40;
const CROP = {
  game: [22, -8, 350], read: [38, -10, 330], cinema_2: [20, 0, 350], cinema_1: [20, 0, 350], date: [50, -50, 340], walk: [20, -62, 350], steps: [20, 0, 360],
  plan: [72, -52, 310], work: [30, -4, 340], pushups: [8, 30, 372], home: [30, -60, 360], sleep: [0, 30, 390],
};
const WORLDS = { vice: 'vice', skyline: 'skyline', firstlight: 'first-light' };

const browser = await chromium.launch();
const page = await browser.newPage();
rmSync(TO, { recursive: true, force: true });
let bytes = 0;
for (const [world, folder] of Object.entries(WORLDS)) {
  mkdirSync(`${TO}/${world}`, { recursive: true });
  for (const [scene, crop] of Object.entries(CROP)) for (const light of ['day', 'night']) {
    const from = `art/phone/${folder}/${light}/${scene}.webp`;
    // A film is only there at night.
    if (!existsSync(from)) continue;
    const out = await page.evaluate(async ([src, [x, y, w], lower]) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: 450, height: 450 });
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      const k = 450 / w;
      g.drawImage(img, -x * k, -(y + lower) * k, 390 * k, (390 * k * img.height) / img.width);
      return c.toDataURL('image/webp', 0.84).split(',')[1];
    }, [`data:image/webp;base64,${readFileSync(from, 'base64')}`, crop, LOWER]);
    const file = Buffer.from(out, 'base64');
    bytes += file.length;
    writeFileSync(`${TO}/${world}/${scene}_${light}.webp`, file);
  }
}
await browser.close();
console.log(`${Math.round(bytes / 1024)} KB in ${TO}`);

// The small drawings the Android widgets need as Android files (npm run widgets:art): the icons in
// the dials, in the hand of each world, and the tick and the plus. The pictures are the app's own
// (art/phone), and the moving ones come from art/widgets while Android builds (android/app/build.gradle).
// And the four small pictures in Android's list of widgets, taken from their page of the design [74].
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { ICONS } from '../src/components/icons.gen.ts';

const RES = 'android/app/src/main/res/drawable';
const WORLDS = ['vice', 'skyline', 'firstlight'];
const HABITS = { walk: 'steps', pushups: 'gym', plank: 'timer', read: 'book' };

/** An icon of the app as an Android vector: "~" is the quiet tone behind the lines. */
function vector(paths) {
  const lines = paths.split('|').map((d) => (d[0] === '~' ? `    <path android:fillColor="#FFFFFFFF" android:fillAlpha="0.2" android:pathData="${d.slice(1)}"/>` : `    <path android:fillColor="#FFFFFFFF" android:pathData="${d}"/>`));
  return `<?xml version="1.0" encoding="utf-8"?>\n<!-- scripts/widget-art.mjs -->\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="256" android:viewportHeight="256">\n${lines.join('\n')}\n</vector>\n`;
}
const write = (name, paths) => writeFileSync(`${RES}/wi_${name}.xml`, vector(paths));

for (const [habit, icon] of Object.entries(HABITS)) WORLDS.forEach((w, i) => write(`${w}_${habit}`, ICONS[icon][i] ?? ICONS[icon][0]));
write('tick', ICONS.tick[0]);
write('plus', ICONS.plus[0]);

/** Photographs the four widgets on the page, without the wall behind them. */
const PAGE = 'design/new-look/screens/074-widgets.html';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1700, height: 960 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(PAGE).href);
await page.evaluate(() => document.fonts.ready);
const boxes = await page.evaluate(() => {
  const phone = document.querySelector('figure .ph');
  const all = [...phone.children].filter((e) => e.classList.contains('ab') && /border-radius:(26|31)px/.test(e.getAttribute('style')));
  document.body.replaceChildren(...all);
  document.documentElement.style.background = document.body.style.background = 'none';
  document.body.className = document.documentElement.className = '';
  return all.map((e, i) => {
    e.style.boxShadow = 'none';
    e.dataset.widget = i;
    return i;
  });
});
for (const i of boxes) {
  const png = await page.locator(`[data-widget="${i}"]`).screenshot({ omitBackground: true });
  const webp = await page.evaluate(async (src) => {
    const img = Object.assign(new Image(), { src });
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/webp', 0.85).split(',')[1];
  }, `data:image/png;base64,${png.toString('base64')}`);
  writeFileSync(`${RES}-nodpi/wpreview_${['now', 'plan', 'habits', 'note'][i]}.webp`, Buffer.from(webp, 'base64'));
}
await browser.close();
console.log(`${boxes.length} previews, ${Object.keys(HABITS).length * WORLDS.length + 2} icons`);

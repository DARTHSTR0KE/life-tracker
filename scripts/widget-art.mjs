// Renders the v2 characters to PNGs for the Android widgets (Glance can't draw SVG).
// Run after changing src/characters/draw.ts or the cast:   npm run widgets:art
// Writes android/app/src/main/res/drawable-nodpi/char_<id>_<pose>.png and avatar_<id>.png, and
// src/characters/widgetArt.json (a hash of each picture's markup, checked by a unit test so the
// PNGs can't go stale).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { characterMarkup, VB_H, VB_W } from '../src/characters/draw.ts';
import { COUPLE_ART, COUPLE_ART_SCENES, COUPLE_POSE, WIDGET_ART_IDS, WIDGET_ART_POSES, artHash, coupleMarkup, coupleWidth } from '../src/characters/widgetArt.ts';

const OUT = 'android/app/src/main/res/drawable-nodpi';
// Full figure: 96 dp tall at 3x. Avatar: 48 dp at 3x.
const FULL_H = 288;
const FULL_W = Math.round((FULL_H * VB_W) / VB_H);
const AV = 144;
// The still wave (same as .lt-char-still in src/components/Character.css).
const STILL = '<style>.wv{transform-box:view-box;transform-origin:138px 160px;transform:rotate(-140deg)}</style>';

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
const manifest = {};

async function shoot(name, svg, w, h) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await page.locator('svg').screenshot({ path: `${OUT}/${name}.png`, omitBackground: true });
}

for (const id of WIDGET_ART_IDS) {
  for (const pose of WIDGET_ART_POSES) {
    const inner = characterMarkup(id, pose);
    await shoot(`char_${id}_${pose}`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB_W} ${VB_H}" width="${FULL_W}" height="${FULL_H}">${STILL}${inner}</svg>`, FULL_W, FULL_H);
    manifest[`char_${id}_${pose}`] = artHash(inner);
  }
  const inner = characterMarkup(id, 'idle');
  await shoot(
    `avatar_${id}`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="30 30 140 140" width="${AV}" height="${AV}"><defs><clipPath id="c"><circle cx="100" cy="100" r="70"/></clipPath></defs><g clip-path="url(#c)">${inner}</g></svg>`,
    AV,
    AV,
  );
  manifest[`avatar_${id}`] = artHash(inner);
}
// The couple for the special-day widgets (Phase 7): couple_<theme>_<scene>.png, 96 dp tall at 3x.
for (const [theme, [a, b]] of Object.entries(COUPLE_ART)) {
  for (const scene of COUPLE_ART_SCENES) {
    const { pose, prop } = COUPLE_POSE[scene];
    const inner = coupleMarkup(characterMarkup(a, pose, prop), characterMarkup(b, pose, prop), scene);
    const w = coupleWidth(scene);
    const pw = Math.round((FULL_H * w) / VB_H);
    await shoot(`couple_${theme}_${scene}`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${VB_H}" width="${pw}" height="${FULL_H}" overflow="visible">${STILL}${inner}</svg>`, pw, FULL_H);
    manifest[`couple_${theme}_${scene}`] = artHash(inner);
  }
}
await browser.close();
writeFileSync('src/characters/widgetArt.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(`Wrote ${Object.keys(manifest).length} pictures to ${OUT}`);

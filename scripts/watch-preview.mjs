// Draws the watch faces from their own XML (android/watch-faces, made by watch-faces.mjs --xml) in a
// browser, at any time, and measures how much of the wrist-down picture is lit. It reads the few
// Watch Face Format elements the template uses. It is not a watch: the emulator job and the watch
// itself have the last word on fonts and pictures.
//
//   node scripts/watch-faces.mjs --xml && node scripts/watch-preview.mjs [folder]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { roadAngle, roadHour } from '../src/rules/watchHours.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FACES = join(ROOT, 'android/watch-faces');
const TO = process.argv[2] ?? join(FACES, 'preview');
const SIZE = 480;
const LIT_MAX = 15;

/** The ring's colour, for the rims of the dots. */
const LOOK = { vice: '#2A1145', skyline: '#0E1C38', firstlight: '#17262A' };
const DAY = [[9.75, 'done'], [10.5, ''], [13, ''], [16, ''], [20, '']];
/** The same plans, done up to here. */
const upTo = (h) => DAY.map(([p]) => [p, p <= h ? 'done' : '']);
const PICTURES = JSON.parse(readFileSync(join(ROOT, 'art/watch/now/now.json'), 'utf8')).pictures;
/** name, picture and light (null: the phone has said nothing), day (1 is Sunday), time, words, plans, the small words after them */
const MOMENTS = [
  // The approved page (design/round-3/pages/10-watch-faces.webp).
  ['work', 'work-day', 3, '10:41', 'Lunch, 13:00', DAY],
  ['rest', 'rest-day', 3, '16:20', 'All done', upTo(16)],
  ['eat', 'eat-day', 3, '13:10', 'Call, 16:00', upTo(13)],
  ['steps', 'steps-day', 3, '17:35', 'Dinner, 20:00', upTo(16)],
  ['steps-night', 'steps-night', 3, '19:12', 'Dinner, 20:00', upTo(16)],
  ['game', 'game-night', 3, '23:05', 'All done', upTo(20)],
  // The rest: long words, a day for two, always night, and nothing known.
  ['work-left', 'work-night', 3, '14:30', 'Call the bank…, 18:00', upTo(13), '12 left'],
  ['sleep', 'sleep-night', 3, '04:00', 'Good night', []],
  ['date', 'date-day', 3, '12:40', 'Lunch, 13:00', upTo(11)],
  ['film', 'movie-night', 3, '21:12', 'Together', upTo(20)],
  ['clock-day', null, 3, '12:40', '', []],
  ['clock-night', null, 1, '21:12', '', []],
  ['wrist-down', 'work-day', 3, '10:41', 'Lunch, 13:00', DAY],
];

/** The plans on the road, as the watch app draws them (android/wear DotsDrawing.kt). */
function dots(theme, plans, h, down, night) {
  const rim = LOOK[theme];
  const next = plans.find(([p]) => p > h);
  return plans
    .map((p) => {
      const a = (roadAngle(p[0]) * Math.PI) / 180;
      const [x, y] = [225 + 205 * Math.sin(a), 225 - 205 * Math.cos(a)];
      const c = (r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
      if (down) return p[0] > h ? `<circle cx="${x}" cy="${y}" r="4.5" fill="none" stroke="#6D6684" stroke-width="2.4"/>` : '';
      if (p[1] === 'done') return c(9.5, rim) + c(6.5, night ? '#5CE0A4' : '#1F9A72');
      if (p === next) return (night ? c(14, rim) : '') + c(12.5, '#FFC23D') + c(6.5, rim);
      return p[0] > h ? c(8, rim) + c(5, '#FFFFFF') : c(7, rim) + c(4, '#8F88A6');
    })
    .join('');
}

function draw({ xml, files, fonts, sources, down, dots, words, title, size }) {
  const js = (e) => {
    const code = e.replace(/\[([A-Z0-9_.]+)\]/g, (_, k) => JSON.stringify(k === 'COMPLICATION.TEXT' ? words : k === 'COMPLICATION.TITLE' ? (title ?? null) : sources[k]));
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const numberFormat = (_, n) => n.toLocaleString('en-US');
    return new Function('clamp', 'numberFormat', 'cos', 'sin', `return (${code})`)(clamp, numberFormat, Math.cos, Math.sin);
  };
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const kids = (el, ...names) => [...el.children].filter((c) => !names.length || names.includes(c.tagName));
  const attr = (el, name) => {
    const variant = down && kids(el, 'Variant').find((v) => v.getAttribute('mode') === 'AMBIENT' && v.getAttribute('target') === name);
    const change = kids(el, 'Transform').find((t) => t.getAttribute('target') === name);
    return variant ? variant.getAttribute('value') : change ? js(change.getAttribute('value')) : el.getAttribute(name);
  };
  const n = (el, name, d = 0) => Number(attr(el, name) ?? d);
  let ids = 0;
  const boxed = (el, body, clip) => {
    const [w, h] = [n(el, 'width'), n(el, 'height')];
    const id = `c${ids++}`;
    const a = n(el, 'angle');
    const [px, py] = [n(el, 'pivotX', 0.5) * w, n(el, 'pivotY', 0.5) * h];
    const grow = `translate(${px} ${py}) scale(${n(el, 'scaleX', 1)} ${n(el, 'scaleY', 1)}) translate(${-px} ${-py})`;
    return `<g opacity="${n(el, 'alpha', 255) / 255}" transform="translate(${n(el, 'x')} ${n(el, 'y')}) rotate(${a} ${px} ${py}) ${grow}">${clip ? `<clipPath id="${id}">${clip}</clipPath><g clip-path="url(#${id})">${body}</g>` : body}</g>`;
  };
  const picture = (name, w, h) =>
    name.startsWith('[COMPLICATION') ? (name.includes('AMBIENT') === down ? dots : '') : `<image href="${files[name]}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
  const tinted = (el, body) => {
    const colour = el.getAttribute('tintColor');
    if (!colour) return body;
    const id = `t${ids++}`;
    return `<filter id="${id}"><feFlood flood-color="${colour}"/><feComposite in2="SourceAlpha" operator="in"/></filter><g filter="url(#${id})">${body}</g>`;
  };
  const line = (font, body, w, h) => {
    const f = font.getAttribute('family');
    const z = Number(font.getAttribute('size'));
    const start = font.parentElement.getAttribute('align') === 'START';
    return `<text x="${start ? 0 : w / 2}" y="${h / 2 + fonts[f] * z}" text-anchor="${start ? 'start' : 'middle'}" font-family="${f}" font-size="${z}" fill="${font.getAttribute('color')}">${body}</text>`;
  };
  const arc = (el) => {
    const s = kids(el, 'Stroke')[0];
    const [cx, cy, r] = [n(el, 'centerX'), n(el, 'centerY'), n(el, 'width') / 2];
    const [a0, a1] = [n(el, 'startAngle'), n(el, 'endAngle')];
    const at = (a) => `${cx + r * Math.sin((a * Math.PI) / 180)},${cy - r * Math.cos((a * Math.PI) / 180)}`;
    if (a1 - a0 < 0.01) return '';
    return `<path d="M${at(a0)} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${at(a1)}" fill="none" stroke="${s.getAttribute('color')}" stroke-width="${s.getAttribute('thickness')}" stroke-linecap="${(s.getAttribute('cap') ?? 'BUTT').toLowerCase()}" stroke-dasharray="${s.getAttribute('dashIntervals') ?? ''}"/>`;
  };
  const one = (el) => {
    const [w, h] = [n(el, 'width'), n(el, 'height')];
    switch (el.tagName) {
      case 'Group':
        return boxed(el, all(el));
      case 'PartImage':
        return boxed(el, tinted(el, picture(kids(el, 'Image')[0].getAttribute('resource'), w, h)));
      case 'PartAnimatedImage':
        return boxed(el, picture(kids(el, 'SequenceImages')[0].getAttribute('thumbnail'), w, h));
      case 'PartDraw':
        return boxed(el, kids(el).map((c) => (c.tagName === 'Rectangle' ? '' : c.tagName === 'RoundRectangle' ? `<rect x="${n(c, 'x')}" y="${n(c, 'y')}" width="${n(c, 'width')}" height="${n(c, 'height')}" rx="${n(c, 'cornerRadiusX')}" ${kids(c, 'Fill').length ? `fill="${kids(c, 'Fill')[0].getAttribute('color')}"` : `fill="none" stroke="${kids(c, 'Stroke')[0].getAttribute('color')}" stroke-width="${kids(c, 'Stroke')[0].getAttribute('thickness')}"`}/>` : c.tagName === 'Arc' ? arc(c) : c.tagName === 'Ellipse' ? `<ellipse cx="${n(c, 'x') + n(c, 'width') / 2}" cy="${n(c, 'y') + n(c, 'height') / 2}" rx="${n(c, 'width') / 2}" ry="${n(c, 'height') / 2}" fill="${c.querySelector('Fill').getAttribute('color')}"/>` : '')).join(''));
      case 'PartText': {
        const font = el.querySelector('Font');
        const t = font.querySelector('Template');
        if (!t) return boxed(el, line(font, font.textContent, w, h));
        const values = [...t.querySelectorAll('Parameter')].map((p) => js(p.getAttribute('expression')));
        return boxed(el, line(font, t.textContent.replace(/%[sd]/g, () => values.shift()), w, h));
      }
      case 'DigitalClock': {
        const t = kids(el, 'TimeText')[0];
        const two = (x) => String(x).padStart(2, '0');
        return boxed(el, line(kids(t, 'Font')[0], `${two(sources.HOUR_0_23)}:${two(sources.MINUTE)}`, n(t, 'width'), n(t, 'height')));
      }
      case 'Condition': {
        const is = Object.fromEntries([...kids(el, 'Expressions')[0].children].map((e) => [e.getAttribute('name'), e.textContent]));
        const hit = kids(el, 'Compare').find((c) => js(is[c.getAttribute('expression')]));
        return all(hit ?? kids(el, 'Default')[0]);
      }
      case 'ComplicationSlot': {
        const b = kids(el).find((c) => c.tagName.startsWith('Bounding'));
        const clip = b.tagName === 'BoundingBox' ? `<rect x="${n(b, 'x')}" y="${n(b, 'y')}" width="${n(b, 'width')}" height="${n(b, 'height')}"/>` : null;
        const down_ = down && kids(el, 'Variant').some((v) => v.getAttribute('target') === 'alpha' && v.getAttribute('value') === '0');
        const type = kids(el, 'Complication')[0].getAttribute('type');
        return down_ || (type === 'RANGED_VALUE' && sources['COMPLICATION.RANGED_VALUE_VALUE'] === null) ? '' : boxed(el, all(kids(el, 'Complication')[0]), clip);
      }
      default:
        return '';
    }
  };
  const all = (el) => kids(el).map(one).join('');
  document.body.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 450 450" style="display:block;background:#000;border-radius:50%">${all(doc.querySelector('Scene'))}</svg>`;
}

const b64 = (path) => readFileSync(path).toString('base64');
/** Where the baseline sits below the middle of the line, in font sizes (ascent less descent, halved). */
const BASELINES = {
  time_vice_sansita_swashed: 0.42, time_skyline_bowlby_one: 0.3281, time_firstlight_bodoni_moda: 0.3625,
  text_vice_figtree_700: 0.35, text_skyline_barlow_700: 0.4, text_firstlight_jost_700: 0.3475,
  words_vice_600: 0.35, words_skyline_600: 0.4, words_firstlight_600: 0.3475,
};

mkdirSync(TO, { recursive: true });
const browser = await chromium.launch();
const jobs = Object.keys(LOOK).map(async (theme) => {
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
  const font = (name) => `@font-face{font-family:${name};src:url(data:font/ttf;base64,${b64(join(ROOT, 'art/watch/fonts', `${name.replaceAll('_', '-')}.ttf`))})}`;
  await page.setContent(`<style>body{margin:0;background:#000}${Object.keys(BASELINES).filter((f) => f.includes(theme)).map(font).join('')}</style><body></body>`);
  const out = [];
  for (const [name, now, weekday, time, words, plans, title] of MOMENTS) {
    const [scene, light] = now?.split('-') ?? [];
    const special = PICTURES[scene]?.moves === 'special days';
    const dir = join(FACES, `${theme}${special ? 'special' : ''}`);
    const xml = readFileSync(join(dir, 'res/raw/watchface.xml'), 'utf8');
    const files = {};
    for (const [, r] of xml.matchAll(/(?:resource|thumbnail)="([a-z0-9_]+)"/g)) {
      if (files[r] || (/_\d\d$/.test(r) && !r.endsWith('_00'))) continue;
      const webp = r.startsWith('now_');
      files[r] = `data:image/${webp ? 'webp' : 'png'};base64,${b64(join(dir, 'res/drawable-nodpi', `${r}.${webp ? 'webp' : 'png'}`))}`;
    }
    const [h, m] = time.split(':').map(Number);
    const down = name === 'wrist-down';
    const two = (x) => String(x).padStart(2, '0');
    const night = now ? light === 'night' : h < 6 || h >= 18;
    const sources = { 'COMPLICATION.RANGED_VALUE_VALUE': now ? 2 * PICTURES[scene].number + (night ? 1 : 0) : null, IS_24_HOUR_MODE: true, HOUR_0_23: h, HOUR_0_23_Z: two(h), HOUR_1_12_Z: two(h % 12 || 12), MINUTE: m, MINUTE_Z: two(m), DAY_OF_WEEK: weekday, DAY_OF_WEEK_S: ['', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][weekday], DAY: 22, DAY_OF_YEAR: 356, MONTH_S: 'Dec', STEP_COUNT: h < 9 ? 0 : h < 12 ? 4210 : h < 14 ? 5120 : h < 17 ? 7840 : h < 23 ? 8300 : 10320, BATTERY_PERCENT: 64 };
    await page.evaluate(draw, { xml, files, fonts: BASELINES, sources, down, dots: dots(theme, plans, h >= 2 && h < 9 ? 26 : roadHour(h, m), down, night), words, title, size: SIZE });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('image')].map((i) => i.decode?.().catch(() => undefined)));
    });
    const shot = await page.screenshot({ path: join(TO, `${theme}-${name}.png`) });
    if (!down) continue;
    // The part of the round screen that gives off light.
    const lit = await page.evaluate(async (png) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const c = new OffscreenCanvas(img.width, img.height).getContext('2d');
      c.drawImage(img, 0, 0);
      const d = c.getImageData(0, 0, img.width, img.height).data;
      let on = 0;
      for (let i = 0; i < d.length; i += 4) if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] > 20) on++;
      return (100 * on) / (Math.PI * (img.width / 2) ** 2);
    }, shot.toString('base64'));
    out.push([theme, Number(lit.toFixed(1))]);
  }
  await page.close();
  return out;
});
const lit = Object.fromEntries((await Promise.all(jobs)).flat());
await browser.close();
writeFileSync(join(TO, 'lit.json'), `${JSON.stringify(lit)}\n`);
console.log(`Wrist down, part of the screen that is lit: ${Object.entries(lit).map(([t, p]) => `${t} ${p}%`).join(', ')} (at most ${LIT_MAX}%)`);
if (Object.values(lit).some((p) => p > LIT_MAX)) process.exit(1);

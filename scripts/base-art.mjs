// Draws the two generated files of the look again: the fonts (src/theme/fonts.css) and the icons
// (src/components/icons.gen.ts). Run it after adding an icon to ICONS: npm run look:base
import { readFileSync, writeFileSync } from 'node:fs';

/* ---- Fonts: only the weights in use, Latin and the extra signs (₹). Barlow and Jost run small, so they are drawn 5% bigger. ---- */
const FONTS = [
  ['sansita-swashed', 700, 100], ['bowlby-one', 400, 100], ['bodoni-moda', 600, 100],
  ...[500, 600, 700].flatMap((w) => [['figtree', w, 100], ['barlow', w, 105], ['jost', w, 105]]),
];
const faces = FONTS.flatMap(([font, weight, size]) =>
  readFileSync(`node_modules/@fontsource/${font}/${weight}.css`, 'utf8')
    .split('/* ')
    .filter((b) => /^[a-z-]+-latin(-ext)?-\d/.test(b))
    .map((b) => b.slice(b.indexOf('@font-face')).replace(/url\(\.\/files\/([^)]+woff2)\)([^,;]*)(,[^;]*)?/, `url('@fontsource/${font}/files/$1')$2`).replace(/\s*}\s*$/, size === 100 ? '\n}\n' : `\n  size-adjust: ${size}%;\n}\n`)),
);
writeFileSync('src/theme/fonts.css', `/* Made by scripts/base-art.mjs. */\n${faces.join('')}`);

/* ---- Icons (Phosphor, MIT): three drawings each, one per world. A star: only bold, for small signs on buttons. ---- */
const ICONS = {
  today: 'sun-horizon', tasks: 'list-checks', shelf: 'books', us: 'heart', me: 'smiley', plus: 'plus*', minus: 'minus*', tick: 'check*', close: 'x*',
  play: 'play', pause: 'pause!', dice: 'shuffle', search: 'magnifying-glass', clock: 'clock', watch: 'watch', pad: 'game-controller', gift: 'gift', film: 'film-slate',
  pin: 'push-pin', moon: 'moon', gear: 'gear-six', inbox: 'tray', chev: 'caret-right*', left: 'caret-left*', down: 'caret-down*', up: 'caret-up*', back: 'arrow-left*', undo: 'arrow-counter-clockwise*', forward: 'arrow-right*',
  more: 'dots-three*', flame: 'fire', star: 'star!', points_vice: 'star!', points_skyline: 'lightning!', points_firstlight: 'diamond!', cake: 'cake', edit: 'pencil-simple', bin: 'trash', lock: 'lock-simple',
  scan: 'barcode', grip: 'dots-six-vertical*', note: 'note-pencil', sun: 'sun', bell: 'bell', bell_off: 'bell-slash', steps: 'sneaker-move', phone: 'device-mobile', laptop: 'laptop', brush: 'palette', cal: 'calendar-blank', cal_ok: 'calendar-check',
  bag: 'backpack', work: 'briefcase', music: 'microphone-stage', food: 'fork-knife', party: 'confetti', plane: 'airplane-tilt', train: 'train', bus: 'bus', car: 'car', ferry: 'boat', bike: 'motorcycle', gym: 'barbell', rings: 'flower-lotus', mask: 'mask-happy',
  again: 'arrow-counter-clockwise*', swap: 'arrows-clockwise*', bed: 'bed', book: 'book-open', chart: 'chart-bar', chat: 'chat-circle', ok: 'check-circle', cloud: 'cloud', coins: 'coins', save: 'download-simple', eye: 'eye', eye_off: 'eye-slash',
  hand: 'hand', stop: 'hand-palm', glass: 'hourglass-medium', ice: 'ice-cream', idea: 'lightbulb', medal: 'medal', send: 'paper-plane-tilt', way: 'path', popcorn: 'popcorn', ask: 'question', cut: 'scissors', meh: 'smiley-meh', stack: 'stack', stairs: 'stairs',
  good: 'thumbs-up', ticket: 'ticket', timer: 'timer', friends: 'users-three', no: 'x-circle', camera: 'camera', plant: 'plant', bulb: 'lamp', cup: 'coffee', sofa: 'couch', house: 'house', map: 'map-pin', snow: 'snowflake', wrench: 'wrench', bolt: 'lightning', link: 'link', mail: 'envelope-simple', out: 'sign-out', warn: 'warning-circle', info: 'info', copy: 'copy', list: 'list-bullets', drop: 'drop', leaf: 'leaf', trophy: 'trophy', target: 'target', walk: 'person-simple-walk', keyboard: 'keyboard', speaker: 'speaker-high', battery: 'battery-high',
};
const FILLED = new Set(['today', 'tasks', 'shelf', 'us']);
const read = (weight, name) => {
  const svg = readFileSync(`node_modules/@phosphor-icons/core/assets/${weight}/${name}${weight === 'regular' ? '' : `-${weight}`}.svg`, 'utf8');
  // Duotone: the light part first, marked with a ~.
  return [...svg.matchAll(/<path d="([^"]+)"([^>]*)>/g)].map((m) => (m[2].includes('opacity') ? '~' : '') + m[1]).sort((a) => (a[0] === '~' ? -1 : 1)).join('|');
};
const out = Object.entries(ICONS).map(([key, file]) => {
  const kind = /[*!]$/.exec(file)?.[0];
  const name = file.replace(/[*!]$/, '');
  if (kind) return `  ${key}: ['${read(kind === '*' ? 'bold' : 'fill', name)}'],`;
  return `  ${key}: [${['duotone', 'bold', 'regular', ...(FILLED.has(key) ? ['fill'] : [])].map((w) => `'${read(w, name)}'`).join(', ')}],`;
});
writeFileSync('src/components/icons.gen.ts', `// Made by scripts/base-art.mjs from Phosphor Icons (MIT). One drawing, or: Vice Nights, Skyline, First Light, and filled in.\nexport const ICONS = {\n${out.join('\n')}\n} satisfies Record<string, string[]>;\n`);

// The watch's own icons (android/wear), from Phosphor: npm run watch:icons
import { readFileSync, writeFileSync } from 'node:fs';

const FROM = 'node_modules/@phosphor-icons/core/assets';
const TO = 'android/wear/src/main/res/drawable';
/** Our name: Phosphor's, bold unless it says so. */
const ICONS = {
  good: 'thumbs-up', later: 'clock', play: 'play:fill', stuck: 'hand', came: 'hand-palm', tick: 'check', hour: 'clock-clockwise:fill',
  game: 'game-controller', read: 'book-open', film: 'film-slate', keep: 'heart:fill', heart: 'heart', say: 'microphone', day: 'calendar-check', five: 'timer', walk: 'sneaker-move', move: 'barbell', night: 'moon',
  laptop: 'laptop', pause: 'pause:fill', stop: 'stop:fill', close: 'x', undo: 'arrow-counter-clockwise', redo: 'arrow-clockwise', back: 'arrow-u-up-left', quiet: 'bell-slash', calendar: 'calendar-blank', tasks: 'list-checks', plus: 'plus',
};

for (const [ours, theirs] of Object.entries(ICONS)) {
  const [name, weight = 'bold'] = theirs.split(':');
  const svg = readFileSync(`${FROM}/${weight}/${name}-${weight}.svg`, 'utf8');
  const paths = [...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => `    <path android:fillColor="#FFFFFFFF" android:pathData="${m[1]}"/>\n`);
  if (!paths.length) throw new Error(`No drawing in ${name}`);
  writeFileSync(`${TO}/ic_${ours}.xml`, `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="256" android:viewportHeight="256">\n${paths.join('')}</vector>\n`);
}

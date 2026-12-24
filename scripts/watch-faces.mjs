// Builds the watch faces (docs/FEATURE-WATCH-FACE.md): one template, four faces per theme, twelve
// small APKs in Watch Face Format 4, each checked by Google's validator, which gives the token the
// watch asks for when it is put on.
//
//   ANDROID_HOME=… WATCHFACE_KEY_PASSWORD=… node scripts/watch-faces.mjs [--version 12] [--only vice,vicedate] [--xml]
//
// The faces and their tokens go into the phone app (android/app/src/main/assets/watch) and the
// everyday Vice Nights face into the watch app, as its first face. None of that is committed; the
// phone app builds and runs without it. --xml only writes the sources (no Android tools needed).
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { ROAD, SCENES, WATCH_KINDS } from '../src/rules/watchHours.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ART = join(ROOT, 'design/watch');
const OUT = join(ROOT, 'android/watch-faces');
const PHONE = join(ROOT, 'android/app/src/main/assets/watch');
const WEAR = join(ROOT, 'android/wear/src/main');
const APP = 'com.lifetracker.app';
const DEFAULT_FACE = 'vice';
const VALIDATOR = '1.1.0-alpha01';
const VALIDATOR_URL = `https://dl.google.com/dl/android/maven2/com/google/android/wearable/watchface/validator/validator-push-cli/${VALIDATOR}/validator-push-cli-${VALIDATOR}.jar`;

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const VERSION = Number(arg('version') ?? 1);
const XML_ONLY = process.argv.includes('--xml');

// ── The look, per theme (§ 3) ────────────────────────────────────────────────────────────────
/** up: from the middle of a line of text to its baseline, in font sizes (the font's own metrics). */
const THEMES = {
  vice: { name: 'Vice Nights', accent: '#FFC23D', dim: '#FF6FA8', font: 'time_vice_anton', up: 0.4236, time: { size: 84, base: 178 }, down: 116 },
  skyline: { name: 'Skyline', accent: '#FF8C93', dim: '#45D7F5', font: 'time_skyline_saira', up: 0.348, time: { size: 77, base: 174 }, down: 93 },
  firstlight: { name: 'First Light', accent: '#FFF1DC', dim: '#F0B45F', font: 'time_firstlight_rajdhani', up: 0.292, time: { size: 98, base: 174 }, down: 118 },
};
const TEXT = { font: 'text_inter_600', up: 0.3638 };
const PASSED = '#5CE0A4';
const LEFT = '#FFFFFF';
const BATTERY = '#7A7391';
const KIND_LABEL = { '': '', date: ', date day', movie: ', movie night', apart: ', movie night apart' };
/** Frames and frames a second: a loop is 3 seconds. */
const FRAMES = { walk: [24, 8], date: [24, 8], work: [12, 4], read: [12, 4], game: [12, 4], sleep: [12, 4], movie: [12, 4], apart: [12, 4] };

// ── The time, as Watch Face Format reads it ──────────────────────────────────────────────────
const NIGHT = ROAD.to - 24;
const parkedNow = `[HOUR_0_23] >= ${NIGHT} && [HOUR_0_23] < ${ROAD.from}`;
/** 0 at the top, clockwise; while the car is parked: the end of the road. */
const angleNow = `${ROAD.angle} + (clamp(([HOUR_0_23] < ${NIGHT} ? [HOUR_0_23] + 24 : ([HOUR_0_23] < ${ROAD.from} ? ${ROAD.to} : [HOUR_0_23])) + ([MINUTE] / 60.0), ${ROAD.from}, ${ROAD.to}) - ${ROAD.from}) * ${ROAD.sweep}.0 / ${ROAD.to - ROAD.from}.0`;
const during = ({ from, to }) => `[HOUR_0_23] >= ${from} && [HOUR_0_23] < ${to}`;
const weekend = '([DAY_OF_WEEK] == 1 || [DAY_OF_WEEK] == 7)';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const AMBIENT_OFF = '<Variant mode="AMBIENT" target="alpha" value="0"/>';
const AMBIENT_ON = '<Variant mode="AMBIENT" target="alpha" value="255"/>';

/** A box for one line of text whose baseline is at `base`. */
function box(base, size, up, cx = 225, w = 450) {
  const mid = base - up * size;
  const h = Math.ceil(size * 1.6);
  return `x="${Math.round(cx - w / 2)}" y="${Math.round(mid - h / 2)}" width="${w}" height="${h}"`;
}
const text = (name, at, size, colour, body, { font = TEXT.font, extra = '' } = {}) => `
    <PartText name="${name}" ${at}>
      <Text align="CENTER" ellipsis="TRUE" maxLines="1"><Font family="${font}" size="${size}" color="${colour}">${body}</Font></Text>${extra}
    </PartText>`;
const template = (format, ...values) => `<Template>${format}${values.map((v) => `<Parameter expression="${esc(v)}"/>`).join('')}</Template>`;
const clock = (t, { size, base }, colour) => `
    <DigitalClock ${box(base, size, t.up)}>
      <TimeText x="0" y="0" width="450" height="${Math.ceil(size * 1.6)}" align="CENTER" format="hh:mm" hourFormat="SYNC_TO_DEVICE">
        <Font family="${t.font}" size="${size}" color="${colour}"/>
      </TimeText>
    </DigitalClock>`;

/** Turns with the road: what is inside sits at the top, at 225,25. The box is larger so nothing is cut off. */
const onRoad = (name, angle, body) => `
    <Group name="${name}" x="-75" y="-75" width="600" height="600" pivotX="0.5" pivotY="0.5" angle="${typeof angle === 'number' ? angle : 0}">${typeof angle === 'number' ? '' : `
      <Transform target="angle" value="${esc(angle)}"/>`}${body}
    </Group>`;
/** The car's picture points up, with its middle at 48,96 of 96 × 144 (drawn for 480: 45,90 of 90 × 135 here). */
const ride = (picture) => `
      <PartImage name="${picture}" x="255" y="10" width="90" height="135" pivotX="0.5" pivotY="0.66667" angle="90"><Image resource="${picture}"/></PartImage>`;

const animation = (scene) => {
  const [frames, rate] = FRAMES[scene];
  const list = Array.from({ length: frames }, (_, i) => `<Image resource="scene_${scene}_${String(i).padStart(2, '0')}"/>`);
  return `<PartAnimatedImage name="${scene}" x="53" y="53" width="344" height="344">
          <AnimationController play="ON_VISIBLE TAP" loopCount="3" resumePlayBack="FALSE" beforePlaying="FIRST_FRAME" afterPlaying="FIRST_FRAME"/>
          <SequenceImages frameRate="${rate}" loopCount="1" thumbnail="scene_${scene}_00">${list.join('')}</SequenceImages>
        </PartAnimatedImage>`;
};

/** What Ro does: by the clock on the everyday face, always the same on the others (§ 2). */
function scene(kind) {
  if (kind) return `
      ${animation(kind)}`;
  const when = [
    ['sleep', during(SCENES.sleep)],
    ['walk', during(SCENES.walk)],
    ['read', `${weekend} && ${during(SCENES.read)}`],
    ['work', `!${weekend} && ${during(SCENES.work)}`],
  ];
  return `
      <Condition>
        <Expressions>${when.map(([name, is]) => `<Expression name="${name}"><![CDATA[${is}]]></Expression>`).join('')}</Expressions>${when.map(([name]) => `
        <Compare expression="${name}">${animation(name)}</Compare>`).join('')}
        <Default>${animation('game')}</Default>
      </Condition>`;
}

const source = (service, type) => `<DefaultProviderPolicy defaultSystemProvider="EMPTY" defaultSystemProviderType="EMPTY" primaryProvider="${APP}/${APP}.wear.${service}" primaryProviderType="${type}"/>`;
const words = (name, w, size, colour) => text(name, `x="0" y="0" width="${w}" height="${Math.ceil(size * 1.6)}"`, size, colour, template('%s', '[COMPLICATION.TEXT]'));

/** The plan, and on the everyday face "4 left" small under it (the title, when there is one). */
function planLine(kind) {
  const alone = words('next', 190, 24, '#FFFFFF');
  if (kind) return alone;
  return `
        <Condition>
          <Expressions><Expression name="left"><![CDATA[[COMPLICATION.TITLE] != null]]></Expression></Expressions>
          <Compare expression="left"><Group name="plan and left" x="0" y="0" width="190" height="50">${text('next', 'x="0" y="-3" width="190" height="39"', 24, '#FFFFFF', template('%s', '[COMPLICATION.TEXT]'))}${text('left', 'x="0" y="24" width="190" height="28"', 17, LEFT, template('%s', '[COMPLICATION.TITLE]'))}
          </Group></Compare>
          <Default>${alone}</Default>
        </Condition>`;
}

function watchface(theme, kind) {
  const t = THEMES[theme];
  // With the wrist down: under the scene, so a tap on Ro never lands on it.
  const slotDown = `
    <ComplicationSlot slotId="3" name="next plan, wrist down" displayName="next_plan" supportedTypes="SHORT_TEXT EMPTY" isCustomizable="FALSE" x="90" y="259" width="270" height="40">
      ${source('NextPlanSource', 'SHORT_TEXT')}
      <BoundingBox x="0" y="0" width="270" height="40"/>
      <Complication type="SHORT_TEXT"><Group name="words" x="0" y="0" width="270" height="40" alpha="0">${AMBIENT_ON}${words('next', 270, 25, '#8F88A6')}</Group></Complication>
      <Complication type="EMPTY"/>
    </ComplicationSlot>`;
  // The watch cuts the picture off at this shape: the road (measured from its outer edge), and not a full circle (that counts as nothing). A box would take the taps on the plan line.
  const slotDots = `
    <ComplicationSlot slotId="1" name="plans" displayName="plans" supportedTypes="SMALL_IMAGE EMPTY" isCustomizable="FALSE" x="0" y="0" width="450" height="450">
      ${source('DotsSource', 'SMALL_IMAGE')}
      <BoundingArc centerX="225" centerY="225" width="444" height="444" thickness="44" startAngle="${ROAD.angle - 12}" endAngle="${ROAD.angle + ROAD.sweep + 12}"/>
      <Complication type="SMALL_IMAGE">
        <PartImage name="dots" x="0" y="0" width="450" height="450">${AMBIENT_OFF}<Image resource="[COMPLICATION.SMALL_IMAGE]"/></PartImage>
        <PartImage name="dots, wrist down" x="0" y="0" width="450" height="450" alpha="0">${AMBIENT_ON}<Image resource="[COMPLICATION.SMALL_IMAGE_AMBIENT]"/></PartImage>
      </Complication>
      <Complication type="EMPTY"/>
    </ComplicationSlot>`;
  const slotNext = `
    <ComplicationSlot slotId="2" name="next plan" displayName="next_plan" supportedTypes="LONG_TEXT EMPTY" isCustomizable="FALSE" x="130" y="181" width="190" height="50">${AMBIENT_OFF}
      ${source('NextPlanSource', 'LONG_TEXT')}
      <BoundingBox x="0" y="0" width="190" height="50"/>
      <Complication type="LONG_TEXT">${planLine(kind)}</Complication>
      <Complication type="EMPTY"/>
    </ComplicationSlot>`;
  return `<?xml version="1.0" encoding="utf-8"?>
<!-- Made by scripts/watch-faces.mjs. Change it there. -->
<WatchFace width="450" height="450" clipShape="CIRCLE">
  <Metadata key="CLOCK_TYPE" value="DIGITAL"/>
  <Metadata key="PREVIEW_TIME" value="09:40:00"/>
  <Scene backgroundColor="#000000">${slotDown}
    <Group name="day" x="0" y="0" width="450" height="450">${AMBIENT_OFF}${scene(kind)}
      <PartImage name="road" x="0" y="0" width="450" height="450"><Image resource="ring"/></PartImage>
      <PartDraw name="passed" x="0" y="0" width="450" height="450">
        <Arc centerX="225" centerY="225" width="400" height="400" startAngle="217" endAngle="217" direction="CLOCKWISE">
          <Transform target="endAngle" value="${esc(`clamp(${angleNow}, 217, 490)`)}"/>
          <Stroke color="${PASSED}" thickness="7" cap="ROUND"/>
        </Arc>
      </PartDraw>
    </Group>
    <Group name="wrist down" x="0" y="0" width="450" height="450" alpha="0">${AMBIENT_ON}
      <PartDraw name="road" x="0" y="0" width="450" height="450" alpha="178">
        <Arc centerX="225" centerY="225" width="400" height="400" startAngle="${ROAD.angle}" endAngle="${ROAD.angle + ROAD.sweep}" direction="CLOCKWISE">
          <Stroke color="${t.dim}" thickness="3" dashIntervals="12 20" cap="ROUND"/>
        </Arc>
      </PartDraw>${clock(t, { size: t.down, base: 238 }, '#CFC9DE')}
      <PartDraw name="battery" x="181" y="412" width="28" height="18">
        <RoundRectangle x="2" y="3" width="20" height="12" cornerRadiusX="3" cornerRadiusY="3"><Stroke color="${BATTERY}" thickness="2"/></RoundRectangle>
        <RoundRectangle x="23" y="7" width="3" height="4" cornerRadiusX="1" cornerRadiusY="1"><Fill color="${BATTERY}"/></RoundRectangle>
      </PartDraw>${text('battery percent', box(429, 21, TEXT.up, 239, 64), 21, BATTERY, template('%s%s', '[BATTERY_PERCENT]', '"%"'))}
    </Group>${slotDots}
    <Group name="now" x="0" y="0" width="450" height="450">${AMBIENT_OFF}
      <Condition>
        <Expressions><Expression name="parked"><![CDATA[${parkedNow}]]></Expression></Expressions>
        <Compare expression="parked">${onRoad('parked', ROAD.angle + ROAD.sweep - 20 - 360, ride('ride_parked'))}</Compare>
        <Default>${onRoad('car', angleNow, ride('ride'))}</Default>
      </Condition>${text('date', box(90, 23, TEXT.up), 23, t.accent, template('%s %d %s', '[DAY_OF_WEEK_S]', '[DAY]', '[MONTH_S]'))}${clock(t, t.time, '#FFFFFF')}
      <PartImage name="shoe" x="175" y="405" width="30" height="30"><Image resource="shoe"/></PartImage>${text('steps', box(429, 24, TEXT.up, 243, 90), 24, '#FFFFFF', template('%s', 'numberFormat("#,###", [STEP_COUNT])'))}
    </Group>
    <Group name="now, wrist down" x="0" y="0" width="450" height="450" alpha="0">${AMBIENT_ON}${onRoad('dot', angleNow, `
      <PartDraw name="now" x="289" y="89" width="22" height="22"><Ellipse x="0" y="0" width="22" height="22"><Fill color="#E8E3F2"/></Ellipse></PartDraw>`)}
    </Group>${slotNext}
  </Scene>
</WatchFace>
`;
}

const manifest = (name) => `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="${APP}.watchfacepush.${name}" android:versionCode="${VERSION}" android:versionName="1.0.${VERSION}">
  <uses-sdk android:minSdkVersion="36" android:targetSdkVersion="36"/>
  <uses-feature android:name="android.hardware.type.watch"/>
  <application android:label="@string/name" android:hasCode="false">
    <property android:name="com.google.wear.watchface.format.version" android:value="4"/>
    <meta-data android:name="com.google.android.wearable.standalone" android:value="true"/>
  </application>
</manifest>
`;

// ── Files ────────────────────────────────────────────────────────────────────────────────────
/** Every file of a face except its manifest, by its path in res/. */
function resources(theme, kind) {
  const files = new Map();
  const put = (to, from) => files.set(to, readFileSync(join(ART, from)));
  const xml = (to, body) => files.set(to, Buffer.from(body));
  for (const s of kind ? [kind] : ['walk', 'work', 'read', 'game', 'sleep'])
    for (let i = 0; i < FRAMES[s][0]; i++) {
      const nn = String(i).padStart(2, '0');
      put(`drawable-nodpi/scene_${s}_${nn}.webp`, `scenes/${theme}-${s}-${nn}.webp`);
    }
  put('drawable-nodpi/ring.png', `parts/${theme}-ring.png`);
  put('drawable-nodpi/ride.png', `parts/${theme}-ride.png`);
  put('drawable-nodpi/ride_parked.png', `parts/${theme}-ride-parked.png`);
  put('drawable-nodpi/shoe.png', 'parts/shoe.png');
  put('drawable-nodpi/preview.png', `reference/${theme}-${kind || 'walk'}.png`);
  put(`font/${THEMES[theme].font}.ttf`, `fonts/${THEMES[theme].font.replaceAll('_', '-')}.ttf`);
  put(`font/${TEXT.font}.ttf`, `fonts/${TEXT.font.replaceAll('_', '-')}.ttf`);
  xml('raw/watchface.xml', watchface(theme, kind));
  xml('xml/watch_face_info.xml', '<?xml version="1.0" encoding="utf-8"?>\n<WatchFaceInfo><Preview value="@drawable/preview"/><Category value="CATEGORY_EMPTY"/><Editable value="false"/></WatchFaceInfo>\n');
  xml('values/strings.xml', `<?xml version="1.0" encoding="utf-8"?>\n<resources><string name="name">Round trip</string><string name="about">${THEMES[theme].name}${KIND_LABEL[kind]}</string><string name="plans">Plans</string><string name="next_plan">Next plan</string></resources>\n`);
  return files;
}
/** Changes when the face changes, not with the version: the phone only sends a face again when it did. */
function hashOf(files) {
  const h = createHash('sha256');
  for (const [name, body] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) h.update(name).update('\0').update(body);
  return h.digest('hex').slice(0, 16);
}

const run = async (cmd, args) => (await promisify(execFile)(cmd, args, { maxBuffer: 1 << 26 })).stdout;
const newest = (dir) => readdirSync(dir).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1);

async function tools() {
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
  if (!sdk) throw new Error('ANDROID_HOME is not set');
  const bin = join(sdk, 'build-tools', newest(join(sdk, 'build-tools')));
  const jar = process.env.WATCHFACE_VALIDATOR ?? join(OUT, `validator-push-cli-${VALIDATOR}.jar`);
  if (!existsSync(jar)) await run('curl', ['-fsSL', '--retry', '4', '-o', jar, VALIDATOR_URL]);
  return { bin: (name) => join(bin, name), platform: join(sdk, 'platforms/android-36/android.jar'), jar };
}

async function build(name, theme, kind, tool) {
  const dir = join(OUT, name);
  rmSync(dir, { recursive: true, force: true });
  const files = resources(theme, kind);
  for (const [to, body] of files) {
    mkdirSync(dirname(join(dir, 'res', to)), { recursive: true });
    writeFileSync(join(dir, 'res', to), body);
  }
  writeFileSync(join(dir, 'AndroidManifest.xml'), manifest(name));
  if (!tool) return null;
  const at = (f) => join(dir, f);
  await run(tool.bin('aapt2'), ['compile', '--dir', at('res'), '-o', at('res.zip')]);
  await run(tool.bin('aapt2'), ['link', '-I', tool.platform, '--manifest', at('AndroidManifest.xml'), '-o', at('unaligned.apk'), at('res.zip')]);
  await run(tool.bin('zipalign'), ['-f', '-p', '4', at('unaligned.apk'), at('aligned.apk')]);
  const apk = join(OUT, `${name}.apk`);
  await run(tool.bin('apksigner'), ['sign', '--ks', join(ROOT, 'android/keystore/watchface.jks'), '--ks-key-alias', 'watchface', '--ks-pass', 'env:WATCHFACE_KEY_PASSWORD', '--v4-signing-enabled', 'false', '--out', apk, at('aligned.apk')]);
  let said;
  try {
    said = await run('java', ['-jar', tool.jar, `--apk_path=${apk}`, `--package_name=${APP}`]);
  } catch (e) {
    throw new Error(`${name} did not pass Google's validator:\n${e.stdout ?? ''}${e.stderr ?? ''}`);
  }
  const token = /token:\s*(\S+)/i.exec(said)?.[1];
  if (!token) throw new Error(`${name} did not pass Google's validator:\n${said}`);
  return { name, theme, kind, file: `${name}.apk`, version: VERSION, hash: hashOf(files), token };
}

mkdirSync(OUT, { recursive: true });
const only = arg('only')?.split(',');
const tool = XML_ONLY ? null : await tools();
const queue = Object.keys(THEMES)
  .flatMap((theme) => WATCH_KINDS.map((kind) => [`${theme}${kind}`, theme, kind]))
  .filter(([name]) => !only || only.includes(name));
const faces = new Array(queue.length);
let next = 0;
/** A few at a time: the validator is a Java program with a big memory. */
const worker = async () => {
  while (next < queue.length) {
    const i = next++;
    const face = await build(...queue[i], tool);
    faces[i] = face;
    console.log(face ? `${face.name}: ok, ${Math.round(readFileSync(join(OUT, face.file)).length / 1024)} KB` : `${queue[i][0]}: written`);
  }
};
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, worker));
if (tool && !only) {
  rmSync(PHONE, { recursive: true, force: true });
  mkdirSync(PHONE, { recursive: true });
  for (const f of faces) cpSync(join(OUT, f.file), join(PHONE, f.file));
  writeFileSync(join(PHONE, 'faces.json'), `${JSON.stringify({ faces }, null, 2)}\n`);
  const first = faces.find((f) => f.name === DEFAULT_FACE);
  mkdirSync(join(WEAR, 'assets'), { recursive: true });
  mkdirSync(join(WEAR, 'res/values'), { recursive: true });
  cpSync(join(OUT, first.file), join(WEAR, 'assets/default_watchface.apk'));
  writeFileSync(
    join(WEAR, 'res/values/watchface_token.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<!-- Written by scripts/watch-faces.mjs. -->\n<resources>\n  <string name="default_wf_token" translatable="false">${first.token}</string>\n  <string name="default_wf_hash" translatable="false">${first.hash}</string>\n</resources>\n`,
  );
  console.log('In the phone app and the watch app.');
}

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
import { DAWN, ROAD, SCENES, SUNSET, WATCH_KINDS } from '../src/rules/watchHours.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ART = join(ROOT, 'art/watch');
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

// ── The look, per theme (design/new-look/watch/README.md) ────────────────────────────────────
/**
 * time: its size, as a share of the 68 of the design; words: the text's. ink: the ring; dark: words on a
 * bright picture; accent: the part of the day that has passed, and now with the wrist down.
 */
const THEMES = {
  vice: { name: 'Vice Nights', font: 'time_vice_sansita_swashed', text: 'text_vice_figtree_700', quiet: 'words_vice_600', time: 1, words: 1, ink: '#2A1145', dark: '#241433', accent: '#FFC08F' },
  skyline: { name: 'Skyline', font: 'time_skyline_bowlby_one', text: 'text_skyline_barlow_700', quiet: 'words_skyline_600', time: 0.8, words: 1.05, ink: '#0E1C38', dark: '#15233A', accent: '#FFCF4A' },
  firstlight: { name: 'First Light', font: 'time_firstlight_bodoni_moda', text: 'text_firstlight_jost_700', quiet: 'words_firstlight_600', time: 1.02, words: 1.05, ink: '#17262A', dark: '#1C2B2E', accent: '#F0C878' },
};
const LIGHT = '#FFF8F0';
const SUN = '#FFC23D';
const DOWN = { time: '#CFC9DE', plan: '#8F88A6', battery: '#7A7391', road: '#6D6684' };
const KIND_LABEL = { '': '', date: ', date day', movie: ', movie night', apart: ', movie night apart' };
/** Said in place of the date on a special day. */
const KIND_DATE = { date: 'Date day', movie: 'Movie night', apart: 'Movie night' };
/** Frames, frames a second and how often it plays when the wrist comes up: about ten seconds. */
const FRAMES = { walk: [42, 8, 2], date: [42, 8, 2], datenight: [42, 8, 2], work: [18, 3, 2], evening: [18, 3, 2], read: [18, 3, 2], game: [18, 3, 2], movie: [18, 3, 2], apart: [12, 3, 3], sleep: [12, 3, 3] };
const SCENES_OF = { '': ['walk', 'work', 'evening', 'read', 'game', 'sleep'], date: ['date', 'datenight'], movie: ['movie'], apart: ['apart'] };

// ── The time, as Watch Face Format reads it ──────────────────────────────────────────────────
const NIGHT = ROAD.to - 24;
/** 0 at the top, clockwise; while he sleeps: the end of the road, where it stands. */
const angleNow = `${ROAD.angle} + (clamp(([HOUR_0_23] < ${NIGHT} ? [HOUR_0_23] + 24 : ([HOUR_0_23] < ${ROAD.from} ? ${ROAD.to} : [HOUR_0_23])) + ([MINUTE] / 60.0), ${ROAD.from}, ${ROAD.to}) - ${ROAD.from}) * ${ROAD.sweep}.0 / ${ROAD.to - ROAD.from}.0`;
const during = ({ from, to }) => `[HOUR_0_23] >= ${from} && [HOUR_0_23] < ${to}`;
const weekend = '([DAY_OF_WEEK] == 1 || [DAY_OF_WEEK] == 7)';
/** After sunset (sunsetOn in watchHours.ts, worked out by the watch itself) or before dawn. */
const wave = (fn, n) => `${fn}([DAY_OF_YEAR] * ${(SUNSET.year * n).toFixed(7)})`;
const dark = `([HOUR_0_23] < ${DAWN} || ([HOUR_0_23] * 60 + [MINUTE]) >= (${SUNSET.at[0]} - ${-SUNSET.at[1]} * ${wave('cos', 1)} + ${SUNSET.at[2]} * ${wave('sin', 1)} + ${SUNSET.at[3]} * ${wave('cos', 2)} + ${SUNSET.at[4]} * ${wave('sin', 2)}))`;
/** What Ro does: by the clock on the everyday face, always the same on the others (§ 2). First match wins, the last is for the rest. */
const WHEN = {
  '': [
    ['sleep', during(SCENES.sleep)],
    ['walk', during(SCENES.walk)],
    ['read', `${weekend} && ${during(SCENES.read)}`],
    ['work', `!${weekend} && ${during(SCENES.work)} && !${dark}`],
    ['evening', `!${weekend} && ${during(SCENES.work)}`],
    ['game', null],
  ],
  date: [['datenight', dark], ['date', null]],
  movie: [['movie', null]],
  apart: [['apart', null]],
};
/** When the picture is bright, so the words on it have to be dark. Null: never. */
const BRIGHT_WHEN = {
  '': `(${during(SCENES.walk)}) || (${weekend} && ${during(SCENES.read)}) || (!${weekend} && ${during(SCENES.work)} && !${dark})`,
  date: `!${dark}`,
  movie: null,
  apart: null,
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const AMBIENT_OFF = '<Variant mode="AMBIENT" target="alpha" value="0"/>';
const AMBIENT_ON = '<Variant mode="AMBIENT" target="alpha" value="255"/>';
const n1 = (x) => String(Math.round(x * 10) / 10);

/** A box for one line of text round `mid`, the middle of the line. */
const box = (mid, size, { x = 0, w = 450 } = {}) => `x="${x}" y="${Math.round(mid - Math.ceil(size * 1.6) / 2)}" width="${w}" height="${Math.ceil(size * 1.6)}"`;
const text = (name, at, font, size, colour, body, align = 'CENTER') => `
    <PartText name="${name}" ${at}>
      <Text align="${align}" ellipsis="TRUE" maxLines="1"><Font family="${font}" size="${n1(size)}" color="${colour}">${body}</Font></Text>
    </PartText>`;
const template = (format, ...values) => `<Template>${format}${values.map((v) => `<Parameter expression="${esc(v)}"/>`).join('')}</Template>`;
const clock = (t, size, mid, colour) => `
    <DigitalClock ${box(mid, size)}>
      <TimeText x="0" y="0" width="450" height="${Math.ceil(size * 1.6)}" align="CENTER" format="hh:mm" hourFormat="SYNC_TO_DEVICE">
        <Font family="${t.font}" size="${n1(size)}" color="${colour}"/>
      </TimeText>
    </DigitalClock>`;
/** Where the lines sit: date, time and next plan under each other from 50 on; with the wrist down from 158 on. */
function lines(t) {
  const [date, time, plan] = [19 * t.words, 68 * t.time, 20.5 * t.words];
  const [timeDown, planDown] = [86 * t.time, 24 * t.words];
  return {
    date: [date, 50 + date * 0.65],
    time: [time, 52 + date * 1.3 + time / 2],
    plan: [plan, 59 + date * 1.3 + time + plan * 0.65],
    timeDown: [timeDown, 158 + timeDown * 0.56],
    planDown: [planDown, 170 + timeDown * 1.12 + planDown * 0.65],
  };
}
/** Words for the picture behind them: dark on a bright one, light on the others. */
function onPicture(theme, kind, body, w = 450, h = 450) {
  const group = (name, colour) => `<Group name="${name}" x="0" y="0" width="${w}" height="${h}">${body(colour)}
        </Group>`;
  if (!BRIGHT_WHEN[kind]) return group('light words', LIGHT);
  return `
      <Condition>
        <Expressions><Expression name="bright"><![CDATA[${BRIGHT_WHEN[kind]}]]></Expression></Expressions>
        <Compare expression="bright">${group('dark words', THEMES[theme].dark)}</Compare>
        <Default>${group('light words', LIGHT)}</Default>
      </Condition>`;
}

/** Turns with the road: what is inside sits at the top, at 225,20. The box is larger so nothing is cut off. */
const onRoad = (name, body) => `
    <Group name="${name}" x="-75" y="-75" width="600" height="600" pivotX="0.5" pivotY="0.5" angle="0">
      <Transform target="angle" value="${esc(angleNow)}"/>${body}
    </Group>`;
/** An arc along the road from its start to now. `from` and `more`: degrees to begin and end earlier or later. */
const passed = (r, stroke, { from = 0, more = 0 } = {}) => `
        <Arc centerX="225" centerY="225" width="${2 * r}" height="${2 * r}" startAngle="${(ROAD.angle - from).toFixed(3)}" endAngle="${(ROAD.angle - from).toFixed(3)}" direction="CLOCKWISE">
          <Transform target="endAngle" value="${esc(more ? `${angleNow} + ${more.toFixed(3)}` : angleNow)}"/>
          ${stroke}
        </Arc>`;
const draw = (name, body, alpha = 255) => `
      <PartDraw name="${name}" x="0" y="0" width="450" height="450"${alpha === 255 ? '' : ` alpha="${alpha}"`}>${body}
      </PartDraw>`;
const disc = (x, y, r, colour) => `
        <Ellipse x="${n1(x - r)}" y="${n1(y - r)}" width="${2 * r}" height="${2 * r}"><Fill color="${colour}"/></Ellipse>`;
/** Marks across the road, one every `hours`: an arc in dashes as thin as a mark. */
function marks(hours, inner, width, colour) {
  const r = (inner + 221) / 2;
  const every = ((hours * ROAD.sweep) / (ROAD.to - ROAD.from)) * (Math.PI / 180) * r;
  const half = (width / 2 / r) * (180 / Math.PI);
  return passed(r, `<Stroke color="${colour}" thickness="${221 - inner}" dashIntervals="${width} ${(every - width).toFixed(4)}" cap="BUTT"/>`, { from: half, more: half });
}
/** What has passed of the day: the road behind the car, the thread behind the spider, the marks behind the marker. */
function behind(theme) {
  const t = THEMES[theme];
  const [sx, sy] = [ROAD.angle].map((a) => (a * Math.PI) / 180).flatMap((a) => [225 + 205 * Math.sin(a), 225 - 205 * Math.cos(a)]);
  const sun = draw('sun', disc(sx, sy, 12.5, t.ink) + disc(sx, sy, 9.5, SUN));
  if (theme === 'firstlight') return draw('passed', marks(0.25, 213, 2.2, t.accent) + marks(1, 205, 3.8, t.accent)) + sun;
  const line = draw('passed', passed(205, `<Stroke color="${t.accent}" thickness="${theme === 'vice' ? 10 : 5}" cap="ROUND"/>`));
  return theme === 'vice' ? `${line}${draw('dashes', passed(205, '<Stroke color="#FFF8EE" thickness="2.6" dashIntervals="11 11" cap="BUTT"/>'), 230)}${sun}` : line + sun;
}

const animation = (scene) => {
  const [frames, rate, loops] = FRAMES[scene];
  const list = Array.from({ length: frames }, (_, i) => `<Image resource="scene_${scene}_${String(i).padStart(2, '0')}"/>`);
  return `<PartAnimatedImage name="${scene}" x="0" y="0" width="450" height="450">
          <AnimationController play="ON_VISIBLE TAP" loopCount="${loops}" resumePlayBack="FALSE" beforePlaying="FIRST_FRAME" afterPlaying="FIRST_FRAME"/>
          <SequenceImages frameRate="${rate}" loopCount="1" thumbnail="scene_${scene}_00">${list.join('')}</SequenceImages>
        </PartAnimatedImage>`;
};
function scene(kind) {
  const when = WHEN[kind].slice(0, -1);
  const [rest] = WHEN[kind].at(-1);
  if (!when.length) return `
      ${animation(rest)}`;
  return `
      <Condition>
        <Expressions>${when.map(([name, is]) => `<Expression name="${name}"><![CDATA[${is}]]></Expression>`).join('')}</Expressions>${when.map(([name]) => `
        <Compare expression="${name}">${animation(name)}</Compare>`).join('')}
        <Default>${animation(rest)}</Default>
      </Condition>`;
}

const source = (service, type) => `<DefaultProviderPolicy defaultSystemProvider="EMPTY" defaultSystemProviderType="EMPTY" primaryProvider="${APP}/${APP}.wear.${service}" primaryProviderType="${type}"/>`;
/** The next plan is this wide at most (Sources.kt measures the same), and this tall for a finger. */
const PLAN = { w: 300, h: 50 };

/** The plan, and on the everyday face "4 left" after it (the title, when there is one). */
function planLine(theme, kind) {
  const t = THEMES[theme];
  const [size] = lines(t).plan;
  const at = box(PLAN.h / 2, size, { w: PLAN.w });
  return onPicture(theme, kind, (colour) => {
    const alone = text('next', at, t.text, size, colour, template('%s', '[COMPLICATION.TEXT]'));
    if (kind) return alone;
    return `
        <Condition>
          <Expressions><Expression name="left"><![CDATA[[COMPLICATION.TITLE] != null]]></Expression></Expressions>
          <Compare expression="left">${text('next and left', at, t.text, size, colour, template('%s, %s', '[COMPLICATION.TEXT]', '[COMPLICATION.TITLE]'))}</Compare>
          <Default>${alone}</Default>
        </Condition>`;
  }, PLAN.w, PLAN.h);
}

/** The shoe and the steps stay in the middle together, however many digits there are. */
function steps(t) {
  const size = 20 * t.words;
  const total = (digits) => 28 + size * (0.6 * digits + (digits > 3 ? 0.25 : 0));
  const x = (digits) => n1(225 - total(digits) / 2);
  const by = `[STEP_COUNT] >= 10000 ? ${x(5)} : ([STEP_COUNT] >= 1000 ? ${x(4)} : ([STEP_COUNT] >= 100 ? ${x(3)} : ([STEP_COUNT] >= 10 ? ${x(2)} : ${x(1)})))`;
  const mid = 436 - size * 0.65;
  return `
      <Group name="steps" x="186" y="${Math.round(mid - 20)}" width="140" height="40">
        <Transform target="x" value="${esc(by)}"/>
        <PartImage name="shoe" x="0" y="9" width="22" height="22"><Image resource="shoe"/></PartImage>${text('step count', box(20, size, { x: 28, w: 110 }), t.text, size, LIGHT, template('%s', 'numberFormat("#,###", [STEP_COUNT])'), 'START')}
      </Group>`;
}

function watchface(theme, kind) {
  const t = THEMES[theme];
  const at = lines(t);
  const [planSize, planMid] = at.planDown;
  // With the wrist down: under the scene, so a tap on Ro never lands on it.
  const slotDown = `
    <ComplicationSlot slotId="3" name="next plan, wrist down" displayName="next_plan" supportedTypes="SHORT_TEXT EMPTY" isCustomizable="FALSE" x="65" y="${Math.round(planMid - 20)}" width="320" height="40">
      ${source('NextPlanSource', 'SHORT_TEXT')}
      <BoundingBox x="0" y="0" width="320" height="40"/>
      <Complication type="SHORT_TEXT"><Group name="words" x="0" y="0" width="320" height="40" alpha="0">${AMBIENT_ON}${text('next', box(20, planSize, { w: 320 }), t.quiet, planSize, DOWN.plan, template('%s', '[COMPLICATION.TEXT]'))}</Group></Complication>
      <Complication type="EMPTY"/>
    </ComplicationSlot>`;
  // The watch cuts the picture off at this shape: the road (measured from its outer edge), and not a full circle (that counts as nothing). A box would take the taps on the plan line.
  const slotDots = `
    <ComplicationSlot slotId="1" name="plans" displayName="plans" supportedTypes="SMALL_IMAGE EMPTY" isCustomizable="FALSE" x="0" y="0" width="450" height="450">
      ${source('DotsSource', 'SMALL_IMAGE')}
      <BoundingArc centerX="225" centerY="225" width="450" height="450" thickness="42" startAngle="${ROAD.angle - 12}" endAngle="${ROAD.angle + ROAD.sweep + 12}"/>
      <Complication type="SMALL_IMAGE">
        <PartImage name="dots" x="0" y="0" width="450" height="450">${AMBIENT_OFF}<Image resource="[COMPLICATION.SMALL_IMAGE]"/></PartImage>
        <PartImage name="dots, wrist down" x="0" y="0" width="450" height="450" alpha="0">${AMBIENT_ON}<Image resource="[COMPLICATION.SMALL_IMAGE_AMBIENT]"/></PartImage>
      </Complication>
      <Complication type="EMPTY"/>
    </ComplicationSlot>`;
  const slotNext = `
    <ComplicationSlot slotId="2" name="next plan" displayName="next_plan" supportedTypes="LONG_TEXT EMPTY" isCustomizable="FALSE" x="${225 - PLAN.w / 2}" y="${Math.round(at.plan[1] - PLAN.h / 2)}" width="${PLAN.w}" height="${PLAN.h}">${AMBIENT_OFF}
      ${source('NextPlanSource', 'LONG_TEXT')}
      <BoundingBox x="0" y="0" width="${PLAN.w}" height="${PLAN.h}"/>
      <Complication type="LONG_TEXT">${planLine(theme, kind)}</Complication>
      <Complication type="EMPTY"/>
    </ComplicationSlot>`;
  const date = KIND_DATE[kind] ?? template('%s %d %s', '[DAY_OF_WEEK_S]', '[DAY]', '[MONTH_S]');
  const battery = 20 * t.words;
  const batteryMid = 416 - battery * 0.65;
  return `<?xml version="1.0" encoding="utf-8"?>
<!-- Made by scripts/watch-faces.mjs. Change it there. -->
<WatchFace width="450" height="450" clipShape="CIRCLE">
  <Metadata key="CLOCK_TYPE" value="DIGITAL"/>
  <Metadata key="PREVIEW_TIME" value="11:52:00"/>
  <Scene backgroundColor="#000000">${slotDown}
    <Group name="day" x="0" y="0" width="450" height="450">${AMBIENT_OFF}${scene(kind)}
      <PartImage name="road" x="0" y="0" width="450" height="450"><Image resource="ring"/></PartImage>${behind(theme)}
    </Group>
    <Group name="wrist down" x="0" y="0" width="450" height="450" alpha="0">${AMBIENT_ON}
      <PartDraw name="road" x="0" y="0" width="450" height="450">
        <Arc centerX="225" centerY="225" width="410" height="410" startAngle="${ROAD.angle}" endAngle="${ROAD.angle + ROAD.sweep}" direction="CLOCKWISE">
          <Stroke color="${DOWN.road}" thickness="2.4" dashIntervals="3 12" cap="BUTT"/>
        </Arc>
      </PartDraw>${clock(t, ...at.timeDown, DOWN.time)}
      <PartImage name="battery" x="190" y="${Math.round(batteryMid - 12)}" width="24" height="24"><Image resource="battery"/></PartImage>${text('battery percent', box(batteryMid, battery, { x: 222, w: 80 }), t.quiet, battery, DOWN.battery, template('%s%s', '[BATTERY_PERCENT]', '"%"'), 'START')}
    </Group>${slotDots}
    <Group name="now" x="0" y="0" width="450" height="450">${AMBIENT_OFF}${onRoad('car', `
      <PartImage name="ride" x="255" y="5" width="90" height="135" pivotX="0.5" pivotY="0.66667" angle="90"><Image resource="ride"/></PartImage>`)}${onPicture(theme, kind, (colour) => `${text('date', box(at.date[1], at.date[0]), t.text, at.date[0], colour, date)}${clock(t, ...at.time, colour)}`)}${steps(t)}
    </Group>
    <Group name="now, wrist down" x="0" y="0" width="450" height="450" alpha="0">${AMBIENT_ON}${onRoad('dot', `
      <PartDraw name="now" x="293" y="88" width="14" height="14" alpha="217"><Ellipse x="0" y="0" width="14" height="14"><Fill color="${t.accent}"/></Ellipse></PartDraw>`)}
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
  for (const s of SCENES_OF[kind])
    for (let i = 0; i < FRAMES[s][0]; i++) {
      const nn = String(i).padStart(2, '0');
      put(`drawable-nodpi/scene_${s}_${nn}.webp`, `scenes/${theme}-${s}-${nn}.webp`);
    }
  put('drawable-nodpi/ring.png', `parts/${theme}-ring.png`);
  put('drawable-nodpi/ride.png', `parts/${theme}-ride.png`);
  for (const part of ['shoe', 'battery']) put(`drawable-nodpi/${part}.png`, `parts/${part}.png`);
  put('drawable-nodpi/preview.webp', `preview/${theme}${kind}.webp`);
  for (const f of [THEMES[theme].font, THEMES[theme].text, THEMES[theme].quiet]) put(`font/${f}.ttf`, `fonts/${f.replaceAll('_', '-')}.ttf`);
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

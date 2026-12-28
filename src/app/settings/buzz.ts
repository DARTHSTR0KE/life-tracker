// "Buzz my watch now" (docs/FEATURE-ROUND-3.md § 13): a test that goes the same way as a real question.
import { BECAUSE, THEN, whyOf } from '../../content/watchWords';
import { liveDevice, wake } from '../../data/live';
import { liveStatus } from '../../platform/live';
import { testWatch, watchStatus } from '../../platform/watch';

/** wait: not known (yet). */
export interface BuzzLine {
  label: string;
  /** What to do when it is not so. */
  todo: string;
  state: 'wait' | 'ok' | 'no';
}
const LINES: Omit<BuzzLine, 'state'>[] = [
  { label: 'The watch is near', todo: 'Bring it closer, or open Galaxy Wearable.' },
  { label: 'The watch app is new enough', todo: 'Put it on from the laptop, like the first time.' },
  { label: 'The watch may buzz', todo: '' },
  { label: 'It buzzed', todo: '' },
  { label: 'The phone hears the laptop', todo: 'It works while the app is open.' },
];
const [NEAR, APP, MAY, BUZZED, HEARS] = [0, 1, 2, 3, 4];
/** How long a message from Firebase may take, and how often to look. */
const HEAR_MS = 20_000;
const LOOK_MS = 500;

/** A message to this very phone, through Google and back. */
async function hears(pause: (ms: number) => Promise<void>): Promise<boolean> {
  const before = await liveStatus();
  const device = await liveDevice();
  if (!before.set || !device) return false;
  const woke = await wake({ device, test: true });
  if (!woke?.sent) return false;
  for (let t = 0; t < HEAR_MS; t += LOOK_MS) {
    if ((await liveStatus()).heardAt > before.heardAt) return true;
    await pause(LOOK_MS);
  }
  return false;
}

/** Calls `tell` with all five lines each time one is known. */
export async function buzzMyWatch(tell: (lines: BuzzLine[]) => void, pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))): Promise<BuzzLine[]> {
  let lines: BuzzLine[] = LINES.map((l) => ({ ...l, state: 'wait' }));
  const say = (i: number, ok: boolean, todo?: string) => tell((lines = lines.map((l, k) => (k === i ? { ...l, state: ok ? 'ok' : 'no', todo: todo ?? l.todo } : l))));
  tell(lines);
  const watch = async () => {
    const s = await watchStatus();
    say(NEAR, s.near);
    if (!s.near) return;
    say(APP, s.app && !s.old);
    if (!s.app || s.old) return;
    const why = whyOf(await testWatch());
    if (why === 'none' || why === 'far') return say(BUZZED, false, `${BECAUSE[why]} ${THEN[why]}`);
    say(MAY, why === null, why ? `${BECAUSE[why]} ${THEN[why]}` : undefined);
    say(BUZZED, why === null, 'So the phone rang.');
  };
  await Promise.all([watch(), hears(pause).then((ok) => say(HEARS, ok))]);
  return lines;
}

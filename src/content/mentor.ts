// What the mentor says (docs/FEATURE-NEW-LOOK.md § 8): his own words in each world, and the words that
// are the same everywhere. Fixed sentences; the rules are in rules/mentor.ts.
import type { Enough, Wait } from '../rules/mentor';
import type { IconName } from '../components/Icon';
import type { SlipEasier, SlipReason } from '../rules/slips';
import type { ThemeId } from '../theme/vocabulary';
import { spelled } from '../rules/words';

type PerWorld<T = string> = Record<ThemeId, T>;

export const SAY = {
  hello: { vice: 'Morning, Ro. What’s the big one today?', skyline: 'Morning, Ro. What are we testing today?', firstlight: 'Good morning, Ro. What has to be done today?' },
  /** Later in the day it is no morning any more. */
  helloLater: { vice: 'What’s the big one now?', skyline: 'What are we testing now?', firstlight: 'What has to be done now?' },
  put: { vice: 'Put it all on the table. No sorting yet.', skyline: 'Hand it all to the robots. No sorting yet.', firstlight: 'Write it all down. No sorting yet.' },
  enough: { vice: 'What counts as a win today?', skyline: 'When do we call it a success?', firstlight: 'What is enough for today?' },
  stuck: { vice: 'What’s blocking the shot?', skyline: 'Which part isn’t working?', firstlight: 'What is in the way?' },
  came: { vice: 'Go. The table will wait. When do I bring it back?', skyline: 'Go. A robot will hold it. When do I bring it back?', firstlight: 'Go. I have stopped the clock. When shall I bring it back?' },
  slip: { vice: 'So the plan changed. They do. What still fits?', skyline: 'That test went another way. Good, now we know. What still fits?', firstlight: 'The plan has changed, so we adjust. What still fits?' },
  done: { vice: 'Clean. That one is off the table.', skyline: 'It works! That one is finished.', firstlight: 'Done. Good work.' },
  rest: { vice: 'Step outside for a bit.', skyline: 'Let it cool down.', firstlight: 'At ease.' },
  night: { vice: 'That’s the last game. What got done?', skyline: 'Enough for tonight. What got done?', firstlight: 'End of the day. What got done?' },
} as const satisfies Record<string, PerWorld>;

const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
export const quickSays = (world: ThemeId, n: number): string =>
  n > 1
    ? { vice: `${COUNT[n] ?? n} easy shots here, two minutes each. Shall we take them first?`, skyline: `${COUNT[n] ?? n} small ones, two minutes each. Shall we send those off first?`, firstlight: `${COUNT[n] ?? n} of these take two minutes. Shall we clear them first?` }[world]
    : { vice: 'An easy shot, two minutes. Shall we take it now?', skyline: 'A small one, two minutes. Shall we send it off now?', firstlight: 'This one takes two minutes. Shall we do it now?' }[world];
export const oneSays = (world: ThemeId, t: string): string => ({ vice: `Shall we open with ${t}?`, skyline: `Shall we try ${t} first?`, firstlight: `Shall we begin with ${t}?` })[world];

/** Sunday, five minutes [147]. */
export const weekSays = (world: ThemeId, n: number): string =>
  ({ vice: `${spelled(n)} things slipped this week. Want to look at why?`, skyline: `${spelled(n)} tests didn’t run this week. Shall we find out why?`, firstlight: `${spelled(n)} things didn’t happen this week. Shall we see why?` })[world];
export const NO_BLAME = 'No blame. It is only so that next week is easier.';
/** The same in two short lines: on the card, and as a note on the phone. */
export const weekShort = (n: number): string => `${spelled(n)} things slipped this week`;

/** "What happens if this waits till tomorrow?" */
export const WAITS: readonly { code: Wait; icon: IconName; words: string }[] = [
  { code: 'stuck', icon: 'friends', words: 'Someone is stuck' },
  { code: 'costs', icon: 'coins', words: 'It costs me something' },
  { code: 'matters', icon: 'us', words: 'Nobody notices, but I care' },
  { code: 'nothing', icon: 'cloud', words: 'Nothing happens' },
];
export const FINISH: readonly { code: Enough; icon: IconName; words: string; short: string }[] = [
  { code: 'rough', icon: 'edit', words: 'A rough version, only for me', short: 'a rough version' },
  { code: 'part', icon: 'tick', words: 'One part, finished', short: 'one part, finished' },
  { code: 'send', icon: 'send', words: 'Ready to send', short: 'ready to send' },
];
export const finishOf = (e: Enough): string => FINISH.find((f) => f.code === e)!.short;

/** How a title is said in a sentence: “Annual report”, without what comes after the comma, not too long. */
export function said(title: string): string {
  let t = title.trim().replace(/[.?!]+$/, '');
  const comma = t.search(/[,;:(]/);
  if (comma >= 6) t = t.slice(0, comma).trim();
  if (t.length > 34) t = `${t.slice(0, 32).replace(/\s+\S*$/, '')}…`;
  return `“${t}”`;
}

/** The same at the start of a sentence, or as a title of its own. */
export const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** What today's part was, once it is finished. */
export const partSays = (e: Enough | null): string => `${cap1(finishOf(e ?? 'part'))}. Tomorrow it gets one round to finish it.`;
/** Where he may ask, in one line. */
export function askWhere(a: { on: boolean; laptop: boolean; watch: boolean; phone: boolean }): string {
  const on = !a.on ? [] : [a.laptop && 'your laptop', a.watch && 'your watch', !a.laptop && !a.watch && a.phone && 'your phone'].filter(Boolean);
  return on.length ? `I’ll ask on ${on.join(' and ')}. Go.` : 'It waits here for you. Go.';
}

/** The small part of something too big, the ten-minute race, the bad version, the last clear line. */
export type Stuck = 'big' | 'bore' | 'good' | 'lost';
export const STUCK: readonly { code: Stuck; icon: IconName; words: string }[] = [
  { code: 'big', icon: 'stack', words: 'It’s too big' },
  { code: 'bore', icon: 'meh', words: 'It’s boring' },
  { code: 'good', icon: 'eye', words: 'It’s not good enough' },
  { code: 'lost', icon: 'way', words: 'I’ve lost the thread' },
];
export const WAY_OUT: Record<Stuck, { say: string; sub: string; go: string; min: number; doing: string }> = {
  big: { say: 'What is the smallest part of it?', sub: 'Ten minutes on that, nothing else.', go: 'Start, 10 min', min: 10, doing: '' },
  bore: { say: 'How much can you get rid of in ten minutes?', sub: 'Loud music, one sprint. Then you may stop.', go: 'Race, 10 min', min: 10, doing: 'A race against the clock' },
  good: { say: 'Who will see this version?', sub: 'Only you. So make a bad one on purpose. Fixing it is easier than starting it.', go: 'A bad version, 10 min', min: 10, doing: 'A bad version, on purpose' },
  lost: { say: 'Where did it last make sense?', sub: 'Go back to that line and read from there. Two minutes.', go: 'Start, 2 min', min: 2, doing: 'Just getting back in' },
};
export const SMALL_PARTS = ['The first line', 'One small piece', 'The easy bit'];
/** For a call: what he wants to say, when no steps are written down. */
export const CALL_PARTS = ['Say what I need', 'Ask when', 'Ask who'];
/** The last bit, when no steps are left. */
export const lastBits = (who: string | null): string[] => ['Read it once', 'Fix one thing', who ? `Send it to ${who}` : 'Send it'];

/* ---- Closing the day, and why something slipped (docs/FEATURE-WHY-THINGS-SLIP.md § 1). ---- */
export const WHY_ICONS: Record<SlipReason, IconName> = { too_big: 'stack', no_start: 'ask', came_up: 'bolt', longer: 'glass', forgot: 'bell_off', no_mood: 'hand' };
export const EASIER_ICONS: Record<SlipEasier, IconName> = { smaller: 'stairs', more_time: 'clock', ask_first: 'chat' };

export interface Lesson {
  say: string;
  sub: string;
}
/** What the app makes of his answer. `t`: the task as said in a sentence; `was`, `now`: how long it counts. */
export function lessonOf(a: { reason: SlipReason; easier: SlipEasier | null; who?: string | null }, i: { t: string; was: string; now: string }): Lesson {
  if (a.easier === 'ask_first') return a.who ? { say: `Then start with ${a.who}.`, sub: `That is two minutes. It comes before ${i.t}.` } : { say: 'Good to know.', sub: `Next time, ask someone before you start ${i.t}.` };
  if (a.reason === 'longer' || a.easier === 'more_time') return { say: 'Then my number was wrong, not you.', sub: `Next time I count ${i.now} for ${i.t}, not ${i.was}.` };
  if (a.reason === 'too_big' || a.reason === 'no_start' || a.easier === 'smaller') return { say: 'Then we start smaller.', sub: `Next time I ask for the first small piece of ${i.t} before the clock starts.` };
  if (a.reason === 'came_up') return { say: 'Did I get to hold it for you?', sub: 'Press “Something came up” next time, even for a minute. Then it has a time to come back.' };
  if (a.reason === 'no_mood') return { say: 'Was the first step too big?', sub: `Tomorrow ${i.t} starts with ten minutes on the smallest part.` };
  return { say: 'Then I was too quiet.', sub: 'Tomorrow I ask once more, an hour after lunch.' };
}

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
  done: { vice: 'Clean. That one is off the table.', skyline: 'It works. That one is finished.', firstlight: 'Done. Good work.' },
  /** When a round is over. */
  round: { vice: 'How’s it going, Ro?', skyline: 'Progress check. How is it going?', firstlight: 'How are we getting on?' },
  rest: { vice: 'Step outside for a bit.', skyline: 'Let it cool down.', firstlight: 'At ease.' },
  /** The ten minutes are over. */
  rested: { vice: 'Break’s over when you say so.', skyline: 'Restart whenever you like.', firstlight: 'At ease. Back when you are ready.' },
  /** Today's part is finished, all of it isn't. */
  part: { vice: 'Good enough for today. The rest is tomorrow’s game.', skyline: 'One part works. The rest tomorrow.', firstlight: 'That part is done. The rest can wait until tomorrow.' },
  empty: { vice: 'Empty table. Enjoy it.', skyline: 'Nothing scheduled. An experiment in doing nothing.', firstlight: 'Nothing on the list. How civilised.' },
  twoBig: { vice: 'Two big ones. That’s a day.', skyline: 'Two for two. We stop while it works.', firstlight: 'Two done. That is a day’s work.' },
  night: { vice: 'That’s the last game. What got done?', skyline: 'Enough for tonight. What got done?', firstlight: 'End of the day. What got done?' },
} as const satisfies Record<string, PerWorld>;

const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
export const quickSays = (world: ThemeId, n: number): string =>
  n > 1
    ? { vice: `${COUNT[n] ?? n} easy shots here, two minutes each. Shall we take them first?`, skyline: `${COUNT[n] ?? n} small ones, two minutes each. Shall we send those off first?`, firstlight: `${COUNT[n] ?? n} of these take two minutes. Shall we clear them first?` }[world]
    : { vice: 'An easy shot, two minutes. Shall we take it now?', skyline: 'A small one, two minutes. Shall we send it off now?', firstlight: 'This one takes two minutes. Shall we do it now?' }[world];
/** More than an hour in one go: `t` is "1 h 10". */
export const longSays = (world: ThemeId, t: string): string =>
  ({ vice: `That’s ${t} straight. Up you get, ten minutes.`, skyline: `${t} in one go. Your brain needs water.`, firstlight: `${t} without a pause. Ten minutes off, please.` })[world];
/** Back after "Something came up". */
export const backSays = (world: ThemeId, t: string): string => ({ vice: `Ready to pick ${t} up again?`, skyline: `${t} is still running. Back to it?`, firstlight: `${t} is still with me. Shall we?` })[world];
export const oneSays = (world: ThemeId, t: string): string => ({ vice: `Shall we open with ${t}?`, skyline: `Shall we try ${t} first?`, firstlight: `Shall we begin with ${t}?` })[world];

/** Sunday, five minutes [147]. */
export const weekSays = (world: ThemeId, n: number): string =>
  ({ vice: `${spelled(n)} things slipped this week. Want to look at why?`, skyline: `${spelled(n)} tests didn’t run this week. Shall we find out why?`, firstlight: `${spelled(n)} things did not happen this week. Shall we see why?` })[world];
export const NO_BLAME = 'No blame. It is only so that next week is easier.';
/** The same in two short lines: on the card, and as a note on the phone. */
export const weekShort = (n: number): string => `${spelled(n)} things slipped this week`;

/** "What happens if this waits till tomorrow?" */
export const WAITS: readonly { code: Wait; icon: IconName; words: string }[] = [
  { code: 'stuck', icon: 'friends', words: 'Someone is stuck' },
  { code: 'costs', icon: 'coins', words: 'It costs me something' },
  { code: 'matters', icon: 'star', words: 'Nobody notices, but I care' },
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
interface WayOut {
  say: PerWorld;
  /** Under it: the same everywhere, but the Colonel has said it already. */
  sub: string;
  not?: ThemeId;
  go: string;
  min: number;
  doing: string;
}
const WAYS: Record<Stuck, WayOut> = {
  big: {
    say: { vice: 'What’s the easiest shot on the table?', skyline: 'Which piece can you test on its own?', firstlight: 'What is the smallest part of it?' },
    sub: 'Ten minutes on that, nothing else.', go: 'Start, 10 min', min: 10, doing: '',
  },
  bore: {
    say: { vice: 'Loud music, ten minutes, clear what you can.', skyline: 'How much fits into ten minutes? Guess first.', firstlight: 'Dull, yes. Ten minutes at full speed, then you may stop.' },
    sub: 'Then you may stop.', not: 'firstlight', go: 'Race, 10 min', min: 10, doing: 'A race against the clock',
  },
  good: {
    say: { vice: 'Play a bad one on purpose. Nobody’s watching.', skyline: 'Version one is meant to be bad. Make a bad one.', firstlight: 'Write a poor one first. Mending is easier than starting.' },
    sub: 'Only you will see it.', go: 'Make a bad one, 10 min', min: 10, doing: 'A bad version, on purpose',
  },
  lost: {
    say: { vice: 'Where did you last have it?', skyline: 'What was the last step that worked?', firstlight: 'Where did it last make sense?' },
    sub: 'Go back there and read on. Two minutes.', go: 'Start, 2 min', min: 2, doing: 'Just getting back in',
  },
};
export function wayOut(world: ThemeId, why: Stuck): { say: string; sub: string; go: string; min: number; doing: string } {
  const { say, sub, not, ...rest } = WAYS[why];
  return { ...rest, say: say[world], sub: not === world ? '' : sub };
}
/** Said on the clock while he only gets back in. */
export const GETTING_IN = WAYS.lost.doing;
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
type Why = 'longer' | 'too_big' | 'came_up' | 'no_mood' | 'forgot';
const SLIPPED: Record<Why, PerWorld> = {
  longer: { vice: 'So I counted wrong, not you.', skyline: 'Then my estimate was off, not you.', firstlight: 'Then I misjudged it, not you.' },
  too_big: { vice: 'Then we take an easier shot first.', skyline: 'Then we test a smaller piece first.', firstlight: 'Then we begin with less.' },
  came_up: { vice: 'It happens. Did I get to hold it?', skyline: 'Interruptions are data too. Did I get to hold it?', firstlight: 'These things happen. Did you leave it with me?' },
  no_mood: { vice: 'Fair enough. Was the first step too big?', skyline: 'Was the first step too big?', firstlight: 'That happens. Was the first step too large?' },
  forgot: { vice: 'Then I was too quiet.', skyline: 'Then my reminder didn’t work, not you.', firstlight: 'Then I ought to have spoken up.' },
};
/** What the mentor makes of his answer. `t`: the task as said in a sentence; `was`, `now`: how long it counts. */
export function lessonOf(world: ThemeId, a: { reason: SlipReason; easier: SlipEasier | null; who?: string | null }, i: { t: string; was: string; now: string }): Lesson {
  if (a.easier === 'ask_first') return a.who ? { say: `Then start with ${a.who}.`, sub: `That is two minutes. It comes before ${i.t}.` } : { say: 'Good to know.', sub: `Next time, ask someone before you start ${i.t}.` };
  const of = (why: Why, sub: string): Lesson => ({ say: SLIPPED[why][world], sub });
  if (a.reason === 'longer' || a.easier === 'more_time') return of('longer', `Next time I count ${i.now} for ${i.t}, not ${i.was}.`);
  if (a.reason === 'too_big' || a.reason === 'no_start' || a.easier === 'smaller') return of('too_big', `Next time I ask for the first small piece of ${i.t} before the clock starts.`);
  if (a.reason === 'came_up') return of('came_up', 'Press “Something came up” next time, even for a minute. Then it has a time to come back.');
  if (a.reason === 'no_mood') return of('no_mood', `Tomorrow ${i.t} starts with ten minutes on the smallest part.`);
  return of('forgot', 'Tomorrow I ask once more, an hour after lunch.');
}

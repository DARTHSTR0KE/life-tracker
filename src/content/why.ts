// What the talk about the week says, by reason (docs/FEATURE-WHY-THINGS-SLIP.md § 2). Plain sentences
// that never say failed, late or should have.
import type { IconName } from '../components/Icon';
import type { SlipReason } from '../rules/slips';
import type { IdeaCode } from '../rules/tries';

interface ReasonWords {
  /** "Mostly, they were too big" */
  mostly: string;
  /** "Every time, it was too big", and "Slipped because it was too big" */
  it: string;
  /** Under the bars, and in the list of a week. */
  short: string;
}
export const REASON: Record<SlipReason, ReasonWords> = {
  too_big: { mostly: 'they were too big', it: 'it was too big', short: 'Too big' },
  no_start: { mostly: 'it was hard to start', it: 'it was hard to start', short: 'No clear start' },
  came_up: { mostly: 'something came up', it: 'something came up', short: 'Came up' },
  longer: { mostly: 'they took longer', it: 'it took longer', short: 'Took longer' },
  forgot: { mostly: 'they slipped your mind', it: 'it slipped your mind', short: 'Forgot' },
  no_mood: { mostly: 'you didn’t feel like it', it: 'you didn’t feel like it', short: 'No mood' },
};
/** The order they are stacked in, from the ground up; it never changes, whatever the numbers are. */
export const STACK: readonly SlipReason[] = ['too_big', 'came_up', 'forgot', 'no_mood', 'no_start', 'longer'];

/** null: "2", written as a number, or whatever stands in its place. */
export const IDEA_ICONS: Record<IdeaCode, IconName | null> = {
  cut: 'cut', big_early: 'today', two_big: null,
  first_step: 'stairs', two_min: 'timer', ask_who: 'chat',
  more_room: 'glass', own_hour: 'clock', after_event: 'phone',
  third: 'clock', one_only: 'ok', good_enough: 'tick',
  three_out: 'bell', ask_twice: 'bell', give_time: 'timer',
  ten_first: 'timer', dull_first: 'swap', treat: 'gift',
  own: 'edit',
};
